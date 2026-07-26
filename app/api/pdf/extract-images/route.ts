import { NextRequest, NextResponse } from 'next/server';
import { extractImages } from '@/lib/boas-pdf';
import { handleBatchConversion, parseUploadForm } from '@/lib/pdf/route-helpers';

export async function POST(req: NextRequest) {
  const formData = await parseUploadForm(req);
  if (formData instanceof NextResponse) return formData;

  return handleBatchConversion(formData, {
    jobType: 'extract-images',
    outputContentType: 'application/zip',
    outputName: (name) => name.replace(/\.pdf$/i, '-images.zip'),
    convertOne: extractImages,
  });
}
