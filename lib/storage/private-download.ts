import { BlobNotFoundError, getDownloadUrl, head, issueSignedToken, presignUrl } from '@vercel/blob';
import { assertAssetKey } from './types';

// Vercel refuses a function's answer above 4.5 MB, so larger files go straight from storage.
const LARGEST_ANSWER = 4 * 1024 * 1024;
const DOWNLOAD_LINK_TTL_MS = 5 * 60 * 1000;

// Private Blob objects cannot be handed to a browser using their normal URL. This creates a
// narrowly-scoped, short-lived GET URL without exposing the store read/write token.
export async function createPrivateDownloadUrl(key: string): Promise<string> {
  assertAssetKey(key);
  const token = process.env.BLOB_READ_WRITE_TOKEN;
  if (!token) throw new Error('Private download storage is not configured');

  const validUntil = Date.now() + DOWNLOAD_LINK_TTL_MS;
  const signedToken = await issueSignedToken({
    token,
    pathname: key,
    operations: ['get'],
    validUntil,
  });
  const { presignedUrl } = await presignUrl(signedToken, {
    access: 'private',
    operation: 'get',
    pathname: key,
    validUntil,
    useCache: false,
  });

  return getDownloadUrl(presignedUrl);
}

/** A direct link for a file too large to pass through the server, or nothing when it fits. */
export async function largeDownloadUrl(key: string): Promise<string | undefined> {
  if (process.env.OMNIX_STORAGE_MODE !== 'blob') return undefined;
  try {
    const { size } = await head(key, { token: process.env.BLOB_READ_WRITE_TOKEN });
    return size > LARGEST_ANSWER ? await createPrivateDownloadUrl(key) : undefined;
  } catch (error) {
    if (error instanceof BlobNotFoundError) return undefined;
    throw error;
  }
}
