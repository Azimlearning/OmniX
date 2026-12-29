import { NextRequest, NextResponse } from 'next/server';
import { join } from 'path';
import { mkdir, writeFile } from 'fs/promises';
import { db } from '@/lib/db/client';
import { startJob } from '@/lib/video/runner';
import { filterChainByForce, runChain } from '@/lib/providers/router';
import { swapFaceVideoChain } from '@/config/providers';
import { createFfmpegClient } from '@/lib/ffmpeg/client';
import { cleanup, faceDir, uploadedFile } from '@/lib/video/workspace';
import { produce } from '@/lib/video/operations';
import { apiCallLedger } from '@/lib/repository/ledger';
import { localOnlyResponse } from '@/lib/video/local-only';
import { env } from '@/config/env';

// P4 Stage C's safety boundary is intentionally duplicated at the transport boundary rather than
// delegated to the page. No provider upload happens until consent has been accepted. Watermarking is
// on by default and performed after either the managed or GPU provider returns.
export async function POST(req: NextRequest) {
  const unavailable = localOnlyResponse();
  if (unavailable) return unavailable;

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ error: 'Invalid form data' }, { status: 400 });
  }
  const sourceFace = uploadedFile(formData.get('sourceFace'));
  const targetVideo = uploadedFile(formData.get('targetVideo'));
  const consent = formData.get('consent');
  const watermark = formData.get('watermark');
  const forceRaw = formData.get('force');
  if (!sourceFace || !targetVideo) return NextResponse.json({ error: 'Provide sourceFace and targetVideo files' }, { status: 400 });
  if (!targetVideo.type.startsWith('video/')) return NextResponse.json({ error: 'targetVideo must be a video file' }, { status: 400 });
  if (sourceFace.type && !sourceFace.type.startsWith('image/')) return NextResponse.json({ error: 'sourceFace must be an image file' }, { status: 400 });
  if (consent !== 'true') return NextResponse.json({ error: 'Consent required before a face swap can run.' }, { status: 400 });
  if (forceRaw !== null && forceRaw !== '' && forceRaw !== 'gpu') return NextResponse.json({ error: "force must be 'gpu' when provided" }, { status: 400 });

  const face = { data: Buffer.from(await sourceFace.arrayBuffer()).toString('base64'), mimeType: sourceFace.type || 'image/png' };
  const video = { data: Buffer.from(await targetVideo.arrayBuffer()).toString('base64'), mimeType: targetVideo.type || 'video/mp4' };
  const applyWatermark = watermark !== 'false';
  const outDir = faceDir();
  await mkdir(outDir, { recursive: true });

  const { jobId } = startJob(db, { module: 'face', type: 'swap-video' }, async (onProgress, jobId) => {
    const rawPath = join(outDir, `swap-video-raw-${crypto.randomUUID()}.mp4`);
    const outputPath = join(outDir, `swap-video-${crypto.randomUUID()}.mp4`);
    try {
      onProgress(5);
      const result = await runChain(filterChainByForce(swapFaceVideoChain, forceRaw === 'gpu' ? 'gpu' : undefined), { sourceFaceImage: face, targetVideo: video }, { onAttempt: apiCallLedger(jobId, 'face.swap-video') });
      onProgress(70);
      await writeFile(rawPath, result.data);
      if (applyWatermark) {
        const ffmpeg = createFfmpegClient({ ffmpegPath: env.ffmpegPath() });
        await produce(outputPath, [rawPath], () =>
          ffmpeg.watermarkVideo(rawPath, outputPath, 'AI-GENERATED', (pct) => onProgress(70 + pct * 0.3))
        );
      } else {
        await produce(outputPath, [rawPath], () => writeFile(outputPath, result.data));
      }
      onProgress(100);
      return { output_path: outputPath, provider: result.provider, cost_estimate: result.costEstimate };
    } catch (error) {
      await cleanup(rawPath, outputPath);
      throw error;
    }
  });
  return NextResponse.json({ jobId, watermarked: applyWatermark }, { status: 202 });
}
