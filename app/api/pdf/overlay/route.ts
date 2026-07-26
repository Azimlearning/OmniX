import { NextRequest, NextResponse } from 'next/server';
import { overlayPdf } from '@/lib/boas-pdf';
import { handleBatchConversion, parseUploadForm } from '@/lib/pdf/route-helpers';

export async function POST(req: NextRequest) {
  const formData = await parseUploadForm(req);
  if (formData instanceof NextResponse) return formData;

  const overlay = formData.get('overlay');
  if (!(overlay instanceof File)) return NextResponse.json({ error: 'Provide an overlay PDF.' }, { status: 400 });

  const opacityPercent = Number(formData.get('opacity') || 100);
  if (!Number.isFinite(opacityPercent) || opacityPercent < 0 || opacityPercent > 100) {
    return NextResponse.json({ error: 'Overlay opacity must be between 0 and 100.' }, { status: 400 });
  }

  const overlayFile = {
    name: overlay.name,
    mimeType: overlay.type,
    buffer: Buffer.from(await overlay.arrayBuffer()),
  };

  return handleBatchConversion(formData, {
    jobType: 'overlay',
    outputContentType: 'application/pdf',
    outputName: (name) => name,
    convertOne: (file) => overlayPdf(file, overlayFile, opacityPercent / 100),
  });
}
