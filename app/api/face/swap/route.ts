import { NextRequest, NextResponse } from 'next/server';
import { join } from 'path';
import { mkdir, writeFile } from 'fs/promises';
import { jobRepository } from '@/lib/repository';
import { apiCallLedger } from '@/lib/repository/ledger';
import { faceDir, uploadedFile } from '@/lib/video/workspace';
import { runChain } from '@/lib/providers/router';
import { swapFaceChain } from '@/config/providers';
import { applyWatermark } from '@/lib/face/watermark';

// P4 Stage B face swap. Same synchronous request/response pattern as /api/image/generate and
// /api/image/edit (fal's swap is a single fast call, not a multi-minute encode — doesn't need the
// async startJob/poll machinery P3's video ops use).
//
// The safety boundary (ADR-007/D-10/D-15/D-16) is enforced HERE, not just in the UI, and BEFORE any
// provider call: a swap is refused outright without an explicit consent acknowledgement, and the
// output is watermarked by DEFAULT (opt-out via watermark:'false', not opt-in) so the safe path is
// the path of least resistance, not something a caller has to remember to ask for.
export async function POST(req: NextRequest) {
  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ error: 'Invalid form data' }, { status: 400 });
  }

  const sourceFace = uploadedFile(formData.get('sourceFace'));
  const targetImage = uploadedFile(formData.get('targetImage'));
  const consent = formData.get('consent');
  const watermark = formData.get('watermark');

  if (!sourceFace || !targetImage) {
    return NextResponse.json({ error: 'Provide sourceFace and targetImage images' }, { status: 400 });
  }
  if ([sourceFace, targetImage].some((f) => f.type && !f.type.startsWith('image/'))) {
    return NextResponse.json({ error: 'sourceFace and targetImage must be image files' }, { status: 400 });
  }
  if (consent !== 'true') {
    return NextResponse.json(
      {
        error:
          'Consent required: confirm you have the right to use these images and understand this is a face-swap of a real person before continuing.',
      },
      { status: 400 }
    );
  }
  const applyWatermarkOutput = watermark !== 'false'; // default ON — opt-out, not opt-in

  const jobs = jobRepository();
  const job = await jobs.create({ module: 'face', type: 'swap' });
  try {
    await jobs.updateStatus(job.id, 'running');
    const sourceFaceImage = {
      data: Buffer.from(await sourceFace.arrayBuffer()).toString('base64'),
      mimeType: sourceFace.type || 'image/png',
    };
    const targetImageInput = {
      data: Buffer.from(await targetImage.arrayBuffer()).toString('base64'),
      mimeType: targetImage.type || 'image/png',
    };

    const result = await runChain(
      swapFaceChain,
      { sourceFaceImage, targetImage: targetImageInput },
      { onAttempt: apiCallLedger(job.id, 'face.swap') }
    );
    const finalImage = applyWatermarkOutput ? await applyWatermark(result.data) : result.data;

    const outDir = faceDir();
    await mkdir(outDir, { recursive: true });
    const outPath = join(outDir, `swap-${job.id}.png`);
    await writeFile(outPath, finalImage);

    const done = await jobs.updateStatus(job.id, 'done', {
      outputAssetKey: outPath,
      provider: result.provider,
      costEstimate: result.costEstimate,
    });
    return NextResponse.json({
      job: done,
      imageBase64: finalImage.toString('base64'),
      watermarked: applyWatermarkOutput,
    });
  } catch (err) {
    const failed = await jobs.updateStatus(job.id, 'failed', {
      error: err instanceof Error ? err.message : String(err),
    });
    return NextResponse.json({ job: failed }, { status: 502 });
  }
}
