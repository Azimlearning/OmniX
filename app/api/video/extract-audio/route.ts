import { NextRequest, NextResponse } from 'next/server';
import { join } from 'path';
import { randomUUID } from 'crypto';
import { db } from '@/lib/db/client';
import { startJob } from '@/lib/video/runner';
import { createFfmpegClient } from '@/lib/ffmpeg/client';
import { stageUpload, ensureVideoDir, cleanup } from '@/lib/video/workspace';
import { env } from '@/config/env';

// Strip the audio track to an mp3. Async for consistency (also the natural input to /transcribe).
export async function POST(req: NextRequest) {
  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ error: 'Invalid form data' }, { status: 400 });
  }

  const file = formData.get('file') as File | null;
  if (!file) {
    return NextResponse.json({ error: 'Provide a video file' }, { status: 400 });
  }

  const inputPath = await stageUpload(file);
  const outDir = await ensureVideoDir();
  const output = join(outDir, `audio-${randomUUID()}.mp3`);
  const ffmpeg = createFfmpegClient({ ffmpegPath: env.ffmpegPath() });

  const { jobId } = startJob(db, { module: 'video', type: 'extract-audio', input_path: inputPath }, async (onProgress) => {
    try {
      await ffmpeg.extractAudio(inputPath, output, {}, onProgress);
      return { output_path: output, provider: 'ffmpeg' };
    } finally {
      await cleanup(inputPath);
    }
  });

  return NextResponse.json({ jobId }, { status: 202 });
}
