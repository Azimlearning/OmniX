import { fal } from '@fal-ai/client';
import type { ProviderResult } from './types';
import { downloadBytes, falCall, requireKey, withTimeout } from './guard';

// fal.ai face swap (P4 Stage B, ADR-019). WARNING: as of December 2026 fal no longer lists
// fal-ai/face-swap (its model page redirects to the home page and the public model API returns "not
// found"), and the request shape below was never confirmed live. A failed call reports this through
// falCall. Replacing the model is a product decision.
const COST_PER_SWAP = 0.02; // flat heads-up estimate (not billing) — fal's face-swap pricing wasn't confirmable either; same posture as other estimates.
const MODEL = 'fal-ai/face-swap';

// Minimal structural shape of what we use from the fal client, so tests can inject a fake.
type FalClient = {
  subscribe: (model: string, opts: { input: Record<string, unknown> }) => Promise<any>;
  upload: (data: Buffer, mimeType: string) => Promise<string>;
};

export interface SwapFaceInput {
  sourceFaceImage: { data: string; mimeType: string }; // base64 — the face to swap FROM
  targetImage: { data: string; mimeType: string }; // base64 — the image to swap the face INTO
}

export function createFalSwapFace(client: FalClient, fetchFn: typeof fetch = fetch) {
  return async function swapFace(input: SwapFaceInput): Promise<ProviderResult<Buffer>> {
    const [swapImageUrl, baseImageUrl] = await Promise.all([
      client.upload(Buffer.from(input.sourceFaceImage.data, 'base64'), input.sourceFaceImage.mimeType),
      client.upload(Buffer.from(input.targetImage.data, 'base64'), input.targetImage.mimeType),
    ]);

    const result = await falCall(MODEL, () =>
      client.subscribe(MODEL, { input: { base_image_url: baseImageUrl, swap_image_url: swapImageUrl } })
    );

    const url: string | undefined = result?.data?.image?.url ?? result?.image?.url;
    if (!url) {
      throw new Error('fal face-swap response contained no image URL');
    }
    const data = await downloadBytes(fetchFn, url, 'fal face-swap result');

    return {
      data,
      provider: 'fal-faceswap',
      costEstimate: COST_PER_SWAP,
    };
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
