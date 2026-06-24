import { NextRequest, NextResponse } from 'next/server';
import { join } from 'path';
import { mkdir, writeFile } from 'fs/promises';
import { homedir } from 'os';
import { db } from '@/lib/db/client';
import { createJob, updateJobStatus } from '@/lib/db/jobs';
import { runChain, filterChainByForce } from '@/lib/providers/router';
import { generateImageChain } from '@/config/providers';

const WORKSPACE = process.env.OMNIX_WORKSPACE_DIR ?? join(homedir(), 'OmniX', 'workspace');

export async function POST(req: NextRequest) {
  let body: { prompt?: string; force?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const { prompt } = body;
  if (!prompt) {
    return NextResponse.json({ error: 'prompt is required' }, { status: 400 });
  }
  // "Use unrestricted" toggle (P3.5/ADR-017): force:'gpu' routes to the rented Cloud-GPU lane,
  // skipping the managed APIs. Omitted → default managed-first chain, byte-for-byte unchanged.
  if (body.force !== undefined && body.force !== 'gpu' && body.force !== 'local') {
    return NextResponse.json({ error: "force must be 'gpu' or 'local' when provided" }, { status: 400 });
  }
  const force = body.force as 'gpu' | 'local' | undefined;

  const job = createJob(db, { module: 'image', type: 'generate' });
  try {
    updateJobStatus(db, job.id, 'running');
    const result = await runChain(filterChainByForce(generateImageChain, force), { prompt });

    const outDir = join(WORKSPACE, 'image');
    await mkdir(outDir, { recursive: true });
    const outPath = join(outDir, `generated-${job.id}.png`);
    await writeFile(outPath, result.data);

    const done = updateJobStatus(db, job.id, 'done', {
      output_path: outPath,
      provider: result.provider,
      cost_estimate: result.costEstimate,
    });
    // Inline the bytes too (not just output_path) so the UI can preview the result immediately —
    // unlike PDF outputs, an image result is only useful in this tool if you can actually see it.
    return NextResponse.json({ job: done, imageBase64: result.data.toString('base64') });
  } catch (err) {
    const failed = updateJobStatus(db, job.id, 'failed', {
      error: err instanceof Error ? err.message : String(err),
    });
    return NextResponse.json({ job: failed }, { status: 502 });
  }
}
