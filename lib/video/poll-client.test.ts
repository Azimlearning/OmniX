import { test, expect } from 'bun:test';
import { pollJob } from './poll-client';

const reply = (status: number, body: string) => new Response(body, { status });

test('polling survives a bad response and ends with the finished job', async () => {
  const replies = [reply(500, '<html>oops</html>'), reply(200, '{"job":{"status":"running"}}'), reply(200, '{"job":{"status":"done"}}')];
  const job = await pollJob('/x', { intervalMs: 1, fetchFn: (async () => replies.shift()!) as any });
  expect(job.status).toBe('done');
});

test('polling stops when the job does not exist, when contact is lost, and when the page is left', async () => {
  const missing = async () => reply(404, '{"error":"Job not found"}');
  await expect(pollJob('/x', { intervalMs: 1, fetchFn: missing as any })).rejects.toThrow('Job not found');

  const down = async () => {
    throw new Error('offline');
  };
  await expect(pollJob('/x', { intervalMs: 0, fetchFn: down as any })).rejects.toThrow('offline');

  const left = new AbortController();
  left.abort();
  await expect(pollJob('/x', { intervalMs: 1, signal: left.signal })).rejects.toThrow();
});
