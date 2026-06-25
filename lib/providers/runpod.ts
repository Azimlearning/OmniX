import type { ProviderResult } from './types';
import type { GenerateImageInput } from './gemini';
import { env } from '@/config/env';

// RunPod Serverless GPU lane (P3.5, ADR-017/ADR-020). This is the rented-GPU "unrestricted" provider:
// it runs FLUX.1-schnell via the official `runpod/worker-comfyui` Docker image (deploy tag
// `5.8.6-flux1-schnell`, which ships with the model baked in) on a Serverless endpoint that cold-starts
// a worker per job and scales back to zero — exactly ADR-010. It's the LAST entry in
// generateImageChain (managed APIs are the cheap default); it only really gets exercised when the
// user flips the "use unrestricted" toggle (force:'gpu', see router.ts filterChainByForce) or the
// managed APIs refuse.
//
// Mirrors fal.ts: a DI factory + fake-client unit tests (no key, no network), real singleton at the
// bottom wired to RunPod's REST API. Async submit + poll (not /runsync) because cold starts can
// exceed runsync's window and OmniX's job model is poll-based anyway (ADR-013).
//
// The request/response schema below is CONFIRMED against the official worker's README + its own
// test fixtures (github.com/runpod-workers/worker-comfyui), not assumed — see ADR-020. This resolves
// ADR-017's original "worker output shape is worker-specific, may need a tweak" flag.

const PROVIDER_NAME = 'runpod-comfyui-flux';

// What we use from RunPod's REST API, narrowed so tests can inject a fake.
export interface RunpodStatus {
  status: string; // IN_QUEUE | IN_PROGRESS | COMPLETED | FAILED | CANCELLED | TIMED_OUT
  output?: unknown;
  executionTime?: number; // ms of worker execution, used for the cost estimate
  error?: string;
}
export interface RunpodClient {
  run: (input: Record<string, unknown>) => Promise<{ id: string }>;
  status: (id: string) => Promise<RunpodStatus>;
}

export interface RunpodOptions {
  ratePerSecond: number;
  maxPolls?: number;
  pollDelayMs?: number;
  sleep?: (ms: number) => Promise<void>;
}

const defaultSleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

// The official worker-comfyui's FLUX.1-schnell text-to-image API-format graph, verbatim from its own
// test fixture (test_resources/workflows/workflow_flux1_schnell.json) with the prompt injected into
// node "6" (CLIPTextEncode) and a fresh random seed in node "25" (RandomNoise) per call.
function buildFluxSchnellWorkflow(prompt: string): Record<string, unknown> {
  return {
    '5': { inputs: { width: 1024, height: 1024, batch_size: 1 }, class_type: 'EmptyLatentImage' },
    '6': { inputs: { text: prompt, clip: ['11', 0] }, class_type: 'CLIPTextEncode' },
    '8': { inputs: { samples: ['13', 0], vae: ['10', 0] }, class_type: 'VAEDecode' },
    '9': { inputs: { filename_prefix: 'OmniX', images: ['8', 0] }, class_type: 'SaveImage' },
    '10': { inputs: { vae_name: 'ae.safetensors' }, class_type: 'VAELoader' },
    '11': {
      inputs: { clip_name1: 't5xxl_fp8_e4m3fn.safetensors', clip_name2: 'clip_l.safetensors', type: 'flux' },
      class_type: 'DualCLIPLoader',
    },
    '12': { inputs: { unet_name: 'flux1-schnell.safetensors', weight_dtype: 'fp8_e4m3fn' }, class_type: 'UNETLoader' },
    '13': {
      inputs: { noise: ['25', 0], guider: ['22', 0], sampler: ['16', 0], sigmas: ['17', 0], latent_image: ['5', 0] },
      class_type: 'SamplerCustomAdvanced',
    },
    '16': { inputs: { sampler_name: 'euler' }, class_type: 'KSamplerSelect' },
    '17': { inputs: { scheduler: 'sgm_uniform', steps: 4, denoise: 1, model: ['12', 0] }, class_type: 'BasicScheduler' },
    '22': { inputs: { model: ['12', 0], conditioning: ['6', 0] }, class_type: 'BasicGuider' },
    '25': { inputs: { noise_seed: Math.floor(Math.random() * 2 ** 32) }, class_type: 'RandomNoise' },
  };
}

