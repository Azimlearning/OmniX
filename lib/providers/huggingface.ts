import { InferenceClient } from '@huggingface/inference';
import type { ProviderResult } from './types';
import type { GenerateImageInput } from './gemini';
import { requireKey } from './guard';

// Hugging Face Inference Providers as a managed image-generation path (text-to-image). HF routes the
// request to whichever inference provider serves the model (its own + partners like fal/replicate/
// together), so this is a cheap, broad fallback that also reaches open-weight models (FLUX, SDXL).
// Same DI-factory shape as the other providers: a structural client so tests inject a fake (no token,
// no network); the real singleton wires @huggingface/inference's InferenceClient at the bottom.
//
// Text-to-image only: HF's textToImage takes no source image, so an edit request (sourceImage set)
// throws here and runChain falls through to a provider that can edit (Gemini/OpenAI).

// HF Inference Providers billing varies by model/provider; FLUX.1-schnell is one of the cheapest
// text-to-image models and free-tier-eligible. Flat heads-up estimate (not billing), like fal/gemini.
const COST_PER_IMAGE = 0.003;
const DEFAULT_MODEL = 'black-forest-labs/FLUX.1-schnell';

// Narrowed to just what we call, so a fake satisfies it in tests.
export interface HfImageClient {
  textToImage: (args: { model: string; inputs: string }) => Promise<Blob>;
}

export function createHfGenerateImage(client: HfImageClient, opts?: { model?: string }) {
  const model = opts?.model ?? DEFAULT_MODEL;
  return async function generateImage(input: GenerateImageInput): Promise<ProviderResult<Buffer>> {
    if (input.sourceImage) {
      throw new Error('Hugging Face text-to-image does not support source-image edits');
    }
    const blob = await client.textToImage({ model, inputs: input.prompt });
    const data = Buffer.from(await blob.arrayBuffer());
    if (data.length === 0) {
      throw new Error('Hugging Face returned an empty image');
    }
    return { data, provider: `huggingface:${model}`, costEstimate: COST_PER_IMAGE };
  };
}

// Built lazily so an unset HF_TOKEN only fails this provider, at call time.
let cached: InferenceClient | undefined;
function realClient(): HfImageClient {
  cached ??= new InferenceClient(requireKey('HF_TOKEN'));
  return {
    textToImage: (args) =>
      cached!.textToImage(args, { outputType: 'blob', signal: AbortSignal.timeout(120_000) }),
  };
}

export const hfGenerateImage = createHfGenerateImage(
  { textToImage: async (args) => realClient().textToImage(args) },
  { model: process.env.HF_IMAGE_MODEL || DEFAULT_MODEL }
);
