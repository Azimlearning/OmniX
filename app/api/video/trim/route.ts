import { NextRequest, NextResponse } from 'next/server';
import { join } from 'path';
import { randomUUID } from 'crypto';
import { db } from '@/lib/db/client';
import { startJob } from '@/lib/video/runner';
import { createFfmpegClient } from '@/lib/ffmpeg/client';
import { stageUpload, ensureVideoDir, cleanup } from '@/lib/video/workspace';
import { env } from '@/config/env';

// Async (fire-and-poll): returns { jobId } immediately; the UI polls /api/video/jobs/[id].
// Trim itself is near-instant (input-seek + stream copy), but it shares the async path so the whole
// video module behaves uniformly.
export async function POST(req: NextRequest) {
  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ error: 'Invalid form data' }, { status: 400 });
  }

  const file = formData.get('file') as File | null;
  const start = Number(formData.get('start'));
  const duration = Number(formData.get('duration'));
  if (!file || !Number.isFinite(start) || start < 0 || !Number.isFinite(duration) || duration <= 0) {
    return NextResponse.json(
      { error: 'Provide a video file, start (>= 0 seconds) and duration (> 0 seconds)' },
      { status: 400 }
    );
  }

  const inputPath = await stageUpload(file);
  const outDir = await ensureVideoDir();
  const output = join(outDir, `trimmed-${randomUUID()}.mp4`);
  const ffmpeg = createFfmpegClient({ ffmpegPath: env.ffmpegPath() });

  const { jobId } = startJob(db, { module: 'video', type: 'trim', input_path: inputPath }, async (onProgress) => {
    try {
      await ffmpeg.trim(inputPath, output, { start, duration }, onProgress);
      return { output_path: output, provider: 'ffmpeg' };
    } finally {
      await cleanup(inputPath);
    }
  });

  return NextResponse.json({ jobId }, { status: 202 });
}
