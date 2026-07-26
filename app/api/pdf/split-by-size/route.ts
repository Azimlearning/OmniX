import { NextRequest, NextResponse } from 'next/server';
import { splitBySize } from '@/lib/boas-pdf';
import { handleBatchConversion, parseUploadForm } from '@/lib/pdf/route-helpers';

export async function POST(req: NextRequest) {
  const formData = await parseUploadForm(req);
  if (formData instanceof NextResponse) return formData;

  const maxMegabytes = Number(formData.get('maxMegabytes') || 5);
  if (!Number.isFinite(maxMegabytes) || maxMegabytes <= 0 || maxMegabytes > 100) {
    return NextResponse.json({ error: 'Maximum size must be between 0 and 100 MB.' }, { status: 400 });
  }

  return handleBatchConversion(formData, {
    jobType: 'split-by-size',
    outputContentType: 'application/zip',
    outputName: (name) => name.replace(/\.pdf$/i, '-split-by-size.zip'),
    convertOne: (file) => splitBySize(file, maxMegabytes),
  });
}
