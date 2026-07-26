import { NextRequest, NextResponse } from 'next/server';
import { createStirlingClient } from '@/lib/stirling/client';
import { env } from '@/config/env';
import { handleBatchConversion, parseUploadForm } from '@/lib/pdf/route-helpers';

export async function POST(req: NextRequest) {
  const formData = await parseUploadForm(req);
  if (formData instanceof NextResponse) return formData;

  const positionRaw = formData.get('position') as string | null;
  const startingNumberRaw = formData.get('startingNumber') as string | null;
  const position = positionRaw ? Number(positionRaw) : undefined;
  const startingNumber = startingNumberRaw ? Number(startingNumberRaw) : undefined;
  if (position !== undefined && (!Number.isInteger(position) || position < 1 || position > 9)) {
    return NextResponse.json({ error: 'position must be an integer 1-9' }, { status: 400 });
  }

  const stirling = createStirlingClient({ baseUrl: env.stirlingBaseUrl() });

  return handleBatchConversion(formData, {
    jobType: 'page-numbers',
    outputContentType: 'application/pdf',
    outputName: (name) => name,
    convertOne: (file) => stirling.addPageNumbers(file, { position, startingNumber }),
  });
}
