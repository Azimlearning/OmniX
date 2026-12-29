import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import { jobRepository } from '@/lib/repository';
import { assetStore } from '@/lib/storage';
import { MAX_IMAGE_BYTES, badRequest, bodyTooLarge, detectImage } from '../_shared';

const MAX_BASE64_LENGTH = Math.ceil(MAX_IMAGE_BYTES / 3) * 4;
const TOO_LARGE = 'The canvas is larger than 20 MB. Crop it or use fewer images.';

// Persist a manually-composed canvas (the browser renders the layers to a PNG and POSTs the bytes).
// No provider call — this is the local, pay-nothing lane, but it still gets a job row so every output
// in the workspace is traceable to a job, same as the AI routes.
export async function POST(req: NextRequest) {
  if (bodyTooLarge(req, MAX_BASE64_LENGTH + 1024)) return badRequest(TOO_LARGE);
  let body: { imageBase64?: unknown } | null;
  try {
    body = await req.json();
  } catch {
    return badRequest('Could not read the canvas. It may be larger than the server accepts.');
  }

  if (typeof body?.imageBase64 !== 'string' || !body.imageBase64) return badRequest('imageBase64 is required');
  const base64 = body.imageBase64.replace(/^data:[^,]*,/, '');
  if (base64.length > MAX_BASE64_LENGTH) return badRequest(TOO_LARGE);
  const data = Buffer.from(base64, 'base64');
  if ((await detectImage(data))?.ext !== 'png') return badRequest('The canvas must be sent as a PNG image.');

  const jobs = jobRepository();
  const job = await jobs.create({ module: 'image', type: 'save-canvas' });
  try {
    await jobs.updateStatus(job.id, 'running');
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
