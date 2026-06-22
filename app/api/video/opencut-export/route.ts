import { NextRequest, NextResponse } from 'next/server';
import { join } from 'path';
import { randomUUID } from 'crypto';
import { writeFile } from 'fs/promises';
import { db } from '@/lib/db/client';
import { createJob, updateJobStatus } from '@/lib/db/jobs';
import { ensureVideoDir } from '@/lib/video/workspace';

// Persists a buffer OpenCut's WASM exporter already rendered client-side (see
// components/video/opencut/components/editor/export-button.tsx). No FFmpeg call, no provider — same
// "just persist + log" shape as /api/image/save-canvas — so this is synchronous, not startJob/poll.
export async function POST(req: NextRequest) {
  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ error: 'Invalid form data' }, { status: 400 });
  }

  const file = formData.get('file') as File | null;
  const format = formData.get('format');
  if (!file || (format !== 'mp4' && format !== 'webm')) {
    return NextResponse.json({ error: 'Provide a file and format ("mp4" or "webm")' }, { status: 400 });
  }

  const job = createJob(db, { module: 'video', type: 'opencut-export' });
  try {
    updateJobStatus(db, job.id, 'running');
    const data = Buffer.from(await file.arrayBuffer());
    if (data.length === 0) {
      throw new Error('Exported buffer is empty');
    }

    const outDir = await ensureVideoDir();
    const outPath = join(outDir, `opencut-export-${randomUUID()}.${format}`);
    await writeFile(outPath, data);

    const done = updateJobStatus(db, job.id, 'done', { output_path: outPath, provider: 'opencut-wasm-export' });
    return NextResponse.json({ job: done });
  } catch (err) {
    const failed = updateJobStatus(db, job.id, 'failed', {
      error: err instanceof Error ? err.message : String(err),
    });
    return NextResponse.json({ job: failed }, { status: 500 });
  }
}
