import { NextRequest, NextResponse } from 'next/server';
import { addImage } from '@/lib/boas-pdf';
import { handleBatchConversion, parseUploadForm } from '@/lib/pdf/route-helpers';

export async function POST(req: NextRequest) {
  const formData = await parseUploadForm(req);
  if (formData instanceof NextResponse) return formData;
  const image = formData.get('image');
  if (!(image instanceof File)) return NextResponse.json({ error: 'Provide a PNG or JPEG image.' }, { status: 400 });
  const scalePercent = Number(formData.get('scale') || 25);
  const x = Number(formData.get('x') || 36);
  const y = Number(formData.get('y') || 36);
  if (![scalePercent, x, y].every(Number.isFinite)) return NextResponse.json({ error: 'Use valid image placement numbers.' }, { status: 400 });
  const imageFile = { name: image.name, mimeType: image.type, buffer: Buffer.from(await image.arrayBuffer()) };
  return handleBatchConversion(formData, { jobType: 'add-image', outputContentType: 'application/pdf', outputName: (name) => name, convertOne: (file) => addImage(file, imageFile, { x, y, scale: scalePercent / 100 }) });
}
