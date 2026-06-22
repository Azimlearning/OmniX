import { fal } from '@fal-ai/client';
import type { ProviderResult } from './types';

// fal.ai is the multi-model gateway for video (PRD §4.3, D-12). We default to a cheap image→video /
// text→video model and download the resulting mp4 bytes. Flat per-call estimate — fal prices vary by
// model/seconds; this is a rough heads-up, not billing. Update when a model is pinned + live-verified.
const COST_PER_CLIP = 0.05;
// Cheap, widely-available image→video model on fal. Text-only prompts also work (it generates from
// the prompt). Swap the id here if a cheaper/better default emerges.
const DEFAULT_MODEL = 'fal-ai/ltx-video';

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

    const result = await client.subscribe(input.model ?? DEFAULT_MODEL, { input: falInput });

    // fal results nest the asset under data; video models return { video: { url } }.
    const url: string | undefined = result?.data?.video?.url ?? result?.video?.url;
    if (!url) {
      throw new Error('fal response contained no video URL');
    }
    const res = await fetchFn(url);
    if (!res.ok) {
      throw new Error(`Failed to download fal video: ${res.status}`);
    }

    return {
      data: Buffer.from(await res.arrayBuffer()),
      provider: 'fal-ai',
      costEstimate: COST_PER_CLIP,
    };
  };
}

let configured = false;
function realClient(): FalClient {
  if (!configured) {
    fal.config({ credentials: process.env.FAL_KEY });
    configured = true;
  }
  return fal as unknown as FalClient;
}

export const falGenerateVideo = createFalGenerateVideo(
  { subscribe: (model, opts) => realClient().subscribe(model, opts) },
);
