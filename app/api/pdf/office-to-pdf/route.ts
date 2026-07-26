import { NextRequest, NextResponse } from 'next/server';
import { createStirlingClient } from '@/lib/stirling/client';
import { env } from '@/config/env';
import { handleBatchConversion, parseUploadForm, replaceExtension } from '@/lib/pdf/route-helpers';

// Stirling validates by the upload's *filename* extension, not content-type — keep the original
// filename intact (same lesson as convert-to-word/html-to-pdf needing real content-type/filenames).
export async function POST(req: NextRequest) {
  const formData = await parseUploadForm(req);
  if (formData instanceof NextResponse) return formData;

  const stirling = createStirlingClient({ baseUrl: env.stirlingBaseUrl() });

  return handleBatchConversion(formData, {
    jobType: 'office-to-pdf',
    outputContentType: 'application/pdf',
    outputName: (name) => replaceExtension(name, 'pdf'),
    convertOne: (file) => stirling.officeToPdf(file),
  });
}
