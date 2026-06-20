import { NextRequest, NextResponse } from 'next/server';
import { join } from 'path';
import { mkdir, writeFile } from 'fs/promises';
import { homedir } from 'os';
import { db } from '@/lib/db/client';
import { createJob, updateJobStatus } from '@/lib/db/jobs';
import { runChain } from '@/lib/providers/router';
import { generateImageChain } from '@/config/providers';

const WORKSPACE = process.env.OMNIX_WORKSPACE_DIR ?? join(homedir(), 'OmniX', 'workspace');

// One route covers inpainting, background removal, object swap/removal, style transfer, and
// prompt-based edits (PRD §5.3) — all are the same image+prompt request to Nano Banana, just a
// different prompt. No separate endpoint per edit type, same reasoning as PDF's analyze presets.
export async function POST(req: NextRequest) {
  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ error: 'Invalid form data' }, { status: 400 });
  }

  const file = formData.get('image') as File | null;
  const prompt = formData.get('prompt') as string | null;
  if (!file || !prompt) {
    return NextResponse.json({ error: 'Provide an image file and a prompt' }, { status: 400 });
  }

  const job = createJob(db, { module: 'image', type: 'edit' });
  try {
    updateJobStatus(db, job.id, 'running');
    const buffer = Buffer.from(await file.arrayBuffer());
    const sourceImage = { data: buffer.toString('base64'), mimeType: file.type || 'image/png' };
    const result = await runChain(generateImageChain, { prompt, sourceImage });

    const outDir = join(WORKSPACE, 'image');
    await mkdir(outDir, { recursive: true });
    const outPath = join(outDir, `edited-${job.id}.png`);
    await writeFile(outPath, result.data);

    const done = updateJobStatus(db, job.id, 'done', {
      output_path: outPath,
      provider: result.provider,
      cost_estimate: result.costEstimate,
    });
    return NextResponse.json({ job: done, imageBase64: result.data.toString('base64') });
  } catch (err) {
    const failed = updateJobStatus(db, job.id, 'failed', {
      error: err instanceof Error ? err.message : String(err),
    });
    return NextResponse.json({ job: failed }, { status: 502 });
  }
}
