import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db/client';
import { createJob, updateJobStatus } from '@/lib/db/jobs';
import { reorder } from '@/lib/boas-pdf';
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
      { error: 'Provide a PDF file and the new page order (e.g. "3,1,2")' },
      { status: 400 }
    );
  }

  const job = createJob(db, { module: 'pdf', type: 'reorder' });
  try {
    updateJobStatus(db, job.id, 'running');
    const buffer = Buffer.from(await file.arrayBuffer());
    const order = pageNumbers.split(',').map((page) => Number(page.trim()));
    if (order.some((page) => !Number.isInteger(page))) throw new Error('Page order must be comma-separated page numbers');
    const reordered = await reorder({ name: file.name, buffer }, order);

    const key = `pdf/reorder/${job.id}/${file.name}`;
    await assetStore().put({ key, data: reordered, contentType: 'application/pdf', access: 'private' });

    const done = updateJobStatus(db, job.id, 'done', { output_path: key, provider: 'boas-pdf' });
    return NextResponse.json({ job: done });
  } catch (err) {
    const failed = updateJobStatus(db, job.id, 'failed', {
      error: err instanceof Error ? err.message : String(err),
    });
    return NextResponse.json({ job: failed }, { status: 502 });
  }
}
