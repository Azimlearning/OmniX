import { mkdir, readFile, rm, writeFile } from 'fs/promises';
import { dirname, join, resolve, sep } from 'path';
import type { AssetStore, StoredAsset } from './types';
import { contentTypeFor } from './files';
import { assertAssetKey } from './types';

export function createLocalAssetStore(root: string): AssetStore {
  const resolvedRoot = resolve(root);
  const pathFor = (key: string) => {
    assertAssetKey(key);
    const path = resolve(join(resolvedRoot, key));
    if (!path.startsWith(`${resolvedRoot}${sep}`)) throw new Error('Asset key escaped storage root');
    return path;
  };

  return {
    async put({ key, data, contentType }): Promise<StoredAsset> {
      const path = pathFor(key);
      await mkdir(dirname(path), { recursive: true });
      await writeFile(path, data);
      return { key, size: data.byteLength, contentType };
    },
    async get(key) {
      try {
        const data = await readFile(pathFor(key));
        return { data, contentType: contentTypeFor(key) };
      } catch (error: unknown) {
        if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined;
        throw error;
      }
    },
    async remove(key) {
      await rm(pathFor(key), { force: true });
    },
  };
}
