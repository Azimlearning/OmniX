import { describe, test, expect } from 'bun:test';
import { createFalGenerateVideo } from './fal';

describe('createFalGenerateVideo', () => {
  test('subscribes with the prompt and downloads the resulting video bytes', async () => {
    let capturedModel = '';
    let capturedInput: any;
    const fakeClient = {
      subscribe: async (model: string, opts: { input: any }) => {
        capturedModel = model;
        capturedInput = opts.input;
        return { data: { video: { url: 'https://fal.example/video.mp4' } } };
      },
    };
    const fakeFetch = (async () => new Response(new Uint8Array([1, 2, 3]), { status: 200 })) as unknown as typeof fetch;

    const generate = createFalGenerateVideo(fakeClient, fakeFetch);
    const result = await generate({ prompt: 'a fox running' });

    expect(capturedModel).toBe('fal-ai/ltx-video');
    expect(capturedInput.prompt).toBe('a fox running');
    expect(result.provider).toBe('fal-ai');
    expect(Buffer.from(result.data)).toEqual(Buffer.from([1, 2, 3]));
    expect(result.costEstimate).toBeGreaterThan(0);
  });

  test('uses the image-to-video endpoint when an image is given', async () => {
    let capturedInput: any;
    let capturedModel = '';
    const fakeClient = {
      subscribe: async (model: string, opts: { input: any }) => {
        capturedModel = model;
        capturedInput = opts.input;
        return { data: { video: { url: 'https://fal.example/v.mp4' } } };
      },
    };
    const fakeFetch = (async () => new Response(new Uint8Array([9]), { status: 200 })) as unknown as typeof fetch;

    const generate = createFalGenerateVideo(fakeClient, fakeFetch);
    await generate({ prompt: 'make it move', imageUrl: 'https://img.example/x.png' });
    expect(capturedModel).toBe('fal-ai/ltx-video/image-to-video');
    expect(capturedInput.image_url).toBe('https://img.example/x.png');
  });

  test('throws when fal returns no video URL', async () => {
    const fakeClient = { subscribe: async () => ({ data: {} }) };
    const generate = createFalGenerateVideo(fakeClient, (async () => new Response()) as unknown as typeof fetch);
    await expect(generate({ prompt: 'x' })).rejects.toThrow('no video URL');
  });

  test('throws when the video download fails', async () => {
    const fakeClient = { subscribe: async () => ({ data: { video: { url: 'https://fal.example/v.mp4' } } }) };
    const fakeFetch = (async () => new Response('nope', { status: 500 })) as unknown as typeof fetch;
    const generate = createFalGenerateVideo(fakeClient, fakeFetch);
    await expect(generate({ prompt: 'x' })).rejects.toThrow('Failed to download fal video: 500');
  });
});
