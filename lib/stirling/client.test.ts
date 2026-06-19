import { describe, test, expect } from 'bun:test';
import { createStirlingClient } from './client';

describe('createStirlingClient().mergePdfs', () => {
  test('POSTs to /api/v1/general/merge-pdfs and returns the merged bytes', async () => {
    let capturedUrl = '';
    let capturedMethod = '';
    const fakeFetch = (async (url: string, init: RequestInit) => {
      capturedUrl = url;
      capturedMethod = init.method ?? '';
      return new Response(new Uint8Array([1, 2, 3]), { status: 200 });
    }) as unknown as typeof fetch;

    const client = createStirlingClient({ baseUrl: 'http://localhost:8080', fetchFn: fakeFetch });
    const result = await client.mergePdfs([
      { name: 'a.pdf', buffer: Buffer.from('a') },
      { name: 'b.pdf', buffer: Buffer.from('b') },
    ]);

    expect(capturedUrl).toBe('http://localhost:8080/api/v1/general/merge-pdfs');
    expect(capturedMethod).toBe('POST');
    expect(Buffer.from(result)).toEqual(Buffer.from([1, 2, 3]));
  });

  test('throws a descriptive error on a non-2xx response', async () => {
    const fakeFetch = (async () => new Response('bad request', { status: 400 })) as unknown as typeof fetch;
    const client = createStirlingClient({ baseUrl: 'http://localhost:8080', fetchFn: fakeFetch });

    await expect(
      client.mergePdfs([{ name: 'a.pdf', buffer: Buffer.from('a') }])
    ).rejects.toThrow('Stirling merge-pdfs failed: 400');
  });
});
