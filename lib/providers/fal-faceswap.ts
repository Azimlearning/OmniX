import { fal } from '@fal-ai/client';
import type { ProviderResult } from './types';
import { SWAP_PROMPT } from '@/lib/face/swap-prompt';
import { downloadBytes, falCall, requireKey, withTimeout } from './guard';

// fal removed its dedicated photo face swap models in 2026 (ADR-039), so this uses a general photo
// editor that takes several photos. Schema: fal.ai/models/bytedance/seedream/v5.5/edit/api.
const MODEL = 'bytedance/seedream/v5.5/edit';
const COST_PER_IMAGE = 0.03; // Listed price for one image. A heads-up estimate, not billing.

// Minimal structural shape of what we use from the fal client, so tests can inject a fake.
type FalClient = {
  subscribe: (model: string, opts: { input: Record<string, unknown> }) => Promise<any>;
  upload: (data: Buffer, mimeType: string) => Promise<string>;
};

export interface SwapFaceInput {
  sourceFaceImage: { data: string; mimeType: string }; // base64: the face to use
  targetImage: { data: string; mimeType: string }; // base64: the photo to put it into
}

export function createFalSwapFace(client: FalClient, fetchFn: typeof fetch = fetch) {
  return async function swapFace(input: SwapFaceInput): Promise<ProviderResult<Buffer>> {
    // The order matters: the prompt calls them the first and second image.
    const imageUrls = await Promise.all(
      [input.targetImage, input.sourceFaceImage].map((image) => client.upload(Buffer.from(image.data, 'base64'), image.mimeType))
    );
    const result = await falCall(MODEL, () =>
      client.subscribe(MODEL, { input: { prompt: SWAP_PROMPT, image_urls: imageUrls, num_images: 1, output_format: 'png' } })
    );

    const url: string | undefined = result?.data?.images?.[0]?.url;
    if (!url) throw new Error('fal face swap response contained no image URL');
    return { data: await downloadBytes(fetchFn, url, 'fal face swap result'), provider: 'fal-seedream-edit', costEstimate: COST_PER_IMAGE };
  };
}

let configured = false;
function realClient(): FalClient {
  if (!configured) {
    fal.config({ credentials: requireKey('FAL_KEY') });
    configured = true;
  }
  return {
    subscribe: (model, opts) => fal.subscribe(model, { ...opts, timeout: 180000 }),
    upload: (data, mimeType) =>
      withTimeout(fal.storage.upload(new File([new Uint8Array(data)], 'image', { type: mimeType })), 120_000, 'Upload to fal'),
  };
}

export const falSwapFace = createFalSwapFace({
  subscribe: async (model, opts) => realClient().subscribe(model, opts),
  upload: async (data, mimeType) => realClient().upload(data, mimeType),
});
