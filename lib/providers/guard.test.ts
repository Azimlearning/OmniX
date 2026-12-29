import { describe, expect, test } from 'bun:test';
import { downloadBytes, falCall, requireKey, withTimeout } from './guard';

describe('provider guards', () => {
  test('names the missing key', () => {
    delete process.env.OMNIX_TEST_KEY;
    expect(() => requireKey('OMNIX_TEST_KEY')).toThrow('OMNIX_TEST_KEY is not set');
  });

  test('gives up on a call that never settles', async () => {
    await expect(withTimeout(new Promise(() => {}), 5, 'Upload')).rejects.toThrow('Upload timed out');
  });

  test('passes a time limit to downloads and rejects an empty file', async () => {
    let signal: unknown;
    const fake = (async (_url: string, init: RequestInit) => {
      signal = init.signal;
      return new Response(new Uint8Array());
    }) as unknown as typeof fetch;
    await expect(downloadBytes(fake, 'https://x.example/a', 'result')).rejects.toThrow('empty');
    expect(signal).toBeInstanceOf(AbortSignal);
  });

  test('explains a removed fal model', async () => {
    const gone = () => Promise.reject(Object.assign(new Error('Not Found'), { status: 404 }));
    await expect(falCall('fal-ai/face-swap', gone)).rejects.toThrow('fal-ai/face-swap was not found');
  });
});
