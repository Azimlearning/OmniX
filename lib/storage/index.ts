import { homedir } from 'os';
import { join } from 'path';
import { createBlobAssetStore } from './blob';
import { createLocalAssetStore } from './local';
import type { AssetStore } from './types';

export * from './types';
export { createBlobAssetStore } from './blob';
export { createLocalAssetStore } from './local';

// Local remains the default so a production migration never breaks current development. Vercel mode
// is explicit and fails at first use if BLOB_READ_WRITE_TOKEN/OIDC has not been configured.
export function assetStore(): AssetStore {
  if (process.env.OMNIX_STORAGE_MODE === 'blob') return createBlobAssetStore(process.env.BLOB_READ_WRITE_TOKEN);
  // Vercel's deployment filesystem is read-only; /tmp is the only writable local fallback.
  const defaultWorkspace = process.env.VERCEL === '1' ? '/tmp/omnix/workspace' : join(homedir(), 'OmniX', 'workspace');
  return createLocalAssetStore(process.env.OMNIX_WORKSPACE_DIR ?? defaultWorkspace);
}
