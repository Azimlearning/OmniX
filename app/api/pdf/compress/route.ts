import { NextRequest, NextResponse } from 'next/server';
import { createStirlingClient } from '@/lib/stirling/client';
import { env } from '@/config/env';
import { handleBatchConversion, parseUploadForm } from '@/lib/pdf/route-helpers';

export async function POST(req: NextRequest) {
  const formData = await parseUploadForm(req);
  if (formData instanceof NextResponse) return formData;

  const optimizeLevel = Number(formData.get('optimizeLevel'));
  if (!Number.isInteger(optimizeLevel) || optimizeLevel < 1 || optimizeLevel > 9) {
    return NextResponse.json({ error: 'Provide optimizeLevel (integer 1-9)' }, { status: 400 });
  }

  const stirling = createStirlingClient({ baseUrl: env.stirlingBaseUrl() });

  return handleBatchConversion(formData, {
    jobType: 'compress',
    outputContentType: 'application/pdf',
    outputName: (name) => name,
    convertOne: (file) => stirling.compress(file, optimizeLevel),
  });
}
