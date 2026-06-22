import { NextRequest, NextResponse } from 'next/server';
import { join } from 'path';
import { randomUUID } from 'crypto';
import { db } from '@/lib/db/client';
import { startJob } from '@/lib/video/runner';
import { createFfmpegClient } from '@/lib/ffmpeg/client';
import { ensureVideoDir, videoTmpDir } from '@/lib/video/workspace';
import { renderMotionForgeFrames, cleanupFrames } from '@/lib/motionforge/renderer';
import { env } from '@/config/env';

// Async (fire-and-poll): returns { jobId } immediately; the UI polls /api/video/jobs/[id]. Unlike
// the OpenCut export bridge (already-rendered buffer, synchronous persist), this genuinely renders
// — Playwright screenshots every frame, then FFmpeg assembles them — so it must go through the same
// async job runner as the other slow video operations.
export async function POST(req: NextRequest) {
  let body: { text?: unknown; fps?: unknown; width?: unknown; height?: unknown; durationInFrames?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const text = typeof body.text === 'string' ? body.text.trim() : '';
  const fps = Number(body.fps ?? 30);
  const width = Number(body.width ?? 1280);
  const height = Number(body.height ?? 720);
  const durationInFrames = Number(body.durationInFrames ?? 60);

  if (
    !text ||
    !Number.isFinite(fps) || fps <= 0 ||
    !Number.isFinite(width) || width <= 0 ||
    !Number.isFinite(height) || height <= 0 ||
    !Number.isFinite(durationInFrames) || durationInFrames <= 0 || durationInFrames > 600
  ) {
    return NextResponse.json(
      { error: 'Provide text, and optionally fps/width/height/durationInFrames (durationInFrames <= 600)' },
      { status: 400 }
    );
  }

  const framesDir = join(videoTmpDir(), `motionforge-${randomUUID()}`);
  const ffmpeg = createFfmpegClient({ ffmpegPath: env.ffmpegPath() });

  const { jobId } = startJob(db, { module: 'video', type: 'motionforge-render' }, async (onProgress) => {
    try {
      // Render is 0-90% of progress, encode is the remaining 10% — frame capture dominates wall time.
      await renderMotionForgeFrames(framesDir, { text, fps, width, height, durationInFrames }, (pct) =>
        onProgress(pct * 0.9)
      );
      const outDir = await ensureVideoDir();
      const output = join(outDir, `motionforge-${randomUUID()}.mp4`);
      await ffmpeg.framesToVideo(framesDir, output, { fps }, (pct) => onProgress(90 + pct * 0.1));
      return { output_path: output, provider: 'motionforge-playwright' };
    } finally {
      await cleanupFrames(framesDir);
    }
  });

  return NextResponse.json({ jobId }, { status: 202 });
}
