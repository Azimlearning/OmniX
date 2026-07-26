import { NextRequest, NextResponse } from 'next/server';
import { signatureReport } from '@/lib/boas-pdf';
import { handleBatchConversion, parseUploadForm, replaceExtension } from '@/lib/pdf/route-helpers';

export async function POST(req: NextRequest) {
  const formData = await parseUploadForm(req);
  if (formData instanceof NextResponse) return formData;

  return handleBatchConversion(formData, {
    jobType: 'verify-signature',
    outputContentType: 'text/plain; charset=utf-8',
    outputName: (name) => replaceExtension(name, 'signature-report.txt'),
    convertOne: signatureReport,
  });
}
