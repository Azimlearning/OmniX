import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import { jobRepository } from '@/lib/repository';
import { apiCallLedger } from '@/lib/repository/ledger';
import { runChain } from '@/lib/providers/router';
import { generateImageChain } from '@/config/providers';
import { assetStore } from '@/lib/storage';
import { ownedKey } from '@/lib/visitor';
import { visitorAiRefusal } from '@/lib/visitor-budget';
import { MAX_IMAGE_BYTES, badRequest, bodyTooLarge, detectImage, readPrompt } from '../_shared';

const TOO_LARGE = 'The image is larger than 20 MB. Choose a smaller one.';

// One route covers inpainting, background removal, object swap/removal, style transfer, and
// prompt-based edits (PRD §5.3) — all are the same image+prompt request to Nano Banana, just a
// different prompt. No separate endpoint per edit type, same reasoning as PDF's analyze presets.
export const maxDuration = 300;

export async function POST(req: NextRequest) {
  if (bodyTooLarge(req, MAX_IMAGE_BYTES + 1024 * 1024)) return badRequest(TOO_LARGE);
  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return badRequest('Could not read the upload. The file may be larger than the server accepts.');
  }

  const file = formData.get('image');
  if (!(file instanceof File) || file.size === 0) return badRequest('Choose an image to edit.');
  if (file.size > MAX_IMAGE_BYTES) return badRequest(TOO_LARGE);
  const read = readPrompt(formData.get('prompt'));
  if ('error' in read) return badRequest(read.error);
  const { prompt } = read;

  const buffer = Buffer.from(await file.arrayBuffer());
  const source = await detectImage(buffer);
  if (!source) return badRequest('Use a PNG, JPEG or WebP image.');

  const refusal = await visitorAiRefusal(0.05);
  if (refusal) return refusal;

  const jobs = jobRepository();
  const job = await jobs.create({ module: 'image', type: 'edit', requestJson: { prompt, sourceContentType: source.mimeType } });
  try {
    await jobs.updateStatus(job.id, 'running');
    const sourceImage = { data: buffer.toString('base64'), mimeType: source.mimeType };
    const result = await runChain(
      generateImageChain,
      { prompt, sourceImage },
      { onAttempt: apiCallLedger(job.id, 'image.edit') }
    );

    const type = await detectImage(result.data);
    if (!type) throw new Error(`${result.provider} returned data that is not a PNG, JPEG or WebP image`);
    const output = await assetStore().put({
      key: await ownedKey(`image/edited-${job.id}-${randomUUID()}.${type.ext}`),
      data: result.data,
      contentType: type.mimeType,
    });

    const done = await jobs.updateStatus(job.id, 'done', {
      outputAssetKey: output.key,
      provider: result.provider,
      costEstimate: result.costEstimate,
    });
    return NextResponse.json({ job: done, mimeType: type.mimeType });
  } catch (err) {
    const failed = await jobs.updateStatus(job.id, 'failed', {
      error: err instanceof Error ? err.message : String(err),
    });
    return NextResponse.json({ job: failed }, { status: 502 });
  }
}
