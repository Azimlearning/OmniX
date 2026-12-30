import { afterAll, expect, mock, test } from 'bun:test';

const sizes: Record<string, number> = { 'pdf/small.pdf': 1000, 'pdf/large.pdf': 9_000_000 };
class BlobNotFoundError extends Error {}
const real = await import('@vercel/blob');
mock.module('@vercel/blob', () => ({
  ...real,
  BlobNotFoundError,
  head: async (key: string) => {
    if (!(key in sizes)) throw new BlobNotFoundError();
    return { size: sizes[key] };
  },
  issueSignedToken: async () => 'token',
  presignUrl: async (_token: string, options: { pathname: string }) => ({ presignedUrl: `https://store.example/${options.pathname}` }),
}));
const { largeDownloadUrl } = await import('./private-download');
const before = { mode: process.env.OMNIX_STORAGE_MODE, token: process.env.BLOB_READ_WRITE_TOKEN };

afterAll(() => {
  mock.module('@vercel/blob', () => real);
  for (const [name, value] of [['OMNIX_STORAGE_MODE', before.mode], ['BLOB_READ_WRITE_TOKEN', before.token]] as const) {
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  }
});

test('only files too large for the server get a direct link', async () => {
  process.env.BLOB_READ_WRITE_TOKEN = 'test';
  process.env.OMNIX_STORAGE_MODE = 'local';
  expect(await largeDownloadUrl('pdf/large.pdf')).toBeUndefined();
  process.env.OMNIX_STORAGE_MODE = 'blob';
  expect(await largeDownloadUrl('pdf/small.pdf')).toBeUndefined();
  expect(await largeDownloadUrl('pdf/missing.pdf')).toBeUndefined();
  expect(await largeDownloadUrl('pdf/large.pdf')).toStartWith('https://store.example/pdf/large.pdf');
});
