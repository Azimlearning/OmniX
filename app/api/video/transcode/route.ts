import { NextRequest, NextResponse } from 'next/server';
import { join } from 'path';
import { randomUUID } from 'crypto';
import { db } from '@/lib/db/client';
import { startJob } from '@/lib/video/runner';
import { createFfmpegClient } from '@/lib/ffmpeg/client';
import { stageUpload, ensureVideoDir, uploadedFile } from '@/lib/video/workspace';
import { produce, X264_PRESETS } from '@/lib/video/operations';
import { localOnlyResponse } from '@/lib/video/local-only';
import { env } from '@/config/env';

// Re-encode to H.264/AAC mp4. First genuinely long op — runs async; UI polls /api/video/jobs/[id].
export async function POST(req: NextRequest) {
  const unavailable = localOnlyResponse();
  if (unavailable) return unavailable;

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ error: 'Invalid form data' }, { status: 400 });
  }

  const file = uploadedFile(formData.get('file'));
  if (!file) {
    return NextResponse.json({ error: 'Provide a video file' }, { status: 400 });
  }
  const crfRaw = formData.get('crf');
  const crf = crfRaw != null && crfRaw !== '' ? Number(crfRaw) : undefined;
  if (crf !== undefined && (!Number.isInteger(crf) || crf < 0 || crf > 51)) {
    return NextResponse.json({ error: 'crf must be an integer 0-51' }, { status: 400 });
  }
  const preset = String(formData.get('preset') ?? '').trim().toLowerCase() || undefined;
  if (preset && !X264_PRESETS.includes(preset)) {
    return NextResponse.json({ error: `Preset must be one of: ${X264_PRESETS.join(', ')}` }, { status: 400 });
  }

  const inputPath = await stageUpload(file);
  const outDir = await ensureVideoDir();
  const output = join(outDir, `transcoded-${randomUUID()}.mp4`);
  const ffmpeg = createFfmpegClient({ ffmpegPath: env.ffmpegPath() });

  const { jobId } = startJob(db, { module: 'video', type: 'transcode', input_path: inputPath }, async (onProgress) => {
    await produce(output, [inputPath], () => ffmpeg.transcode(inputPath, output, { crf, preset }, onProgress));
    return { output_path: output, provider: 'ffmpeg' };
  });

  return NextResponse.json({ jobId }, { status: 202 });
}
