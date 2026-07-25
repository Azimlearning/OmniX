import { NextRequest, NextResponse } from 'next/server';
import { join } from 'path';
import { mkdir, writeFile } from 'fs/promises';
import { homedir } from 'os';
import { db } from '@/lib/db/client';
import { createJob, updateJobStatus } from '@/lib/db/jobs';
import { createStirlingClient } from '@/lib/stirling/client';
import { env } from '@/config/env';

const WORKSPACE = process.env.OMNIX_WORKSPACE_DIR ?? join(homedir(), 'OmniX', 'workspace');

// Stirling validates by the upload's *filename* extension, not content-type — keep the original
// filename intact (same lesson as convert-to-word/html-to-pdf needing real content-type/filenames).
export async function POST(req: NextRequest) {
  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ error: 'Invalid form data' }, { status: 400 });
  }

  const file = formData.get('file') as File | null;
  if (!file) {
    return NextResponse.json({ error: 'Provide a Word, Excel, PowerPoint, or other office file' }, { status: 400 });
  }

  const job = createJob(db, { module: 'pdf', type: 'office-to-pdf' });
  try {
    updateJobStatus(db, job.id, 'running');
    const buffer = Buffer.from(await file.arrayBuffer());
    const stirling = createStirlingClient({ baseUrl: env.stirlingBaseUrl() });
    const converted = await stirling.officeToPdf({ name: file.name, buffer, mimeType: file.type });

    const outDir = join(WORKSPACE, 'pdf');
    await mkdir(outDir, { recursive: true });
    const outPath = join(outDir, `office-to-pdf-${job.id}.pdf`);
    await writeFile(outPath, converted);

    const done = updateJobStatus(db, job.id, 'done', { output_path: outPath, provider: 'stirling-pdf' });
    return NextResponse.json({ job: done });
  } catch (err) {
    const failed = updateJobStatus(db, job.id, 'failed', {
      error: err instanceof Error ? err.message : String(err),
    });
    return NextResponse.json({ job: failed }, { status: 502 });
  }
}
