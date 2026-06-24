import { describe, test, expect } from 'bun:test';
import { createRunpodGenerateImage, type RunpodClient, type RunpodStatus } from './runpod';

// A fake RunPod client that returns a scripted sequence of statuses, so we exercise the poll loop
// without any network or real key. sleep is a no-op so tests don't actually wait.
function fakeClient(statuses: RunpodStatus[]): RunpodClient & { runs: number; polls: number } {
  const c = {
    runs: 0,
    polls: 0,
    run: async () => {
      c.runs++;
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
  test('polls until COMPLETED and decodes a base64 output to a Buffer', async () => {
    const png = Buffer.from('fake-png-bytes');
    const client = fakeClient([
      { status: 'IN_QUEUE' },
      { status: 'IN_PROGRESS' },
      { status: 'COMPLETED', output: { images: [{ data: png.toString('base64') }] }, executionTime: 5000 },
    ]);
    const run = createRunpodGenerateImage(client, fetch, { ratePerSecond: 0.0004, sleep: noSleep });

    const result = await run(input);
    expect(result.provider).toBe('runpod-comfyui-flux');
    expect(result.data.equals(png)).toBe(true);
    expect(result.costEstimate).toBeCloseTo(5 * 0.0004); // 5s of execution × rate
    expect(client.polls).toBe(3);
  });

  test('accepts a bare base64 string output', async () => {
    const png = Buffer.from('img');
    const client = fakeClient([{ status: 'COMPLETED', output: png.toString('base64') }]);
    const run = createRunpodGenerateImage(client, fetch, { ratePerSecond: 0, sleep: noSleep });
    const result = await run(input);
    expect(result.data.equals(png)).toBe(true);
  });

  test('downloads from a result URL when the output is a url', async () => {
    const png = Buffer.from('downloaded');
    const fakeFetch = (async () =>
      new Response(png, { status: 200 })) as unknown as typeof fetch;
    const client = fakeClient([
      { status: 'COMPLETED', output: { images: [{ url: 'https://runpod.example/out.png' }] } },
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

  test('throws when COMPLETED but the output has no image', async () => {
    const client = fakeClient([{ status: 'COMPLETED', output: { nothing: true } }]);
    const run = createRunpodGenerateImage(client, fetch, { ratePerSecond: 0, sleep: noSleep });
    await expect(run(input)).rejects.toThrow(/no recognizable image/);
  });
});
