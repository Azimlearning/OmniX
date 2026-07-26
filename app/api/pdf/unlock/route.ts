import { NextRequest, NextResponse } from 'next/server';
import { createStirlingClient } from '@/lib/stirling/client';
import { env } from '@/config/env';
import { handleBatchConversion, parseUploadForm } from '@/lib/pdf/route-helpers';

export async function POST(req: NextRequest) {
  const formData = await parseUploadForm(req);
  if (formData instanceof NextResponse) return formData;

  const password = formData.get('password') as string | null;
  if (!password || password.trim() === '') {
    return NextResponse.json({ error: 'Provide the PDF\'s current password' }, { status: 400 });
  }

  const stirling = createStirlingClient({ baseUrl: env.stirlingBaseUrl() });

  return handleBatchConversion(formData, {
    jobType: 'unlock',
    outputContentType: 'application/pdf',
    outputName: (name) => name,
    convertOne: (file) => stirling.removePassword(file, password),
  });
}
