import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db/client';
import { createJob, updateJobStatus } from '@/lib/db/jobs';
import { createStirlingClient, type StirlingFile } from '@/lib/stirling/client';
import { assetStore } from '@/lib/storage';
import { env } from '@/config/env';

export async function POST(req: NextRequest) {
  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ error: 'Invalid form data' }, { status: 400 });
  }

  const files = formData.getAll('files').filter((f): f is File => f instanceof File);
  if (files.length === 0) {
    return NextResponse.json({ error: 'Provide one or more image files' }, { status: 400 });
  }

  const job = createJob(db, { module: 'pdf', type: 'image-to-pdf' });
  try {
    updateJobStatus(db, job.id, 'running');
    const stirlingFiles: StirlingFile[] = await Promise.all(
      files.map(async (f) => ({ name: f.name, buffer: Buffer.from(await f.arrayBuffer()), mimeType: f.type }))
    );
    const stirling = createStirlingClient({ baseUrl: env.stirlingBaseUrl() });
    const converted = await stirling.imagesToPdf(stirlingFiles);

    const key = `pdf/image-to-pdf/${job.id}/image-to-pdf.pdf`;
    await assetStore().put({ key, data: converted, contentType: 'application/pdf', access: 'private' });

    const done = updateJobStatus(db, job.id, 'done', { output_path: key, provider: 'stirling-pdf' });
    return NextResponse.json({ job: done });
  } catch (err) {
    const failed = updateJobStatus(db, job.id, 'failed', {
      error: err instanceof Error ? err.message : String(err),
    });
    return NextResponse.json({ job: failed }, { status: 502 });
  }
}
