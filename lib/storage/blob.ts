import { del, get, put } from '@vercel/blob';
import type { AssetStore, StoredAsset } from './types';
import { assertAssetKey } from './types';

export function createBlobAssetStore(token?: string): AssetStore {
  const options = token ? { token } : {};
  return {
    async put({ key, data, contentType, access = 'private' }): Promise<StoredAsset> {
      assertAssetKey(key);
      const blob = await put(key, Buffer.from(data), { ...options, access, contentType, addRandomSuffix: false });
      return { key: blob.pathname, size: data.byteLength, contentType, downloadUrl: blob.downloadUrl };
    },
    async get(key) {
      assertAssetKey(key);
      const result = await get(key, { ...options, access: 'private' });
      if (!result || result.statusCode !== 200 || !result.stream) return undefined;
      return { data: Buffer.from(await new Response(result.stream).arrayBuffer()), contentType: result.blob.contentType };
    },
    async remove(key) {
      assertAssetKey(key);
      await del(key, options);
    },
  };
}
