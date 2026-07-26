import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db/client';
import { createJob, updateJobStatus } from '@/lib/db/jobs';
import { split } from '@/lib/boas-pdf';
import { assetStore } from '@/lib/storage';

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
    const pages = pageNumbers.split(',').map((page) => Number(page.trim()));
    if (pages.some((page) => !Number.isInteger(page))) throw new Error('Split pages must be comma-separated page numbers');
    const splitOutput = await split({ name: file.name, buffer }, pages);

    // Split returns multiple files (one per split point) in a ZIP, unlike the single-PDF operations.
    const key = `pdf/split/${job.id}/split.zip`;
    await assetStore().put({ key, data: splitOutput, contentType: 'application/zip', access: 'private' });

    const done = updateJobStatus(db, job.id, 'done', { output_path: key, provider: 'boas-pdf' });
    return NextResponse.json({ job: done });
  } catch (err) {
    const failed = updateJobStatus(db, job.id, 'failed', {
      error: err instanceof Error ? err.message : String(err),
    });
    return NextResponse.json({ job: failed }, { status: 502 });
  }
}
