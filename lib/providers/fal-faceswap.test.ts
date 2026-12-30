import { describe, test, expect } from 'bun:test';
import { createFalSwapFace } from './fal-faceswap';

const sourceFaceImage = { data: Buffer.from('source-face').toString('base64'), mimeType: 'image/png' };
const targetImage = { data: Buffer.from('target').toString('base64'), mimeType: 'image/jpeg' };
const answer = (response: Response) => (async () => response) as unknown as typeof fetch;

describe('createFalSwapFace', () => {
  test('sends the base photo first and the face second, as the prompt says, and downloads the result', async () => {
    let input: any;
    const swapFace = createFalSwapFace(
      {
        upload: async (data) => `https://fal.example/${data.toString()}`,
        subscribe: async (_model, opts) => {
          input = opts.input;
          return { data: { images: [{ url: 'https://fal.example/result.png' }] } };
        },
      },
      answer(new Response(new Uint8Array([1, 2, 3])))
    );
    const result = await swapFace({ sourceFaceImage, targetImage });

    expect(input.image_urls).toEqual(['https://fal.example/target', 'https://fal.example/source-face']);
    expect(input.prompt).toContain('first image is the base photo');
    expect(input.enable_safety_checker).not.toBe(false);
    expect(Buffer.from(result.data)).toEqual(Buffer.from([1, 2, 3]));
    expect(result.costEstimate).toBeGreaterThan(0);
  });

  test('says so when fal returns no picture or the download fails', async () => {
    const upload = async () => 'https://fal.example/u.png';
    const empty = createFalSwapFace({ upload, subscribe: async () => ({ data: {} }) }, answer(new Response()));
    await expect(empty({ sourceFaceImage, targetImage })).rejects.toThrow('no image URL');
    const broken = createFalSwapFace(
      { upload, subscribe: async () => ({ data: { images: [{ url: 'https://fal.example/result.png' }] } }) },
      answer(new Response('nope', { status: 500 }))
    );
    await expect(broken({ sourceFaceImage, targetImage })).rejects.toThrow('Failed to download fal face swap result: 500');
  });
});
