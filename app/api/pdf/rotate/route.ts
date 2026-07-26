import { NextRequest, NextResponse } from 'next/server';
import { createStirlingClient } from '@/lib/stirling/client';
import { env } from '@/config/env';
import { handleBatchConversion, parseUploadForm } from '@/lib/pdf/route-helpers';

export async function POST(req: NextRequest) {
  const formData = await parseUploadForm(req);
  if (formData instanceof NextResponse) return formData;

  const angle = Number(formData.get('angle'));
  if (![90, 180, 270].includes(angle)) {
    return NextResponse.json({ error: 'Provide angle (90, 180, or 270)' }, { status: 400 });
  }

  const stirling = createStirlingClient({ baseUrl: env.stirlingBaseUrl() });

  return handleBatchConversion(formData, {
    jobType: 'rotate',
    outputContentType: 'application/pdf',
    outputName: (name) => name,
    convertOne: (file) => stirling.rotate(file, angle),
  });
}
