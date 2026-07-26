import { NextRequest, NextResponse } from 'next/server';
import { metadata, removeMetadata, setMetadata } from '@/lib/boas-pdf';
import { handleBatchConversion, parseUploadForm } from '@/lib/pdf/route-helpers';

export async function POST(req: NextRequest) {
  const formData = await parseUploadForm(req);
  if (formData instanceof NextResponse) return formData;

  const action = String(formData.get('action') ?? 'read');
  if (action === 'read') {
    const file = formData.get('file');
    if (!(file instanceof File)) return NextResponse.json({ error: 'Provide a PDF file' }, { status: 400 });
    try {
      const result = await metadata({ name: file.name, buffer: Buffer.from(await file.arrayBuffer()) });
      return NextResponse.json({ metadata: result });
    } catch (error) {
      return NextResponse.json({ error: error instanceof Error ? error.message : 'Unable to read metadata' }, { status: 422 });
    }
  }

  if (action === 'remove') {
    return handleBatchConversion(formData, {
      jobType: 'remove-metadata',
      outputContentType: 'application/pdf',
      outputName: (name) => name,
      convertOne: removeMetadata,
    });
  }

  const values = {
    title: String(formData.get('title') ?? ''),
    author: String(formData.get('author') ?? ''),
    subject: String(formData.get('subject') ?? ''),
    keywords: String(formData.get('keywords') ?? '').split(',').map((value) => value.trim()).filter(Boolean),
  };
  if (action !== 'write') return NextResponse.json({ error: 'Unknown metadata action' }, { status: 400 });
  return handleBatchConversion(formData, {
    jobType: 'metadata',
    outputContentType: 'application/pdf',
    outputName: (name) => name,
    convertOne: (file) => setMetadata(file, values),
  });
}
