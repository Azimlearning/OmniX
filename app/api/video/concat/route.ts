import { NextRequest, NextResponse } from 'next/server';
import { join } from 'path';
import { randomUUID } from 'crypto';
import { db } from '@/lib/db/client';
import { startJob } from '@/lib/video/runner';
import { createFfmpegClient } from '@/lib/ffmpeg/client';
import { stageUpload, ensureVideoDir, videoTmpDir, uploadedFile } from '@/lib/video/workspace';
import { concatClips, produce } from '@/lib/video/operations';
import { localOnlyResponse } from '@/lib/video/local-only';
import { env } from '@/config/env';

// Join clips. Matching clips are stream-copied; clips that differ are re-encoded to match the first.
export async function POST(req: NextRequest) {
  const unavailable = localOnlyResponse();
  if (unavailable) return unavailable;

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ error: 'Invalid form data' }, { status: 400 });
  }

  const files = formData.getAll('files').map(uploadedFile);
  if (files.length < 2 || files.some((f) => !f)) {
    return NextResponse.json({ error: 'Provide at least 2 non-empty video files to join' }, { status: 400 });
  }

  const inputPaths = await Promise.all(files.map((f) => stageUpload(f!)));
  const listPath = join(videoTmpDir(), `concat-${randomUUID()}.txt`);

  const outDir = await ensureVideoDir();
  const output = join(outDir, `concat-${randomUUID()}.mp4`);
  const ffmpeg = createFfmpegClient({ ffmpegPath: env.ffmpegPath() });

  const { jobId } = startJob(db, { module: 'video', type: 'concat' }, async (onProgress) => {
    await produce(output, [listPath, ...inputPaths], () => concatClips(ffmpeg, inputPaths, output, listPath, onProgress));
    return { output_path: output, provider: 'ffmpeg' };
  });

  return NextResponse.json({ jobId }, { status: 202 });
}
