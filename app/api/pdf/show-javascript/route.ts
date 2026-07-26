import { showJavaScript } from '@/lib/boas-pdf';
import { handleBatchConversion, parseUploadForm, replaceExtension } from '@/lib/pdf/route-helpers';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  const formData = await parseUploadForm(req);
  if (formData instanceof NextResponse) return formData;

  return handleBatchConversion(formData, {
    jobType: 'show-javascript',
    outputContentType: 'text/plain; charset=utf-8',
    outputName: (name) => replaceExtension(name, 'javascript-report.txt'),
    convertOne: showJavaScript,
  });
}
