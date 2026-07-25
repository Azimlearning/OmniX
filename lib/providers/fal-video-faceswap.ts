import { fal } from '@fal-ai/client';
import type { ProviderResult } from './types';

// Confirmed against fal's current PixVerse Swap documentation (2026-07-21): it accepts video_url
// + image_url and returns data.video.url. It is asynchronous at the provider level, but `subscribe`
// waits for the queue so the enclosing OmniX async job remains the single poll surface for the UI.
const MODEL = 'fal-ai/pixverse/swap';
const COST_PER_CLIP = 0.05; // heads-up estimate only; billing remains provider-authoritative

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
    const result = await client.subscribe(MODEL, {
      input: { video_url: videoUrl, image_url: imageUrl, mode: 'person', resolution: '720p', original_sound_switch: true },
    });
    const url: string | undefined = result?.data?.video?.url ?? result?.video?.url;
    if (!url) throw new Error('fal video face-swap response contained no video URL');
    const res = await fetchFn(url);
    if (!res.ok) throw new Error(`Failed to download fal video face-swap result: ${res.status}`);
    return { data: Buffer.from(await res.arrayBuffer()), provider: 'fal-pixverse-swap', costEstimate: COST_PER_CLIP };
  };
}

let configured = false;
function realClient(): FalClient {
  if (!configured) {
    fal.config({ credentials: process.env.FAL_KEY });
    configured = true;
  }
  return {
    subscribe: (model, opts) => fal.subscribe(model, opts),
    upload: (data, mimeType) => fal.storage.upload(new File([new Uint8Array(data)], 'upload', { type: mimeType })),
  };
}

export const falSwapFaceVideo = createFalSwapFaceVideo({
  subscribe: (model, opts) => realClient().subscribe(model, opts),
  upload: (data, mimeType) => realClient().upload(data, mimeType),
});
