export type AssetAccess = 'private' | 'public';

export interface StoredAsset {
  key: string;
  size: number;
  contentType: string;
  downloadUrl?: string;
}

export interface AssetStore {
  put(input: { key: string; data: Uint8Array; contentType: string; access?: AssetAccess }): Promise<StoredAsset>;
  get(key: string): Promise<{ data: Buffer; contentType: string } | undefined>;
  remove(key: string): Promise<void>;
}

// Keys are stable database references, never user-supplied filesystem paths. Keeping this guard in
// the shared interface prevents a future Blob adapter from accidentally reintroducing traversal.
export function assertAssetKey(key: string): void {
  if (!key || key.startsWith('/') || key.includes('\\') || key.split('/').some((part) => part === '..' || !part)) {
    throw new Error('Invalid asset key');
  }
}
