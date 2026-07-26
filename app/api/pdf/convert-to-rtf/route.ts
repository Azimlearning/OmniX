import { NextRequest, NextResponse } from 'next/server';
import { pdfToRtf } from '@/lib/boas-pdf';
import { handleBatchConversion, parseUploadForm, replaceExtension } from '@/lib/pdf/route-helpers';

export async function POST(req: NextRequest) {
  const formData = await parseUploadForm(req);
  if (formData instanceof NextResponse) return formData;

  return handleBatchConversion(formData, {
    jobType: 'convert-to-rtf',
    outputContentType: 'application/rtf',
    outputName: (name) => replaceExtension(name, 'rtf'),
    convertOne: pdfToRtf,
  });
}
