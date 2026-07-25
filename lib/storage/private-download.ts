import { getDownloadUrl, issueSignedToken, presignUrl } from '@vercel/blob';
import { assertAssetKey } from './types';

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
