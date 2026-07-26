import { NextRequest, NextResponse } from 'next/server';
import { duplicatePages, parsePageRange } from '@/lib/boas-pdf';
import { handleBatchConversion, parseUploadForm } from '@/lib/pdf/route-helpers';

export async function POST(req: NextRequest) {
  const formData = await parseUploadForm(req);
  if (formData instanceof NextResponse) return formData;
  const pageRange = String(formData.get('pages') ?? '').trim();
  if (!pageRange) return NextResponse.json({ error: 'Provide pages to duplicate, for example 1,3-5' }, { status: 400 });

  return handleBatchConversion(formData, {
    jobType: 'duplicate-pages',
    outputContentType: 'application/pdf',
    outputName: (name) => name,
    convertOne: async (file) => {
      const { PDFDocument } = await import('pdf-lib');
      const count = (await PDFDocument.load(file.buffer, { ignoreEncryption: true })).getPageCount();
      return duplicatePages(file, parsePageRange(pageRange, count));
    },
  });
}
