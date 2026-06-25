import { describe, test, expect } from 'bun:test';
import { createFalSwapFace } from './fal-faceswap';

const sourceFaceImage = { data: Buffer.from('source-face').toString('base64'), mimeType: 'image/png' };
const targetImage = { data: Buffer.from('target').toString('base64'), mimeType: 'image/jpeg' };

describe('createFalSwapFace', () => {
  test('uploads both images, calls the model with base_image_url/swap_image_url, and downloads the result', async () => {
    const uploaded: { data: Buffer; mimeType: string }[] = [];
    let capturedModel = '';
    let capturedInput: any;
    const fakeClient = {
      upload: async (data: Buffer, mimeType: string) => {
        uploaded.push({ data, mimeType });
        return `https://fal.example/uploads/${uploaded.length}.png`;
      },
      subscribe: async (model: string, opts: { input: any }) => {
        capturedModel = model;
        capturedInput = opts.input;
        return { data: { image: { url: 'https://fal.example/result.png' } } };
      },
    };
    const fakeFetch = (async () => new Response(new Uint8Array([1, 2, 3]), { status: 200 })) as unknown as typeof fetch;

    const swapFace = createFalSwapFace(fakeClient, fakeFetch);
    const result = await swapFace({ sourceFaceImage, targetImage });

    expect(capturedModel).toBe('fal-ai/face-swap');
    expect(capturedInput.swap_image_url).toBe('https://fal.example/uploads/1.png');
    expect(capturedInput.base_image_url).toBe('https://fal.example/uploads/2.png');
    expect(uploaded[0]!.mimeType).toBe('image/png');
    expect(uploaded[1]!.mimeType).toBe('image/jpeg');
    expect(result.provider).toBe('fal-faceswap');
    expect(Buffer.from(result.data)).toEqual(Buffer.from([1, 2, 3]));
    expect(result.costEstimate).toBeGreaterThan(0);
  });

  test('accepts the alternate top-level image.url response shape', async () => {
    const fakeClient = {
      upload: async () => 'https://fal.example/u.png',
      subscribe: async () => ({ image: { url: 'https://fal.example/result.png' } }),
    };
    const fakeFetch = (async () => new Response(new Uint8Array([9]), { status: 200 })) as unknown as typeof fetch;
    const swapFace = createFalSwapFace(fakeClient, fakeFetch);
    const result = await swapFace({ sourceFaceImage, targetImage });
    expect(Buffer.from(result.data)).toEqual(Buffer.from([9]));
  });

  test('throws when fal returns no image URL', async () => {
    const fakeClient = { upload: async () => 'https://fal.example/u.png', subscribe: async () => ({ data: {} }) };
    const swapFace = createFalSwapFace(fakeClient, (async () => new Response()) as unknown as typeof fetch);
    await expect(swapFace({ sourceFaceImage, targetImage })).rejects.toThrow('no image URL');
  });

  test('throws when the result download fails', async () => {
    const fakeClient = {
      upload: async () => 'https://fal.example/u.png',
      subscribe: async () => ({ data: { image: { url: 'https://fal.example/result.png' } } }),
    };
    const fakeFetch = (async () => new Response('nope', { status: 500 })) as unknown as typeof fetch;
    const swapFace = createFalSwapFace(fakeClient, fakeFetch);
    await expect(swapFace({ sourceFaceImage, targetImage })).rejects.toThrow('Failed to download fal face-swap result: 500');
  });
});
