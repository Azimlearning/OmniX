import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import { jobRepository } from '@/lib/repository';
import { assetStore } from '@/lib/storage';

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

  const jobs = jobRepository();
  const job = await jobs.create({ module: 'image', type: 'save-canvas' });
  try {
    await jobs.updateStatus(job.id, 'running');
    const data = Buffer.from(imageBase64, 'base64');
    if (data.length === 0) {
      throw new Error('Decoded image is empty');
    }

    const output = await assetStore().put({
      key: `image/canvas-${job.id}-${randomUUID()}.png`,
      data,
      contentType: 'image/png',
    });

    const done = await jobs.updateStatus(job.id, 'done', { outputAssetKey: output.key, provider: 'local-canvas' });
    return NextResponse.json({ job: done });
  } catch (err) {
    const failed = await jobs.updateStatus(job.id, 'failed', {
      error: err instanceof Error ? err.message : String(err),
    });
    return NextResponse.json({ job: failed }, { status: 500 });
  }
}
