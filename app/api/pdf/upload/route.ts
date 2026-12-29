import { handleUpload, type HandleUploadBody } from '@vercel/blob/client';
import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';

const MAX_PDF_BYTES = 50 * 1024 * 1024;
const INPUT_PREFIXES = ['pdf/merge-inputs/', 'pdf/convert-inputs/'];

// This route only creates a constrained, short-lived browser upload token. The PDF bytes go
// directly from the browser to Vercel Blob, never through a Vercel Function request body.
export async function POST(request: NextRequest) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return NextResponse.json({ error: 'Large-file storage is not configured' }, { status: 503 });
  }

  let body: HandleUploadBody;
  try {
    body = (await request.json()) as HandleUploadBody;
  } catch {
    return NextResponse.json({ error: 'Invalid upload request' }, { status: 400 });
  }

  try {
    const response = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname) => {
        if (!INPUT_PREFIXES.some((prefix) => pathname.startsWith(prefix)) || !pathname.toLowerCase().endsWith('.pdf')) {
          throw new Error('Only PDF merge inputs may be uploaded here');
        }

        return {
          allowedContentTypes: ['application/pdf'],
          maximumSizeInBytes: MAX_PDF_BYTES,
          addRandomSuffix: false,
          tokenPayload: 'omnix-pdf-merge',
        };
      },
    });
    return NextResponse.json(response);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Unable to prepare the PDF upload' },
      { status: 400 },
    );
  }
}
