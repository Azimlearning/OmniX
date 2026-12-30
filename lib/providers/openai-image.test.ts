import { describe, test, expect } from 'bun:test';
import { createOpenAIGenerateImage } from './openai-image';

describe('createOpenAIGenerateImage', () => {
  test('decodes b64_json from images.generate for text-to-image', async () => {
    const fakeClient = {
      images: {
        generate: async () => ({ data: [{ b64_json: Buffer.from('fake-png').toString('base64') }] }),
        edit: async () => { throw new Error('should not be called'); },
      },
    };
    const generate = createOpenAIGenerateImage(fakeClient as any);
    const result = await generate({ prompt: 'a red fox' });

    expect(result.data).toEqual(Buffer.from('fake-png'));
    expect(result.provider).toBe('openai-gpt-image-2.5-flare');
    expect(result.costEstimate).toBeGreaterThan(0);
  });

  test('calls images.edit instead when a source image is provided', async () => {
    let editCalled = false;
    const fakeClient = {
      images: {
        generate: async () => { throw new Error('should not be called'); },
        edit: async () => {
          editCalled = true;
          return { data: [{ b64_json: Buffer.from('fake-png').toString('base64') }] };
        },
      },
    };
    const generate = createOpenAIGenerateImage(fakeClient as any);
    await generate({ prompt: 'make it blue', sourceImage: { data: 'aW1n', mimeType: 'image/png' } });

    expect(editCalled).toBe(true);
  });

  test('sends every photo in order for an edit of several', async () => {
    let image: any;
    const generate = createOpenAIGenerateImage({
      images: { generate: async () => ({}), edit: async (args: any) => ((image = args.image), { data: [{ b64_json: 'YWJj' }] }) },
    });
    const photo = (text: string) => ({ data: Buffer.from(text).toString('base64'), mimeType: 'image/jpeg' });
    await generate({ prompt: 'swap', sourceImage: photo('first'), extraImages: [photo('second')] });
    expect(await Promise.all(image.map((file: File) => file.text()))).toEqual(['first', 'second']);
  });

  test('throws when the response has no image data', async () => {
    const fakeClient = {
      images: { generate: async () => ({ data: [] }), edit: async () => ({ data: [] }) },
    };
    const generate = createOpenAIGenerateImage(fakeClient as any);

    await expect(generate({ prompt: 'anything' })).rejects.toThrow('no image data');
  });
});
