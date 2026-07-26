import { NextRequest, NextResponse } from 'next/server';
import { autoRotate } from '@/lib/boas-pdf';
import { handleBatchConversion, parseUploadForm } from '@/lib/pdf/route-helpers';

export async function POST(req: NextRequest) {
  const formData = await parseUploadForm(req);
  if (formData instanceof NextResponse) return formData;

  const target = String(formData.get('target') || 'portrait');
  if (target !== 'portrait' && target !== 'landscape') {
    return NextResponse.json({ error: 'Target must be portrait or landscape.' }, { status: 400 });
  }

  return handleBatchConversion(formData, {
    jobType: 'auto-rotate',
    outputContentType: 'application/pdf',
    outputName: (name) => name,
    convertOne: (file) => autoRotate(file, target),
  });
}
