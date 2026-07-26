import { NextRequest, NextResponse } from 'next/server';
import { pdfToMarkdown } from '@/lib/boas-pdf';
import { handleBatchConversion, parseUploadForm, replaceExtension } from '@/lib/pdf/route-helpers';

export async function POST(req: NextRequest) {
  const formData = await parseUploadForm(req);
  if (formData instanceof NextResponse) return formData;

  return handleBatchConversion(formData, {
    jobType: 'convert-to-markdown',
    outputContentType: 'text/markdown',
    outputName: (name) => replaceExtension(name, 'md'),
    convertOne: (file) => pdfToMarkdown(file),
  });
}
