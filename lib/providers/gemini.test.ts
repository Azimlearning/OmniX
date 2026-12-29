import { describe, test, expect } from 'bun:test';
import { createGeminiGenerateImage } from './gemini';

describe('createGeminiGenerateImage', () => {
  test('extracts inline image data and reports a flat per-image cost', async () => {
    const fakeClient = {
      models: {
        generateContent: async () => ({
          candidates: [{ content: { parts: [{ inlineData: { data: Buffer.from('fake-png').toString('base64') } }] } }],
        }),
      },
    };
    const generate = createGeminiGenerateImage(fakeClient as any);
    const result = await generate({ prompt: 'a red fox' });

    expect(result.data).toEqual(Buffer.from('fake-png'));
    expect(result.provider).toBe('gemini-3.1-flash-lite-image');
    expect(result.costEstimate).toBeGreaterThan(0);
  });

  test('sends the source image alongside the prompt when editing', async () => {
    let capturedContents: any;
    const fakeClient = {
      models: {
        generateContent: async (args: any) => {
          capturedContents = args.contents;
          return { candidates: [{ content: { parts: [{ inlineData: { data: 'YWJj' } }] } }] };
        },
      },
    };
    const generate = createGeminiGenerateImage(fakeClient as any);
    await generate({ prompt: 'make it blue', sourceImage: { data: 'aW1n', mimeType: 'image/png' } });

    expect(capturedContents[0].inlineData.mimeType).toBe('image/png');
    expect(capturedContents[1]).toBe('make it blue');
  });

  test('throws when the response has no image part', async () => {
    const fakeClient = {
      models: { generateContent: async () => ({ candidates: [{ content: { parts: [{ text: 'sorry, no.' }] } }] }) },
    };
    const generate = createGeminiGenerateImage(fakeClient as any);

    await expect(generate({ prompt: 'anything' })).rejects.toThrow('no image data');
  });
});
