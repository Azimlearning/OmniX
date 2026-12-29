import { fal } from '@fal-ai/client';
import type { ProviderResult } from './types';
import { downloadBytes, falCall, requireKey, withTimeout } from './guard';

// Confirmed against fal's current PixVerse Swap documentation (2026-07-21): it accepts video_url
// + image_url and returns data.video.url. It is asynchronous at the provider level, but `subscribe`
// waits for the queue so the enclosing OmniX async job remains the single poll surface for the UI.
const MODEL = 'fal-ai/pixverse/swap';
// $0.20 per 5-second 720p clip, double for longer input (fal.ai/models/fal-ai/pixverse/swap/api).
const COST_PER_CLIP = 0.2; // heads-up estimate only; billing remains provider-authoritative

type FalClient = {
  subscribe: (model: string, opts: { input: Record<string, unknown> }) => Promise<any>;
  upload: (data: Buffer, mimeType: string) => Promise<string>;
};

export interface SwapFaceVideoInput {
  sourceFaceImage: { data: string; mimeType: string };
  targetVideo: { data: string; mimeType: string };
}

export function createFalSwapFaceVideo(client: FalClient, fetchFn: typeof fetch = fetch) {
  return async function swapFaceVideo(input: SwapFaceVideoInput): Promise<ProviderResult<Buffer>> {
    const [imageUrl, videoUrl] = await Promise.all([
      client.upload(Buffer.from(input.sourceFaceImage.data, 'base64'), input.sourceFaceImage.mimeType),
      client.upload(Buffer.from(input.targetVideo.data, 'base64'), input.targetVideo.mimeType),
    ]);
    const result = await falCall(MODEL, () =>
      client.subscribe(MODEL, {
        input: { video_url: videoUrl, image_url: imageUrl, mode: 'person', resolution: '720p', original_sound_switch: true },
      })
    );
    const url: string | undefined = result?.data?.video?.url ?? result?.video?.url;
    if (!url) throw new Error('fal video face-swap response contained no video URL');
    const data = await downloadBytes(fetchFn, url, 'fal video face-swap result', 300_000);
    return { data, provider: 'fal-pixverse-swap', costEstimate: COST_PER_CLIP };
  };
}

let configured = false;
function realClient(): FalClient {
  if (!configured) {
    fal.config({ credentials: requireKey('FAL_KEY') });
    configured = true;
  }
  return {
    subscribe: (model, opts) => fal.subscribe(model, { ...opts, timeout: 600000 }),
    upload: (data, mimeType) =>
      withTimeout(fal.storage.upload(new File([new Uint8Array(data)], 'upload', { type: mimeType })), 120_000, 'Upload to fal'),
  };
}

export const falSwapFaceVideo = createFalSwapFaceVideo({
  subscribe: async (model, opts) => realClient().subscribe(model, opts),
  upload: async (data, mimeType) => realClient().upload(data, mimeType),
});
