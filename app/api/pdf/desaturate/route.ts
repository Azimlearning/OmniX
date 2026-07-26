import { NextRequest, NextResponse } from 'next/server';
import { desaturatePdf } from '@/lib/boas-pdf';
import { handleBatchConversion, parseUploadForm } from '@/lib/pdf/route-helpers';

export async function POST(req: NextRequest) {
  const formData = await parseUploadForm(req);
  if (formData instanceof NextResponse) return formData;

  const strength = Number(formData.get('strength') || 60);
  if (!Number.isFinite(strength)) return NextResponse.json({ error: 'Strength must be a valid number.' }, { status: 400 });

  return handleBatchConversion(formData, {
    jobType: 'desaturate',
    outputContentType: 'application/pdf',
    outputName: (name) => name,
    convertOne: (file) => desaturatePdf(file, strength),
  });
}
