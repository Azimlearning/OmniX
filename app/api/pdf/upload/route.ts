import { handleUpload, type HandleUploadBody } from '@vercel/blob/client';
import { NextRequest, NextResponse } from 'next/server';
import { STAGED_PREFIX } from '@/lib/pdf/staged';
import { isVisitor } from '@/lib/visitor';

const MAX_BYTES = 50 * 1024 * 1024;
const VISITOR_MAX_BYTES = 25 * 1024 * 1024;
const ACCEPTED = /\.(pdf|png|jpe?g|webp|gif|tiff?|avif|docx|xlsx|pptx|rtf|txt|html?|md|markdown|zip|p12|pfx|pem|key|crt|cer)$/i;

const directUploads = () => process.env.OMNIX_STORAGE_MODE === 'blob' && Boolean(process.env.BLOB_READ_WRITE_TOKEN);

/** Tells the browser whether large files can go straight to storage. A local install has no need. */
export async function GET() {
  return NextResponse.json({ direct: directUploads() });
}

// Hands the browser a short-lived token that can write one file to one place. The file itself never
// passes through this server.
export async function POST(request: NextRequest) {
  if (!directUploads()) return NextResponse.json({ error: 'Large-file storage is not set up.' }, { status: 503 });
  try {
    const maximumSizeInBytes = (await isVisitor()) ? VISITOR_MAX_BYTES : MAX_BYTES;
    return NextResponse.json(await handleUpload({
      body: (await request.json()) as HandleUploadBody,
      request,
      onBeforeGenerateToken: async (pathname) => {
        if (!pathname.startsWith(STAGED_PREFIX) || !ACCEPTED.test(pathname)) throw new Error('That type of file is not supported.');
        return { maximumSizeInBytes, addRandomSuffix: false };
      },
    }));
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'The upload could not be prepared.' }, { status: 400 });
  }
}
