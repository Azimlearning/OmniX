import { describe, expect, test } from 'bun:test';
import { createFalSwapFaceVideo } from './fal-video-faceswap';

const image = { data: Buffer.from('face').toString('base64'), mimeType: 'image/png' };
const video = { data: Buffer.from('video').toString('base64'), mimeType: 'video/mp4' };

describe('createFalSwapFaceVideo', () => {
  test('uploads the image/video and calls PixVerse Swap with its documented schema', async () => {
    let captured: any;
    const client = {
      upload: async (_data: Buffer, _mime: string) => _mime.startsWith('image') ? 'https://fal.example/face.png' : 'https://fal.example/video.mp4',
      subscribe: async (model: string, opts: { input: any }) => {
        captured = { model, input: opts.input };
        return { data: { video: { url: 'https://fal.example/result.mp4' } } };
      },
    };
    const swap = createFalSwapFaceVideo(client, (async () => new Response(new Uint8Array([1, 2]), { status: 200 })) as unknown as typeof fetch);
    const result = await swap({ sourceFaceImage: image, targetVideo: video });
    expect(captured).toEqual({ model: 'fal-ai/pixverse/swap', input: { video_url: 'https://fal.example/video.mp4', image_url: 'https://fal.example/face.png', mode: 'person', resolution: '720p', original_sound_switch: true } });
    expect(result.provider).toBe('fal-pixverse-swap');
    expect(result.data).toEqual(Buffer.from([1, 2]));
  });

  test('fails clearly for a missing result URL', async () => {
    const client = { upload: async () => 'https://fal.example/input', subscribe: async () => ({ data: {} }) };
    const swap = createFalSwapFaceVideo(client, fetch);
    await expect(swap({ sourceFaceImage: image, targetVideo: video })).rejects.toThrow('no video URL');
  });
});
