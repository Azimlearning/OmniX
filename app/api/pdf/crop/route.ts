import { NextRequest, NextResponse } from 'next/server';
import { normalize } from '@/lib/boas-pdf';
import { handleBatchConversion, parseUploadForm } from '@/lib/pdf/route-helpers';

// MVP: whitespace auto-crop only (no coordinate-picker UI exists yet to drive manual x/y/width/height).
export async function POST(req: NextRequest) {
  const formData = await parseUploadForm(req);
  if (formData instanceof NextResponse) return formData;

  return handleBatchConversion(formData, {
    jobType: 'crop',
    outputContentType: 'application/pdf',
    outputName: (name) => name,
    convertOne: (file) => normalize(file),
  });
}
