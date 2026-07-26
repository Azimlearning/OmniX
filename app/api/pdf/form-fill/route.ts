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
  const valuesRaw = formData.get('values') as string | null;
  const flatten = (formData.get('flatten') as string | null) === 'true';
  if (!file || !valuesRaw) {
    return NextResponse.json(
      { error: 'Provide a PDF file and a values JSON object of field name -> value' },
      { status: 400 }
    );
  }

  let values: Record<string, string>;
  try {
    values = JSON.parse(valuesRaw);
  } catch {
    return NextResponse.json({ error: 'values must be valid JSON (field name -> value)' }, { status: 400 });
  }

  const job = createJob(db, { module: 'pdf', type: 'form-fill' });
  try {
    updateJobStatus(db, job.id, 'running');
    const buffer = Buffer.from(await file.arrayBuffer());
    const stirling = createStirlingClient({ baseUrl: env.stirlingBaseUrl() });
    const filled = await stirling.fillForm({ name: file.name, buffer }, values, flatten);

    const key = `pdf/form-fill/${job.id}/${file.name}`;
    await assetStore().put({ key, data: filled, contentType: 'application/pdf', access: 'private' });

    const done = updateJobStatus(db, job.id, 'done', { output_path: key, provider: 'stirling-pdf' });
    return NextResponse.json({ job: done });
  } catch (err) {
    const failed = updateJobStatus(db, job.id, 'failed', {
      error: err instanceof Error ? err.message : String(err),
    });
    return NextResponse.json({ job: failed }, { status: 502 });
  }
}
