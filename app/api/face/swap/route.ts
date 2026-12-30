import { NextRequest, NextResponse } from 'next/server';
import { jobRepository } from '@/lib/repository';
import { apiCallLedger } from '@/lib/repository/ledger';
import { assetStore } from '@/lib/storage';
import { uploadedFile } from '@/lib/video/workspace';
import { runChain } from '@/lib/providers/router';
import { swapFaceChain } from '@/config/providers';
import { preparePhoto } from '@/lib/face/photo';
import { applyWatermark } from '@/lib/face/watermark';
import { isVisitor, ownedKey } from '@/lib/visitor';
import { visitorAiRefusal } from '@/lib/visitor-budget';

export const maxDuration = 300;

const MAX_BYTES = 20 * 1024 * 1024;
const badRequest = (error: string) => NextResponse.json({ error }, { status: 400 });

// The safety boundary (ADR-007/D-10/D-15/D-16) is enforced HERE, not just in the UI, and BEFORE any
// provider call: a swap is refused outright without an explicit consent acknowledgement, and the
// result is labelled by default. Only the owner can turn the label off, never a visitor.
export async function POST(req: NextRequest) {
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return badRequest('The photos could not be read. They may be too large: try smaller ones.');
  }

  const face = uploadedFile(form.get('sourceFace'));
  const target = uploadedFile(form.get('targetImage'));
  if (!face || !target) return badRequest('Choose both photos.');
  if (face.size > MAX_BYTES || target.size > MAX_BYTES) return badRequest('Each photo can be up to 20 MB.');
  if (form.get('consent') !== 'true') {
    return badRequest('Permission is needed: confirm you have the right to use these photos, and that you understand this changes the face of a real person.');
  }
  const labelled = (await isVisitor()) || form.get('watermark') !== 'false';

  const [sourceFaceImage, targetImage] = await Promise.all([face, target].map(async (file) => preparePhoto(Buffer.from(await file.arrayBuffer()))));
  if (!sourceFaceImage || !targetImage) return badRequest('One of the photos could not be opened. Use a JPEG, PNG or WebP picture.');

  // The dearest single result in the chain, with room for one that is paid for and then unusable.
  const refusal = await visitorAiRefusal(0.08);
  if (refusal) return refusal;

  const jobs = jobRepository();
  const job = await jobs.create({ module: 'face', type: 'swap' });
  try {
    await jobs.updateStatus(job.id, 'running');
    const result = await runChain(swapFaceChain, { sourceFaceImage, targetImage }, { onAttempt: apiCallLedger(job.id, 'face.swap') });
    const picture = labelled ? await applyWatermark(result.data) : result.data;
    const stored = await assetStore().put({ key: await ownedKey(`face/swap/${job.id}/face-swap.png`), data: picture, contentType: 'image/png' });
    const done = await jobs.updateStatus(job.id, 'done', { outputAssetKey: stored.key, provider: result.provider, costEstimate: result.costEstimate });
    return NextResponse.json({ job: done, watermarked: labelled });
  } catch (err) {
    const failed = await jobs.updateStatus(job.id, 'failed', { error: err instanceof Error ? err.message : String(err) });
    return NextResponse.json({ job: failed }, { status: 502 });
  }
}
