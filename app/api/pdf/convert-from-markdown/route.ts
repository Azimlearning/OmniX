import { NextRequest, NextResponse } from 'next/server';
import { createStirlingClient } from '@/lib/stirling/client';
import { env } from '@/config/env';
import { handleBatchConversion, parseUploadForm, replaceExtension } from '@/lib/pdf/route-helpers';

export async function POST(req: NextRequest) {
  const formData = await parseUploadForm(req);
  if (formData instanceof NextResponse) return formData;

  for (const f of formData.getAll('file')) {
    if (f instanceof File && !/\.(md|zip)$/i.test(f.name)) {
      return NextResponse.json({ error: 'Provide .md or .zip files' }, { status: 400 });
    }
  }

  const stirling = createStirlingClient({ baseUrl: env.stirlingBaseUrl() });

  return handleBatchConversion(formData, {
    jobType: 'convert-from-markdown',
    outputContentType: 'application/pdf',
    outputName: (name) => replaceExtension(name, 'pdf'),
    convertOne: (file) => stirling.markdownToPdf(file),
  });
}
