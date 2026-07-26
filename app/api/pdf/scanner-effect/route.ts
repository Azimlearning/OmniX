import { NextRequest, NextResponse } from 'next/server';
import { scannerEffect } from '@/lib/boas-pdf';
import { handleBatchConversion, parseUploadForm } from '@/lib/pdf/route-helpers';

export async function POST(req: NextRequest) {
  const formData = await parseUploadForm(req);
  if (formData instanceof NextResponse) return formData;

  const intensity = Number(formData.get('intensity') || 30);
  if (!Number.isFinite(intensity)) return NextResponse.json({ error: 'Intensity must be a valid number.' }, { status: 400 });

  return handleBatchConversion(formData, {
    jobType: 'scanner-effect',
    outputContentType: 'application/pdf',
    outputName: (name) => name,
    convertOne: (file) => scannerEffect(file, intensity),
  });
}
