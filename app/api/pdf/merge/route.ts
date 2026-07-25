import { NextRequest, NextResponse } from 'next/server';
import { mergePdfDocuments } from '@/lib/pdf/merge';
import { createPrivateDownloadUrl } from '@/lib/storage/private-download';
import { assetStore, assertAssetKey } from '@/lib/storage';

export const runtime = 'nodejs';

const INPUT_PREFIX = 'pdf/merge-inputs/';
const OUTPUT_PREFIX = 'pdf/merge-outputs/';

function isBlobMergeRequest(value: unknown): value is { assetKeys: unknown[]; outputName?: unknown } {
  return Boolean(value && typeof value === 'object' && 'assetKeys' in value && Array.isArray(value.assetKeys));
}

function outputFilename(value: unknown): string {
  if (typeof value !== 'string' || !value.trim()) return 'omnix-merged.pdf';
  const basename = value
    .trim()
    .replace(/\.pdf$/i, '')
    .replace(/[^a-zA-Z0-9._ -]/g, '-')
    .replace(/\s+/g, ' ')
    .slice(0, 100)
    .trim();
  return `${basename || 'omnix-merged'}.pdf`;
}

async function mergeStagedPdfFiles(assetKeys: unknown[], requestedOutputName?: unknown) {
  if (assetKeys.length < 2) throw new Error('Provide at least 2 PDF files to merge');
  if (assetKeys.length > 20) throw new Error('Merge up to 20 PDF files at a time');
  if (!assetKeys.every((key): key is string => typeof key === 'string' && key.startsWith(INPUT_PREFIX))) {
    throw new Error('Invalid PDF merge input');
  }

  const store = assetStore();
  const inputs = await Promise.all(
    assetKeys.map(async (key) => {
      assertAssetKey(key);
      const asset = await store.get(key);
      if (!asset || asset.contentType !== 'application/pdf') throw new Error('A selected PDF upload is unavailable');
      return asset.data.buffer.slice(asset.data.byteOffset, asset.data.byteOffset + asset.data.byteLength) as ArrayBuffer;
    }),
  );
  const bytes = await mergePdfDocuments(inputs);
  // The unique parent folder avoids collisions while the filename itself remains the name the
  // browser receives when downloading the Blob.
  const key = `${OUTPUT_PREFIX}${crypto.randomUUID()}/${outputFilename(requestedOutputName)}`;
  await store.put({ key, data: bytes, contentType: 'application/pdf', access: 'private' });

  // Inputs only stage this one operation; remove them after the merged private file is safe.
  await Promise.allSettled(assetKeys.map((key) => store.remove(key)));
  return { key, downloadUrl: await createPrivateDownloadUrl(key) };
}

export async function POST(req: NextRequest) {
  const contentType = req.headers.get('content-type') ?? '';
  if (contentType.includes('application/json')) {
    try {
      const body: unknown = await req.json();
      if (!isBlobMergeRequest(body)) return NextResponse.json({ error: 'assetKeys must be an array' }, { status: 400 });
      return NextResponse.json(await mergeStagedPdfFiles(body.assetKeys, body.outputName));
    } catch (err) {
      return NextResponse.json({ error: err instanceof Error ? err.message : String(err) }, { status: 422 });
    }
  }

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ error: 'Invalid form data' }, { status: 400 });
  }

  const files = formData.getAll('files') as File[];
  if (files.length < 2) {
    return NextResponse.json({ error: 'Provide at least 2 PDF files to merge' }, { status: 400 });
  }

  try {
    const bytes = await mergePdfDocuments(await Promise.all(files.map((file) => file.arrayBuffer())));
    const body = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
    return new NextResponse(body, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': 'attachment; filename="omnix-merged.pdf"',
        'Cache-Control': 'no-store',
      },
    });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : String(err) }, { status: 422 });
  }
}
