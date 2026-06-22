import { NextRequest, NextResponse } from 'next/server';
import { join } from 'path';
import { randomUUID } from 'crypto';
import { writeFile } from 'fs/promises';
import { db } from '@/lib/db/client';
import { startJob } from '@/lib/video/runner';
import { createFfmpegClient } from '@/lib/ffmpeg/client';
import { stageUpload, ensureVideoDir, videoTmpDir, cleanup } from '@/lib/video/workspace';
import { env } from '@/config/env';

// Join multiple clips via FFmpeg's concat demuxer. Inputs must be the same codec/params for stream
// copy to work (no re-encode) — fine for clips exported from the same source/pipeline.
export async function POST(req: NextRequest) {
  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ error: 'Invalid form data' }, { status: 400 });
  }

  const files = formData.getAll('files') as File[];
  if (files.length < 2) {
    return NextResponse.json({ error: 'Provide at least 2 video files to concatenate' }, { status: 400 });
  }

  const inputPaths = await Promise.all(files.map((f) => stageUpload(f)));
  // concat-demuxer list file: one `file '<abs path>'` per line, single quotes in paths escaped.
  const listPath = join(videoTmpDir(), `concat-${randomUUID()}.txt`);
  const listBody = inputPaths.map((p) => `file '${p.replace(/'/g, "'\\''")}'`).join('\n');
  await writeFile(listPath, listBody);

  const outDir = await ensureVideoDir();
  const output = join(outDir, `concat-${randomUUID()}.mp4`);
  const ffmpeg = createFfmpegClient({ ffmpegPath: env.ffmpegPath() });

  const { jobId } = startJob(db, { module: 'video', type: 'concat' }, async (onProgress) => {
    try {
      await ffmpeg.concat(listPath, output, onProgress);
      return { output_path: output, provider: 'ffmpeg' };
    } finally {
      await cleanup(listPath, ...inputPaths);
    }
  });

  return NextResponse.json({ jobId }, { status: 202 });
}
