import { NextRequest, NextResponse } from 'next/server';
import { pdfToCsv } from '@/lib/boas-pdf';
import { handleBatchConversion, parseUploadForm, replaceExtension } from '@/lib/pdf/route-helpers';

export async function POST(req: NextRequest) {
  const formData = await parseUploadForm(req);
  if (formData instanceof NextResponse) return formData;

  return handleBatchConversion(formData, {
    jobType: 'convert-to-csv',
    outputContentType: 'text/csv; charset=utf-8',
    outputName: (name) => replaceExtension(name, 'csv'),
    convertOne: pdfToCsv,
  });
}
