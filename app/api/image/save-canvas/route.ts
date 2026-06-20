import { NextRequest, NextResponse } from 'next/server';
import { join } from 'path';
import { mkdir, writeFile } from 'fs/promises';
import { homedir } from 'os';
import { db } from '@/lib/db/client';
import { createJob, updateJobStatus } from '@/lib/db/jobs';

const WORKSPACE = process.env.OMNIX_WORKSPACE_DIR ?? join(homedir(), 'OmniX', 'workspace');

// Persist a manually-composed canvas (the browser renders the layers to a PNG and POSTs the bytes).
// No provider call — this is the local, pay-nothing lane, but it still gets a job row so every output
// in the workspace is traceable to a job, same as the AI routes.
export async function POST(req: NextRequest) {
  let body: { imageBase64?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const { imageBase64 } = body;
  if (!imageBase64) {
    return NextResponse.json({ error: 'imageBase64 is required' }, { status: 400 });
  }

  const job = createJob(db, { module: 'image', type: 'save-canvas' });
  try {
    updateJobStatus(db, job.id, 'running');
    const data = Buffer.from(imageBase64, 'base64');
    if (data.length === 0) {
      throw new Error('Decoded image is empty');
    }

    const outDir = join(WORKSPACE, 'image');
    await mkdir(outDir, { recursive: true });
    const outPath = join(outDir, `canvas-${job.id}.png`);
    await writeFile(outPath, data);

    const done = updateJobStatus(db, job.id, 'done', { output_path: outPath, provider: 'local-canvas' });
    return NextResponse.json({ job: done });
  } catch (err) {
    const failed = updateJobStatus(db, job.id, 'failed', {
      error: err instanceof Error ? err.message : String(err),
    });
    return NextResponse.json({ job: failed }, { status: 500 });
  }
}
