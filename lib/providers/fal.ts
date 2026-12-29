import { fal } from '@fal-ai/client';
import type { ProviderResult } from './types';
import { downloadBytes, falCall, requireKey } from './guard';

// fal.ai is the multi-model gateway for video (PRD §4.3, D-12). LTX Video is $0.02 per clip on both
// endpoints (fal.ai/models/fal-ai/ltx-video/api). The text endpoint has no image input, so a source
// image must go to the image-to-video endpoint or it is silently ignored.
const COST_PER_CLIP = 0.02;
const TEXT_MODEL = 'fal-ai/ltx-video';
const IMAGE_MODEL = 'fal-ai/ltx-video/image-to-video';
const TIMEOUT_MS = 600_000;

// Minimal structural shape of what we use from the fal client, so tests can inject a fake.
type FalClient = {
  subscribe: (model: string, opts: { input: Record<string, unknown> }) => Promise<any>;
};

export interface GenerateVideoInput {
  prompt: string;
  // Optional source image for image→video, as a publicly-fetchable URL or a data: URL.
  imageUrl?: string;
  model?: string;
}

export function createFalGenerateVideo(client: FalClient, fetchFn: typeof fetch = fetch) {
  return async function generateVideo(input: GenerateVideoInput): Promise<ProviderResult<Buffer>> {
    const falInput: Record<string, unknown> = { prompt: input.prompt };
    if (input.imageUrl) falInput.image_url = input.imageUrl;

    const model = input.model ?? (input.imageUrl ? IMAGE_MODEL : TEXT_MODEL);
    const result = await falCall(model, () => client.subscribe(model, { input: falInput }));

    // fal results nest the asset under data; video models return { video: { url } }.
    const url: string | undefined = result?.data?.video?.url ?? result?.video?.url;
    if (!url) {
      throw new Error('fal response contained no video URL');
    }
    const data = await downloadBytes(fetchFn, url, 'fal video', 300_000);

    return {
      data,
      provider: 'fal-ai',
      costEstimate: COST_PER_CLIP,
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
    subscribe: (model, opts) => fal.subscribe(model, { ...opts, timeout: TIMEOUT_MS }),
  };
}

export const falGenerateVideo = createFalGenerateVideo(
  { subscribe: async (model, opts) => realClient().subscribe(model, opts) },
);
