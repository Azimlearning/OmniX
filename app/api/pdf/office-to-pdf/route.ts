import { NextRequest, NextResponse } from 'next/server';
import { unavailable } from '@/lib/boas-pdf';
import { handleBatchConversion, parseUploadForm, replaceExtension } from '@/lib/pdf/route-helpers';

// Keep the original filename so Boas can select the correct Office parser.
export async function POST(req: NextRequest) {
  const formData = await parseUploadForm(req);
  if (formData instanceof NextResponse) return formData;

  return handleBatchConversion(formData, {
    jobType: 'office-to-pdf',
    outputContentType: 'application/pdf',
    outputName: (name) => replaceExtension(name, 'pdf'),
    convertOne: () => unavailable('Office to PDF'),
  });
}
