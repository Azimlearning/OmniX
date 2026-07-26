import { NextRequest, NextResponse } from 'next/server';
import { scalePages } from '@/lib/boas-pdf';
import { handleBatchConversion, parseUploadForm } from '@/lib/pdf/route-helpers';

export async function POST(req: NextRequest) {
  const formData = await parseUploadForm(req);
  if (formData instanceof NextResponse) return formData;
  const percent = Number(formData.get('percent'));
  if (!Number.isFinite(percent) || percent < 10 || percent > 200) return NextResponse.json({ error: 'Scale must be between 10% and 200%.' }, { status: 400 });
  return handleBatchConversion(formData, { jobType: 'scale-pages', outputContentType: 'application/pdf', outputName: (name) => name, convertOne: (file) => scalePages(file, percent / 100) });
}
