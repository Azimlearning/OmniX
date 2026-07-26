import { NextRequest, NextResponse } from 'next/server';
import { createStirlingClient } from '@/lib/stirling/client';
import { env } from '@/config/env';
import { handleBatchConversion, parseUploadForm } from '@/lib/pdf/route-helpers';

export async function POST(req: NextRequest) {
  const formData = await parseUploadForm(req);
  if (formData instanceof NextResponse) return formData;

  const watermarkText = formData.get('watermarkText') as string | null;
  if (!watermarkText || watermarkText.trim() === '') {
    return NextResponse.json({ error: 'Provide watermarkText (non-empty string)' }, { status: 400 });
  }

  const stirling = createStirlingClient({ baseUrl: env.stirlingBaseUrl() });

  return handleBatchConversion(formData, {
    jobType: 'watermark',
    outputContentType: 'application/pdf',
    outputName: (name) => name,
    convertOne: (file) => stirling.addWatermark(file, watermarkText),
  });
}
