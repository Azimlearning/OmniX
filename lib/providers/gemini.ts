import { GoogleGenAI } from '@google/genai';
import type { ProviderResult } from './types';
import { requireKey } from './guard';

// Nano Banana 2 Lite: Google's named replacement for gemini-2.5-flash-image (shutdown March 15, 2027).
const MODEL = 'gemini-3.1-flash-lite-image';
// Flat 1K image price (ai.google.dev/gemini-api/docs/pricing). A heads-up estimate, not billing.
const COST_PER_IMAGE = 0.0336;

type GenerateContentClient = {
  models: { generateContent: (args: any) => Promise<any> };
};

export interface GenerateImageInput {
  prompt: string;
  // base64-encoded source image + its mime type, for edit/inpaint requests. Omit for pure text-to-image.
  sourceImage?: { data: string; mimeType: string };
  // More photos for the same edit, in the order the prompt names them after the first.
  extraImages?: { data: string; mimeType: string }[];
}

export function createGeminiGenerateImage(client: GenerateContentClient) {
  return async function generateImage(input: GenerateImageInput): Promise<ProviderResult<Buffer>> {
    const contents = input.sourceImage
      ? [...[input.sourceImage, ...(input.extraImages ?? [])].map((inlineData) => ({ inlineData })), input.prompt]
      : input.prompt;

    const response = await client.models.generateContent({ model: MODEL, contents });

    const candidate = response.candidates?.[0];
    const parts: any[] = candidate?.content?.parts ?? [];
    // Thinking models can return draft images marked `thought`; only the final one counts.
    const imagePart = parts.find((p) => p.inlineData && !p.thought);
    if (!imagePart) {
      const reason = response.promptFeedback?.blockReason ?? candidate?.finishReason;
      const said = parts.map((p) => (p.thought ? '' : p.text ?? '')).join(' ').trim().slice(0, 200);
      throw new Error(
        `Gemini response contained no image data${reason ? ` (${reason})` : ''}${said ? `: ${said}` : ''}`
      );
    }

    return {
      data: Buffer.from(imagePart.inlineData.data, 'base64'),
      provider: MODEL,
      costEstimate: COST_PER_IMAGE,
    };
  };
}

let cached: GoogleGenAI | undefined;
function realClient(): GenerateContentClient {
  cached ??= new GoogleGenAI({ apiKey: requireKey('GEMINI_API_KEY'), httpOptions: { timeout: 120_000 } });
  return cached as unknown as GenerateContentClient;
}

export const geminiGenerateImage = createGeminiGenerateImage({
  models: { generateContent: async (args) => realClient().models.generateContent(args) },
});
