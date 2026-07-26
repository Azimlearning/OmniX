import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db/client';
import { createJob, updateJobStatus } from '@/lib/db/jobs';
import { listFormFields } from '@/lib/boas-pdf';

// Inspection only — no output file, mirrors /api/pdf/analyze's job-with-no-output_path shape.
export async function POST(req: NextRequest) {
  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ error: 'Invalid form data' }, { status: 400 });
  }

  const file = formData.get('file') as File | null;
  if (!file) {
    return NextResponse.json({ error: 'Provide a PDF file' }, { status: 400 });
  }

  const job = createJob(db, { module: 'pdf', type: 'form-fields' });
  try {
    updateJobStatus(db, job.id, 'running');
    const buffer = Buffer.from(await file.arrayBuffer());
    const fields = await listFormFields({ name: file.name, buffer });

    const done = updateJobStatus(db, job.id, 'done', { provider: 'boas-pdf' });
    return NextResponse.json({ job: done, fields });
  } catch (err) {
    const failed = updateJobStatus(db, job.id, 'failed', {
      error: err instanceof Error ? err.message : String(err),
    });
    return NextResponse.json({ job: failed }, { status: 502 });
  }
}
