import { NextRequest, NextResponse } from 'next/server';
import { join } from 'path';
import { mkdir, writeFile } from 'fs/promises';
import { homedir } from 'os';
import { db } from '@/lib/db/client';
import { createJob, updateJobStatus } from '@/lib/db/jobs';
import { createStirlingClient } from '@/lib/stirling/client';
import { env } from '@/config/env';

const WORKSPACE = process.env.OMNIX_WORKSPACE_DIR ?? join(homedir(), 'OmniX', 'workspace');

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
  const positionRaw = formData.get('position') as string | null;
  const startingNumberRaw = formData.get('startingNumber') as string | null;
  const position = positionRaw ? Number(positionRaw) : undefined;
  const startingNumber = startingNumberRaw ? Number(startingNumberRaw) : undefined;
  if (position !== undefined && (!Number.isInteger(position) || position < 1 || position > 9)) {
    return NextResponse.json({ error: 'position must be an integer 1-9' }, { status: 400 });
  }

  const job = createJob(db, { module: 'pdf', type: 'page-numbers' });
  try {
    updateJobStatus(db, job.id, 'running');
    const buffer = Buffer.from(await file.arrayBuffer());
    const stirling = createStirlingClient({ baseUrl: env.stirlingBaseUrl() });
    const numbered = await stirling.addPageNumbers({ name: file.name, buffer }, { position, startingNumber });

    const outDir = join(WORKSPACE, 'pdf');
    await mkdir(outDir, { recursive: true });
    const outPath = join(outDir, `numbered-${job.id}.pdf`);
    await writeFile(outPath, numbered);

    const done = updateJobStatus(db, job.id, 'done', { output_path: outPath, provider: 'stirling-pdf' });
    return NextResponse.json({ job: done });
  } catch (err) {
    const failed = updateJobStatus(db, job.id, 'failed', {
      error: err instanceof Error ? err.message : String(err),
    });
    return NextResponse.json({ job: failed }, { status: 502 });
  }
}
