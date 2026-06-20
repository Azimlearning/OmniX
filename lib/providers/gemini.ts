import { GoogleGenAI } from '@google/genai';
import type { ProviderResult } from './types';

// Flat per-image estimate, not derived from response usage: Gemini 2.5 Flash Image bills
// $30/1M output tokens and a generated image is a fixed 1290 output tokens, so cost per
// image is constant regardless of prompt length. Verified against ai.google.dev/gemini-api/docs/pricing.
const COST_PER_IMAGE = 0.039;

type GenerateContentClient = {
  models: { generateContent: (args: any) => Promise<any> };
};

export interface GenerateImageInput {
  prompt: string;
  // base64-encoded source image + its mime type, for edit/inpaint requests. Omit for pure text-to-image.
  sourceImage?: { data: string; mimeType: string };
}

export function createGeminiGenerateImage(client: GenerateContentClient) {
  return async function generateImage(input: GenerateImageInput): Promise<ProviderResult<Buffer>> {
    const contents = input.sourceImage
      ? [{ inlineData: input.sourceImage }, input.prompt]
      : input.prompt;

    const response = await client.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents,
    });

    const parts = response.candidates?.[0]?.content?.parts ?? [];
    const imagePart = parts.find((p: any) => p.inlineData);
    if (!imagePart) {
      throw new Error('Gemini response contained no image data');
    }

    return {
      data: Buffer.from(imagePart.inlineData.data, 'base64'),
      provider: 'gemini-2.5-flash-image',
      costEstimate: COST_PER_IMAGE,
    };
  };
}

function realClient(): GenerateContentClient {
  return new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY }) as unknown as GenerateContentClient;
}

export const geminiGenerateImage = createGeminiGenerateImage(realClient());