// worker-comfyui's confirmed output shape: { images: [{ filename, type: 'base64'|'s3_url', data }] }.
// `data` is base64 image bytes when type is 'base64' (the default, no-S3-configured case), or a
// downloadable URL when type is 's3_url' (S3 upload configured on the endpoint).
async function outputToBuffer(output: unknown, fetchFn: typeof fetch): Promise<Buffer> {
  const o = output as { images?: { type?: string; data?: string }[] } | undefined;
  const first = o?.images?.[0];
  if (!first?.data) {
    throw new Error('RunPod worker-comfyui output contained no image (expected output.images[0].data)');
  }
  if (first.type === 's3_url') {
    const res = await fetchFn(first.data);
    if (!res.ok) throw new Error(`Failed to download RunPod image: ${res.status}`);
    return Buffer.from(await res.arrayBuffer());
  }
  return Buffer.from(first.data, 'base64');
}

export function createRunpodGenerateImage(
  client: RunpodClient,
  fetchFn: typeof fetch = fetch,
  opts?: RunpodOptions
) {
  const ratePerSecond = opts?.ratePerSecond ?? 0;
  const maxPolls = opts?.maxPolls ?? 120;
  const pollDelayMs = opts?.pollDelayMs ?? 2000;
  const sleep = opts?.sleep ?? defaultSleep;

  return async function generateImage(input: GenerateImageInput): Promise<ProviderResult<Buffer>> {
    // This FLUX.1-schnell text-to-image graph has no image input node — it can't do edits. Throw
    // rather than silently ignore sourceImage (which would produce a surprising plain "generate"
    // instead of the requested edit); runChain falls through, or the request is simply not edit-capable
    // on this lane (the managed Gemini/OpenAI entries earlier in the chain handle edits).
    if (input.sourceImage) {
      throw new Error('RunPod FLUX.1-schnell lane is text-to-image only (no edit/source-image support)');
    }
    const { id } = await client.run({ workflow: buildFluxSchnellWorkflow(input.prompt) });

    for (let i = 0; i < maxPolls; i++) {
      const s = await client.status(id);
      if (s.status === 'COMPLETED') {
        const data = await outputToBuffer(s.output, fetchFn);
        return {
          data,
          provider: PROVIDER_NAME,
          costEstimate: ((s.executionTime ?? 0) / 1000) * ratePerSecond,
        };
      }
      if (s.status === 'FAILED' || s.status === 'CANCELLED' || s.status === 'TIMED_OUT') {
        throw new Error(`RunPod job ${s.status}${s.error ? `: ${s.error}` : ''}`);
      }
      await sleep(pollDelayMs);
    }
    throw new Error(`RunPod job ${id} did not complete after ${maxPolls} polls`);
  };
}

// Real singleton wired to RunPod's REST API. Throws a clear, actionable error if the lane isn't
// configured — so the default managed path is unaffected and a forced-GPU call fails usefully rather
// than with a cryptic network error.
function realClient(): RunpodClient {
  const base = 'https://api.runpod.ai/v2';
  const call = async (path: string, init?: RequestInit) => {
    const apiKey = env.runpodApiKey();
    const endpoint = env.runpodImageEndpointId();
    if (!apiKey || !endpoint) {
      throw new Error('RunPod GPU lane not configured (set RUNPOD_API_KEY and RUNPOD_IMAGE_ENDPOINT_ID)');
    }
    const res = await fetch(`${base}/${endpoint}${path}`, {
      ...init,
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json', ...init?.headers },
    });
    if (!res.ok) throw new Error(`RunPod ${path} failed: ${res.status} ${await res.text()}`);
    return res.json();
  };
  return {
    run: (input) => call('/run', { method: 'POST', body: JSON.stringify({ input }) }),
    status: (id) => call(`/status/${id}`),
  };
}

export const runpodGenerateImage = createRunpodGenerateImage(
  { run: (input) => realClient().run(input), status: (id) => realClient().status(id) },
  fetch,
  { ratePerSecond: env.runpodRatePerSecond() }
);
