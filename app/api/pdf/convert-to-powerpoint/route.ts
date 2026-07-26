import { NextRequest, NextResponse } from 'next/server';
import { unavailable } from '@/lib/boas-pdf';
import { handleBatchConversion, parseUploadForm, replaceExtension } from '@/lib/pdf/route-helpers';

export async function POST(req: NextRequest) {
  const formData = await parseUploadForm(req);
  if (formData instanceof NextResponse) return formData;

  return handleBatchConversion(formData, {
    jobType: 'convert-to-powerpoint',
    outputContentType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    outputName: (name) => replaceExtension(name, 'pptx'),
    convertOne: () => unavailable('PDF to PowerPoint'),
  });
}
