import { describe, test, expect } from 'bun:test';
import { createHfGenerateImage, type HfImageClient } from './huggingface';

const fakeClient = (bytes: Buffer, capture?: (args: { model: string; inputs: string }) => void): HfImageClient => ({
  textToImage: async (args) => {
    capture?.(args);
    return new Blob([new Uint8Array(bytes)]);
  },
});

describe('createHfGenerateImage', () => {
  test('returns the image bytes as a Buffer with a model-tagged provider name', async () => {
    const png = Buffer.from('hf-png-bytes');
    let seen: { model: string; inputs: string } | undefined;
    const run = createHfGenerateImage(fakeClient(png, (a) => (seen = a)), { model: 'org/my-model' });

    const result = await run({ prompt: 'a teal wave' });
    expect(result.data.equals(png)).toBe(true);
    expect(result.provider).toBe('huggingface:org/my-model');
    expect(result.costEstimate).toBeGreaterThan(0);
    // the prompt is passed as `inputs`, the model as `model`
    expect(seen).toEqual({ model: 'org/my-model', inputs: 'a teal wave' });
  });

  test('uses the default model when none is given', async () => {
    let seen: { model: string; inputs: string } | undefined;
    const run = createHfGenerateImage(fakeClient(Buffer.from('x'), (a) => (seen = a)));
    await run({ prompt: 'hi' });
    expect(seen?.model).toBe('black-forest-labs/FLUX.1-schnell');
  });

  test('throws on a source-image edit (text-to-image only → runChain falls through)', async () => {
    const run = createHfGenerateImage(fakeClient(Buffer.from('x')));
    await expect(
      run({ prompt: 'edit this', sourceImage: { data: 'AAAA', mimeType: 'image/png' } })
    ).rejects.toThrow(/does not support source-image edits/);
  });

  test('throws when the model returns an empty image', async () => {
    const run = createHfGenerateImage(fakeClient(Buffer.alloc(0)));
    await expect(run({ prompt: 'hi' })).rejects.toThrow(/empty image/);
  });
});
