import { describe, expect, test } from 'bun:test';
import { createRunpodSwapFaceVideo } from './runpod-face';

const input = { sourceFaceImage: { data: 'ZmFjZQ==', mimeType: 'image/png' }, targetVideo: { data: 'dmlkZW8=', mimeType: 'video/mp4' } };

describe('createRunpodSwapFaceVideo', () => {
  test('uses the explicit FaceFusion worker contract and accepts base64 output', async () => {
    let sent: any;
    const client = { run: async (body: any) => { sent = body; return { id: 'a' }; }, status: async () => ({ status: 'COMPLETED', output: { video_base64: 'bXA0' }, executionTime: 500 }) };
    const run = createRunpodSwapFaceVideo(client, fetch, { ratePerSecond: 0.2, sleep: async () => {} });
    const result = await run(input);
    expect(sent).toEqual({ source_image_base64: 'ZmFjZQ==', source_image_mime_type: 'image/png', target_video_base64: 'dmlkZW8=', target_video_mime_type: 'video/mp4' });
    expect(result.data).toEqual(Buffer.from('mp4'));
    expect(result.costEstimate).toBeCloseTo(0.1);
  });

  test('downloads URL output', async () => {
    const client = { run: async () => ({ id: 'a' }), status: async () => ({ status: 'COMPLETED', output: { video_url: 'https://runpod.example/out.mp4' } }) };
    const run = createRunpodSwapFaceVideo(client, (async () => new Response(Buffer.from('out'))) as unknown as typeof fetch, { ratePerSecond: 0, sleep: async () => {} });
    expect((await run(input)).data).toEqual(Buffer.from('out'));
  });
});
