import { describe, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'fs/promises';
import { tmpdir } from 'os';
import { join } from 'path';
import { createLocalAssetStore } from './local';

describe('local asset store', () => {
  test('stores data by safe logical key and reads it back', async () => {
    const root = await mkdtemp(join(tmpdir(), 'omnix-storage-'));
    try {
      const store = createLocalAssetStore(root);
      const stored = await store.put({ key: 'image/example.png', data: Buffer.from('png'), contentType: 'image/png' });
      expect(stored.key).toBe('image/example.png');
      expect((await store.get('image/example.png'))?.data).toEqual(Buffer.from('png'));
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  test('rejects traversal-like keys', async () => {
    const store = createLocalAssetStore(tmpdir());
    await expect(store.put({ key: '../secret', data: Buffer.from('x'), contentType: 'text/plain' })).rejects.toThrow('Invalid asset key');
  });
});
