import { NextRequest, NextResponse } from 'next/server';
import { autoSplit } from '@/lib/boas-pdf';
import { handleBatchConversion, parseUploadForm } from '@/lib/pdf/route-helpers';

export async function POST(req: NextRequest) {
  const formData = await parseUploadForm(req);
  if (formData instanceof NextResponse) return formData;

  return handleBatchConversion(formData, {
    jobType: 'auto-split',
    outputContentType: 'application/zip',
    outputName: (name) => name.replace(/\.pdf$/i, '-auto-split.zip'),
    convertOne: autoSplit,
  });
}
