import { NextRequest, NextResponse } from 'next/server';
import { adjustColours } from '@/lib/boas-pdf';
import { handleBatchConversion, parseUploadForm } from '@/lib/pdf/route-helpers';

export async function POST(req: NextRequest) {
  const formData = await parseUploadForm(req);
  if (formData instanceof NextResponse) return formData;

  const brightness = Number(formData.get('brightness') || 0);
  const contrast = Number(formData.get('contrast') || 0);
  if (![brightness, contrast].every(Number.isFinite)) {
    return NextResponse.json({ error: 'Brightness and contrast must be valid numbers.' }, { status: 400 });
  }

  return handleBatchConversion(formData, {
    jobType: 'adjust-colours',
    outputContentType: 'application/pdf',
    outputName: (name) => name,
    convertOne: (file) => adjustColours(file, { brightness, contrast }),
  });
}
