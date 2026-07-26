import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db/client';
import { createJob, updateJobStatus } from '@/lib/db/jobs';
import { createStirlingClient } from '@/lib/stirling/client';
import { assetStore } from '@/lib/storage';
import { env } from '@/config/env';

export async function POST(req: NextRequest) {
  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ error: 'Invalid form data' }, { status: 400 });
  }

  const file = formData.get('file') as File | null;
  const pageNumbers = formData.get('pageNumbers') as string | null;
  if (!file || !pageNumbers || pageNumbers.trim() === '') {
    return NextResponse.json(
      { error: 'Provide a PDF file and page numbers (e.g. "1,3,5-10")' },
      { status: 400 }
    );
  }

  const job = createJob(db, { module: 'pdf', type: 'split' });
  try {
    updateJobStatus(db, job.id, 'running');
    const buffer = Buffer.from(await file.arrayBuffer());
    const stirling = createStirlingClient({ baseUrl: env.stirlingBaseUrl() });
    const split = await stirling.splitPages({ name: file.name, buffer }, pageNumbers);

    // Stirling's split-pages endpoint returns multiple files (one per split point) zipped together — unlike every other operation here, which returns a single PDF.
    const key = `pdf/split/${job.id}/split.zip`;
    await assetStore().put({ key, data: split, contentType: 'application/zip', access: 'private' });

    const done = updateJobStatus(db, job.id, 'done', { output_path: key, provider: 'stirling-pdf' });
    return NextResponse.json({ job: done });
  } catch (err) {
    const failed = updateJobStatus(db, job.id, 'failed', {
      error: err instanceof Error ? err.message : String(err),
    });
    return NextResponse.json({ job: failed }, { status: 502 });
  }
}
