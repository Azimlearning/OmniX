import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import { jobRepository } from '@/lib/repository';
import { runChain } from '@/lib/providers/router';
import { generateImageChain } from '@/config/providers';
import { assetStore } from '@/lib/storage';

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

  const jobs = jobRepository();
  const job = await jobs.create({ module: 'image', type: 'edit', requestJson: { prompt, sourceContentType: file.type || 'image/png' } });
  try {
    await jobs.updateStatus(job.id, 'running');
    const buffer = Buffer.from(await file.arrayBuffer());
    const sourceImage = { data: buffer.toString('base64'), mimeType: file.type || 'image/png' };
    const result = await runChain(generateImageChain, { prompt, sourceImage });

    const output = await assetStore().put({
      key: `image/edited-${job.id}-${randomUUID()}.png`,
      data: result.data,
      contentType: 'image/png',
    });

    const done = await jobs.updateStatus(job.id, 'done', {
      outputAssetKey: output.key,
      provider: result.provider,
      costEstimate: result.costEstimate,
    });
    return NextResponse.json({ job: done, imageBase64: result.data.toString('base64') });
  } catch (err) {
    const failed = await jobs.updateStatus(job.id, 'failed', {
      error: err instanceof Error ? err.message : String(err),
    });
    return NextResponse.json({ job: failed }, { status: 502 });
  }
}
