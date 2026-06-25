import { describe, test, expect } from 'bun:test';
import { createRunpodGenerateImage, type RunpodClient, type RunpodStatus } from './runpod';

// A fake RunPod client that returns a scripted sequence of statuses, so we exercise the poll loop
// without any network or real key. sleep is a no-op so tests don't actually wait.
function fakeClient(
  statuses: RunpodStatus[],
  onRun?: (input: Record<string, unknown>) => void
): RunpodClient & { runs: number; polls: number } {
  const c = {
    runs: 0,
    polls: 0,
    run: async (input: Record<string, unknown>) => {
      c.runs++;
      onRun?.(input);
      return { id: 'job-1' };
    },
    status: async () => {
      const s = statuses[Math.min(c.polls, statuses.length - 1)];
      c.polls++;
      return s;
    },
  };
  return c;
}

const noSleep = async () => {};
const input = { prompt: 'a neon city' };

describe('createRunpodGenerateImage', () => {
  test('submits the FLUX.1-schnell workflow with the prompt injected into the CLIPTextEncode node', async () => {
    let captured: any;
    const client = fakeClient(
      [{ status: 'COMPLETED', output: { images: [{ type: 'base64', data: Buffer.from('x').toString('base64') }] } }],
      (i) => (captured = i)
    );
    const run = createRunpodGenerateImage(client, fetch, { ratePerSecond: 0, sleep: noSleep });
    await run(input);
    expect(captured.workflow['6'].inputs.text).toBe('a neon city');
    expect(captured.workflow['6'].class_type).toBe('CLIPTextEncode');
    expect(typeof captured.workflow['25'].inputs.noise_seed).toBe('number');
  });

  test('polls until COMPLETED and decodes a base64 output (output.images[0].data) to a Buffer', async () => {
    const png = Buffer.from('fake-png-bytes');
    const client = fakeClient([
      { status: 'IN_QUEUE' },
      { status: 'IN_PROGRESS' },
      { status: 'COMPLETED', output: { images: [{ type: 'base64', data: png.toString('base64') }] }, executionTime: 5000 },
    ]);
    const run = createRunpodGenerateImage(client, fetch, { ratePerSecond: 0.0004, sleep: noSleep });

    const result = await run(input);
    expect(result.provider).toBe('runpod-comfyui-flux');
    expect(result.data.equals(png)).toBe(true);
    expect(result.costEstimate).toBeCloseTo(5 * 0.0004); // 5s of execution × rate
    expect(client.polls).toBe(3);
  });

  test('downloads from output.images[0].data when type is s3_url', async () => {
    const png = Buffer.from('downloaded');
    const fakeFetch = (async () => new Response(png, { status: 200 })) as unknown as typeof fetch;
    const client = fakeClient([
      { status: 'COMPLETED', output: { images: [{ type: 's3_url', data: 'https://runpod.example/out.png' }] } },
    ]);
    const run = createRunpodGenerateImage(client, fakeFetch, { ratePerSecond: 0, sleep: noSleep });
    const result = await run(input);
    expect(result.data.equals(png)).toBe(true);
  });

  test('throws when the job FAILS (so runChain falls through to no-more-providers)', async () => {
    const client = fakeClient([{ status: 'IN_PROGRESS' }, { status: 'FAILED', error: 'OOM' }]);
    const run = createRunpodGenerateImage(client, fetch, { ratePerSecond: 0, sleep: noSleep });
    await expect(run(input)).rejects.toThrow(/FAILED.*OOM/);
  });

  test('throws after exhausting the poll budget without completion', async () => {
    const client = fakeClient([{ status: 'IN_PROGRESS' }]);
    const run = createRunpodGenerateImage(client, fetch, { ratePerSecond: 0, maxPolls: 4, sleep: noSleep });
    await expect(run(input)).rejects.toThrow(/did not complete after 4 polls/);
  });

  test('throws when COMPLETED but the output has no images', async () => {
    const client = fakeClient([{ status: 'COMPLETED', output: { nothing: true } }]);
    const run = createRunpodGenerateImage(client, fetch, { ratePerSecond: 0, sleep: noSleep });
    await expect(run(input)).rejects.toThrow(/expected output.images\[0\].data/);
  });

  test('throws on a source-image edit request — this lane is text-to-image only', async () => {
    const client = fakeClient([{ status: 'COMPLETED', output: { images: [{ data: 'eA==' }] } }]);
    const run = createRunpodGenerateImage(client, fetch, { ratePerSecond: 0, sleep: noSleep });
    await expect(
      run({ prompt: 'edit this', sourceImage: { data: 'AAAA', mimeType: 'image/png' } })
    ).rejects.toThrow(/text-to-image only/);
    expect(client.runs).toBe(0); // never even submits — fails fast before calling RunPod
  });
});
