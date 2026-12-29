import type { ProviderResult } from './types';
import type { RunpodClient, RunpodOptions } from './runpod';
import type { SwapFaceVideoInput } from './fal-video-faceswap';
import { env } from '@/config/env';
import { downloadBytes } from './guard';

const PROVIDER = 'runpod-facefusion';
const sleepDefault = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

// FaceFusion is not a stock ComfyUI workflow. OmniX therefore uses a small, explicit worker
// contract instead of pretending its endpoint shares the image-worker schema:
// input: source_image_base64/source_image_mime_type/target_video_base64/target_video_mime_type
// output: { video_url } or { video_base64 }. The deployment remains an account-holder action.
export function createRunpodSwapFaceVideo(
  client: RunpodClient,
  fetchFn: typeof fetch = fetch,
  opts: RunpodOptions = { ratePerSecond: 0 }
) {
  const maxPolls = opts.maxPolls ?? 180;
  const delay = opts.pollDelayMs ?? 2000;
  const sleep = opts.sleep ?? sleepDefault;
  return async function swapFaceVideo(input: SwapFaceVideoInput): Promise<ProviderResult<Buffer>> {
    const { id } = await client.run({
      source_image_base64: input.sourceFaceImage.data,
      source_image_mime_type: input.sourceFaceImage.mimeType,
      target_video_base64: input.targetVideo.data,
      target_video_mime_type: input.targetVideo.mimeType,
    });
    for (let poll = 0; poll < maxPolls; poll++) {
      const status = await client.status(id);
      if (status.status === 'COMPLETED') {
        const output = status.output as { video_url?: string; video_base64?: string } | undefined;
        if (output?.video_base64) {
          return { data: Buffer.from(output.video_base64, 'base64'), provider: PROVIDER, costEstimate: ((status.executionTime ?? 0) / 1000) * opts.ratePerSecond };
        }
        if (output?.video_url) {
          const data = await downloadBytes(fetchFn, output.video_url, 'RunPod FaceFusion result', 300_000);
          return { data, provider: PROVIDER, costEstimate: ((status.executionTime ?? 0) / 1000) * opts.ratePerSecond };
        }
        throw new Error('RunPod FaceFusion output contained no video_url or video_base64');
      }
      if (['FAILED', 'CANCELLED', 'TIMED_OUT'].includes(status.status)) {
        throw new Error(`RunPod FaceFusion job ${status.status}${status.error ? `: ${status.error}` : ''}`);
      }
      await sleep(delay);
    }
    throw new Error(`RunPod FaceFusion job ${id} did not complete after ${maxPolls} polls`);
  };
}

function realFaceClient(): RunpodClient {
  const apiKey = env.runpodApiKey();
  const endpoint = env.runpodFaceEndpointId();
  if (!apiKey || !endpoint) throw new Error('RunPod FaceFusion lane not configured (set RUNPOD_API_KEY and RUNPOD_FACE_ENDPOINT_ID)');
  const call = async (path: string, init?: RequestInit) => {
    const res = await fetch(`https://api.runpod.ai/v2/${endpoint}${path}`, {
      ...init,
      signal: AbortSignal.timeout(path === '/run' ? 120_000 : 30_000),
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json', ...init?.headers },
    });
    if (!res.ok) throw new Error(`RunPod FaceFusion ${path} failed: ${res.status} ${await res.text()}`);
    return res.json();
  };
  return { run: (input) => call('/run', { method: 'POST', body: JSON.stringify({ input }) }), status: (id) => call(`/status/${id}`) };
}

export const runpodSwapFaceVideo = createRunpodSwapFaceVideo(
  { run: (input) => realFaceClient().run(input), status: (id) => realFaceClient().status(id) },
  fetch,
  { ratePerSecond: env.runpodRatePerSecond() }
);
