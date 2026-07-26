import { NextRequest, NextResponse } from 'next/server';
import { createStirlingClient } from '@/lib/stirling/client';
import { env } from '@/config/env';
import { handleBatchConversion, parseUploadForm } from '@/lib/pdf/route-helpers';

// MVP: whitespace auto-crop only (no coordinate-picker UI exists yet to drive manual x/y/width/height).
export async function POST(req: NextRequest) {
  const formData = await parseUploadForm(req);
  if (formData instanceof NextResponse) return formData;

  const stirling = createStirlingClient({ baseUrl: env.stirlingBaseUrl() });

  return handleBatchConversion(formData, {
    jobType: 'crop',
    outputContentType: 'application/pdf',
    outputName: (name) => name,
    convertOne: (file) => stirling.crop(file),
  });
}
