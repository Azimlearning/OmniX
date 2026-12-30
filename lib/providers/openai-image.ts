import OpenAI from 'openai';
import type { ProviderResult } from './types';
import { requireKey } from './guard';

// gpt-image-1 was shut down on October 23, 2026; gpt-image-2.5-flare is the named replacement.
// developers.openai.com/api/docs/deprecations. 'low' quality is the cheapest tier.
const MODEL = 'gpt-image-2.5-flare';
// Fallback when the response has no token usage: about 196 output tokens for a low 1024x1024 image.
const COST_PER_IMAGE_LOW_QUALITY = 0.006;

// USD per million tokens: text in $5, image in $8, image out $30. A heads-up estimate, not billing.
function estimateCost(usage: any): number {
  if (!usage?.output_tokens) return COST_PER_IMAGE_LOW_QUALITY;
  const text = usage.input_tokens_details?.text_tokens ?? 0;
  const image = usage.input_tokens_details?.image_tokens ?? 0;
  return (text * 5 + image * 8 + usage.output_tokens * 30) / 1_000_000;
}

type ImagesClient = {
  images: {
    generate: (args: any) => Promise<any>;
    edit: (args: any) => Promise<any>;
  };
};

export interface GenerateImageInput {
  prompt: string;
  sourceImage?: { data: string; mimeType: string };
  extraImages?: { data: string; mimeType: string }[];
}

export function createOpenAIGenerateImage(client: ImagesClient) {
  return async function generateImage(input: GenerateImageInput): Promise<ProviderResult<Buffer>> {
    // GPT image models take no response_format; they always return b64_json.
    const source = input.sourceImage;
    const files = source
      ? [source, ...(input.extraImages ?? [])].map(
          (image, index) => new File([Buffer.from(image.data, 'base64')], `image-${index + 1}.${image.mimeType.split('/')[1]}`, { type: image.mimeType })
        )
      : [];
    const response = source
      ? await client.images.edit({
          model: MODEL,
          prompt: input.prompt,
          image: files.length === 1 ? files[0] : files,
          quality: 'low',
        })
      : await client.images.generate({
          model: MODEL,
          prompt: input.prompt,
          quality: 'low',
          size: '1024x1024',
        });

    const b64 = response.data?.[0]?.b64_json;
    if (!b64) {
      throw new Error('OpenAI image response contained no image data');
    }

    return {
      data: Buffer.from(b64, 'base64'),
      provider: `openai-${MODEL}`,
      costEstimate: estimateCost(response.usage),
    };
  };
}

// Built lazily, not at module load: unlike the Anthropic SDK, OpenAI's client constructor
// validates eagerly and throws if no key is present anywhere — which would crash `bun test`
// (NODE_ENV=test intentionally skips .env.local, so OPENAI_API_KEY is unset there).
let cachedClient: OpenAI | undefined;
function realClient(): ImagesClient {
  // No automatic retries: a retried image request can be billed twice, and the chain has fallbacks.
  cachedClient ??= new OpenAI({ apiKey: requireKey('OPENAI_API_KEY'), timeout: 150_000, maxRetries: 0 });
  return cachedClient;
}

export const openaiGenerateImage = createOpenAIGenerateImage({
  images: {
    generate: async (args) => realClient().images.generate(args),
    edit: async (args) => realClient().images.edit(args),
  },
});
