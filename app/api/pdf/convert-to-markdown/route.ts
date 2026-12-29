import { NextRequest, NextResponse } from 'next/server';
import { pdfToMarkdown } from '@/lib/boas-pdf';
import { handleBatchBlobConversion, handleBatchConversion, parseUploadForm, replaceExtension } from '@/lib/pdf/route-helpers';

const INPUT_PREFIX = 'pdf/convert-inputs/';

function isBlobRequest(value: unknown): value is { assetKeys: unknown[] } {
  return Boolean(value && typeof value === 'object' && 'assetKeys' in value && Array.isArray(value.assetKeys));
}

export async function POST(req: NextRequest) {
  if ((req.headers.get('content-type') ?? '').includes('application/json')) {
    try {
      const body: unknown = await req.json();
      if (!isBlobRequest(body)) return NextResponse.json({ error: 'assetKeys must be an array' }, { status: 400 });
      return handleBatchBlobConversion(body.assetKeys, INPUT_PREFIX, {
        jobType: 'convert-to-markdown',
        outputContentType: 'text/markdown',
        outputName: (name) => replaceExtension(name, 'md'),
        convertOne: (file) => pdfToMarkdown(file),
      });
    } catch (err) {
      return NextResponse.json({ error: err instanceof Error ? err.message : String(err) }, { status: 422 });
    }
  }
  const formData = await parseUploadForm(req);
  if (formData instanceof NextResponse) return formData;

  return handleBatchConversion(formData, {
    jobType: 'convert-to-markdown',
    outputContentType: 'text/markdown',
    outputName: (name) => replaceExtension(name, 'md'),
    convertOne: (file) => pdfToMarkdown(file),
  });
}
