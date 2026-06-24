import type { ProviderResult } from './types';
import type { GenerateImageInput } from './gemini';
import { env } from '@/config/env';

// RunPod Serverless GPU lane (P3.5, ADR-017). This is the rented-GPU "unrestricted" provider: it
// runs an open-weight image model (Flux/SDXL on a community ComfyUI worker) on a serverless endpoint
// that cold-starts a worker per job and scales back to zero — exactly ADR-010. It's the LAST entry in
// generateImageChain (managed APIs are the cheap default); it only really gets exercised when the
// user flips the "use unrestricted" toggle (force:'gpu', see router.ts filterChainByForce) or the
// managed APIs refuse.
//
// Mirrors fal.ts: a DI factory + fake-client unit tests (no key, no network), real singleton at the
// bottom wired to RunPod's REST API. Async submit + poll (not /runsync) because cold starts can
// exceed runsync's window and OmniX's job model is poll-based anyway (ADR-013).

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

// RunPod ComfyUI workers return output in a few shapes depending on the worker image (base64 vs an
// uploaded URL). Normalise to raw image bytes. ASSUMED (ADR-017): the exact shape is worker-specific
// and may need a one-line tweak once a concrete endpoint is pinned — kept isolated here so that's easy.
async function outputToBuffer(output: unknown, fetchFn: typeof fetch): Promise<Buffer> {
  const fromBase64 = (s: string) => Buffer.from(s, 'base64');

  if (typeof output === 'string') return fromBase64(output);

  const o = output as Record<string, any> | undefined;
  const first = o?.images?.[0] ?? o?.image ?? o;

  const url: string | undefined = first?.url ?? o?.image_url ?? o?.url;
  if (url) {
    const res = await fetchFn(url);
    if (!res.ok) throw new Error(`Failed to download RunPod image: ${res.status}`);
    return Buffer.from(await res.arrayBuffer());
  }

  const b64: string | undefined =
    typeof first === 'string' ? first : first?.data ?? o?.data ?? o?.image_base64;
  if (b64) return fromBase64(b64);

  throw new Error('RunPod output contained no recognizable image (no base64 or url)');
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
    // Worker input. A ComfyUI/Flux worker takes a text prompt; pass the source image (base64) through
    // for edit-style requests when present. Field names are worker-specific (see ASSUMED above).
    const workerInput: Record<string, unknown> = { prompt: input.prompt };
    if (input.sourceImage) workerInput.image = input.sourceImage.data;

    const { id } = await client.run(workerInput);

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
