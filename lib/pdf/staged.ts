// Shared by the browser and the server: where files wait when they are too big for a request body.
export const STAGED_PREFIX = 'pdf/inputs/';

const UPLOAD_ID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}-/i;

export function stagedKey(fileName: string): string {
  // Keys become part of a URL, so anything unusual is replaced. The ending is kept for its type.
  const safe = fileName.normalize('NFC').replace(/[^\p{L}\p{N}._ -]/gu, '-').replace(/\.{2,}/g, '.').slice(-120);
  return `${STAGED_PREFIX}${crypto.randomUUID()}-${safe || 'file'}`;
}

export function stagedFileName(key: string): string {
  return key.slice(STAGED_PREFIX.length).replace(UPLOAD_ID, '');
}
