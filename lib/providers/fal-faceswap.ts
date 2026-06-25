import { fal } from '@fal-ai/client';
import type { ProviderResult } from './types';

// fal.ai face swap (P4 Stage B, ADR-019). NOTE — ASSUMED, NOT yet live-verified: research for the
// current fal-ai/face-swap schema turned up no live, primary-source documentation (fal.ai's own
// `/api` pages 404 without auth at research time), and the PRD's originally-cited fallback,
// easel-ai/advanced-face-swap, is now confirmed DEPRECATED ("This model is no longer supported").
// Implemented against the most consistent naming convention seen across fal's other still-active
// image models (`base_image_url` for the target image, `swap_image_url` for the source face; output
// `{ image: { url } }`, the shape fal uses consistently for single-image outputs). This MUST be
// reconfirmed against the real, current API once the fal account is topped up — the exact field
// names may need correction, exactly like RunPod's worker-output normaliser (ADR-017).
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

    const result = await client.subscribe(MODEL, {
      input: { base_image_url: baseImageUrl, swap_image_url: swapImageUrl },
    });

    const url: string | undefined = result?.data?.image?.url ?? result?.image?.url;
    if (!url) {
      throw new Error('fal face-swap response contained no image URL');
    }
    const res = await fetchFn(url);
    if (!res.ok) {
      throw new Error(`Failed to download fal face-swap result: ${res.status}`);
    }

    return {
      data: Buffer.from(await res.arrayBuffer()),
      provider: 'fal-faceswap',
      costEstimate: COST_PER_SWAP,
    };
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
    upload: async (data, mimeType) => fal.storage.upload(new File([new Uint8Array(data)], 'image', { type: mimeType })),
  };
}

export const falSwapFace = createFalSwapFace({
  subscribe: (model, opts) => realClient().subscribe(model, opts),
  upload: (data, mimeType) => realClient().upload(data, mimeType),
});
