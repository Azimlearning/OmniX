import { NextRequest, NextResponse } from 'next/server';
import { join } from 'path';
import { randomUUID } from 'crypto';
import { db } from '@/lib/db/client';
import { startJob } from '@/lib/video/runner';
import { createFfmpegClient } from '@/lib/ffmpeg/client';
import { stageUpload, ensureVideoDir, cleanup } from '@/lib/video/workspace';
import { env } from '@/config/env';

// Burn a subtitle track (.srt/.vtt) permanently into the video (hardsub) via FFmpeg's subtitles
// filter. Re-encodes, so it runs async. Pairs with /api/video/transcribe's .srt output.
export async function POST(req: NextRequest) {
  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ error: 'Invalid form data' }, { status: 400 });
  }

  const file = formData.get('file') as File | null;
  const subtitles = formData.get('subtitles') as File | null;
  if (!file || !subtitles) {
    return NextResponse.json({ error: 'Provide a video file and a .srt/.vtt subtitles file' }, { status: 400 });
  }
  if (!/\.(srt|vtt|ass)$/i.test(subtitles.name)) {
    return NextResponse.json({ error: 'Subtitles must be a .srt, .vtt or .ass file' }, { status: 400 });
  }

  const inputPath = await stageUpload(file);
  const subPath = await stageUpload(subtitles);
  const outDir = await ensureVideoDir();
  const output = join(outDir, `subtitled-${randomUUID()}.mp4`);
  const ffmpeg = createFfmpegClient({ ffmpegPath: env.ffmpegPath() });

  const { jobId } = startJob(db, { module: 'video', type: 'burn-subtitles', input_path: inputPath }, async (onProgress) => {
    try {
      await ffmpeg.burnSubtitles(inputPath, subPath, output, onProgress);
      return { output_path: output, provider: 'ffmpeg' };
    } finally {
      await cleanup(inputPath, subPath);
    }
  });

  return NextResponse.json({ jobId }, { status: 202 });
}
