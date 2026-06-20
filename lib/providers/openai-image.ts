import OpenAI from 'openai';
import type { ProviderResult } from './types';

// gpt-image-1 pricing varies by quality/size ($0.011-$0.25/image); 'low' quality at the default
// 1024x1024 size is the cheapest tier and the right default for a fallback path. Verified against
// the OpenAI Images API OpenAPI schema (CreateImageRequest.quality).
const COST_PER_IMAGE_LOW_QUALITY = 0.011;

type ImagesClient = {
  images: {
    generate: (args: any) => Promise<any>;
    edit: (args: any) => Promise<any>;
  };
};

export interface GenerateImageInput {
  prompt: string;
  sourceImage?: { data: string; mimeType: string };
}

export function createOpenAIGenerateImage(client: ImagesClient) {
  return async function generateImage(input: GenerateImageInput): Promise<ProviderResult<Buffer>> {
    // gpt-image-1 has no response_format param (unlike dall-e-2/3) — it always returns b64_json.
    const response = input.sourceImage
      ? await client.images.edit({
          model: 'gpt-image-1',
          prompt: input.prompt,
          image: new File([Buffer.from(input.sourceImage.data, 'base64')], 'source', {
            type: input.sourceImage.mimeType,
          }),
          quality: 'low',
        })
      : await client.images.generate({
          model: 'gpt-image-1',
          prompt: input.prompt,
          quality: 'low',
        });

    const b64 = response.data?.[0]?.b64_json;
    if (!b64) {
      throw new Error('OpenAI image response contained no image data');
    }

    return {
      data: Buffer.from(b64, 'base64'),
      provider: 'openai-gpt-image-1',
      costEstimate: COST_PER_IMAGE_LOW_QUALITY,
    };
  };
}

// Built lazily, not at module load: unlike the Anthropic SDK, OpenAI's client constructor
// validates eagerly and throws if no key is present anywhere — which would crash `bun test`
// (NODE_ENV=test intentionally skips .env.local, so OPENAI_API_KEY is unset there).
let cachedClient: OpenAI | undefined;
function realClient(): ImagesClient {
  cachedClient ??= new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  return cachedClient;
}

export const openaiGenerateImage = createOpenAIGenerateImage({
  images: {
    generate: (args) => realClient().images.generate(args),
    edit: (args) => realClient().images.edit(args),
  },
});
