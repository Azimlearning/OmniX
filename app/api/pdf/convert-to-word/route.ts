import { NextRequest, NextResponse } from 'next/server';
import { pdfToDocx } from '@/lib/boas-pdf';
import { handleBatchConversion, parseUploadForm, replaceExtension } from '@/lib/pdf/route-helpers';

export async function POST(req: NextRequest) {
  const formData = await parseUploadForm(req);
  if (formData instanceof NextResponse) return formData;

  if (formData.get('ocr') === 'true') return NextResponse.json({ error: 'Boas OCR is not available yet; submit a text-based PDF.' }, { status: 501 });

  return handleBatchConversion(formData, {
    jobType: 'convert-to-word',
    outputContentType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    outputName: (name) => replaceExtension(name, 'docx'),
    convertOne: (file) => pdfToDocx(file),
  });
}
