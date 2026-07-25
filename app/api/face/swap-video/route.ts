import { NextRequest, NextResponse } from 'next/server';
import { join } from 'path';
import { mkdir, writeFile } from 'fs/promises';
import { homedir } from 'os';
import { db } from '@/lib/db/client';
import { startJob } from '@/lib/video/runner';
import { filterChainByForce, runChain } from '@/lib/providers/router';
import { swapFaceVideoChain } from '@/config/providers';
import { createFfmpegClient } from '@/lib/ffmpeg/client';
import { cleanup } from '@/lib/video/workspace';

const WORKSPACE = process.env.OMNIX_WORKSPACE_DIR ?? join(homedir(), 'OmniX', 'workspace');

// P4 Stage C's safety boundary is intentionally duplicated at the transport boundary rather than
// delegated to the page. No provider upload happens until consent has been accepted. Watermarking is
// on by default and performed after either the managed or GPU provider returns.
export async function POST(req: NextRequest) {
  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ error: 'Invalid form data' }, { status: 400 });
  }
  const sourceFace = formData.get('sourceFace') as File | null;
  const targetVideo = formData.get('targetVideo') as File | null;
  const consent = formData.get('consent');
  const watermark = formData.get('watermark');
  const forceRaw = formData.get('force');
  if (!sourceFace || !targetVideo) return NextResponse.json({ error: 'Provide sourceFace and targetVideo files' }, { status: 400 });
  if (!targetVideo.type.startsWith('video/')) return NextResponse.json({ error: 'targetVideo must be a video file' }, { status: 400 });
  if (consent !== 'true') return NextResponse.json({ error: 'Consent required before a face swap can run.' }, { status: 400 });
  if (forceRaw !== null && forceRaw !== '' && forceRaw !== 'gpu') return NextResponse.json({ error: "force must be 'gpu' when provided" }, { status: 400 });

  const face = { data: Buffer.from(await sourceFace.arrayBuffer()).toString('base64'), mimeType: sourceFace.type || 'image/png' };
  const video = { data: Buffer.from(await targetVideo.arrayBuffer()).toString('base64'), mimeType: targetVideo.type || 'video/mp4' };
  const applyWatermark = watermark !== 'false';
  const outDir = join(WORKSPACE, 'face');
  await mkdir(outDir, { recursive: true });

  const { jobId } = startJob(db, { module: 'face', type: 'swap-video' }, async (onProgress) => {
    const rawPath = join(outDir, `swap-video-raw-${crypto.randomUUID()}.mp4`);
    const outputPath = join(outDir, `swap-video-${crypto.randomUUID()}.mp4`);
    try {
      onProgress(5);
      const result = await runChain(filterChainByForce(swapFaceVideoChain, forceRaw === 'gpu' ? 'gpu' : undefined), { sourceFaceImage: face, targetVideo: video });
      onProgress(70);
      await writeFile(rawPath, result.data);
      if (applyWatermark) {
        await createFfmpegClient().watermarkVideo(rawPath, outputPath, 'AI-GENERATED', (pct) => onProgress(70 + pct * 0.3));
        await cleanup(rawPath);
      } else {
        await writeFile(outputPath, result.data);
        await cleanup(rawPath);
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
