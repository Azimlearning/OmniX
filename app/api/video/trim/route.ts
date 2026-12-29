import { NextRequest, NextResponse } from 'next/server';
import { join } from 'path';
import { randomUUID } from 'crypto';
import { db } from '@/lib/db/client';
import { startJob } from '@/lib/video/runner';
import { createFfmpegClient } from '@/lib/ffmpeg/client';
import { stageUpload, ensureVideoDir, uploadedFile } from '@/lib/video/workspace';
import { produce, trimVideo } from '@/lib/video/operations';
import { localOnlyResponse } from '@/lib/video/local-only';
import { env } from '@/config/env';
import { assetStore } from '@/lib/storage';
import { jobRepository } from '@/lib/repository';
import { productionJobDispatcher } from '@/lib/jobs/dispatcher';

// Async (fire-and-poll): returns { jobId } immediately; the UI polls /api/video/jobs/[id].
// The local path re-encodes so the cut lands on the requested second, not the nearest keyframe.
export async function POST(req: NextRequest) {
  const unavailable = localOnlyResponse({ hasCloudDispatcher: true });
  if (unavailable) return unavailable;

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ error: 'Invalid form data' }, { status: 400 });
  }

  const file = uploadedFile(formData.get('file'));
  const start = Number(formData.get('start'));
  const duration = Number(formData.get('duration'));
  if (!file || !Number.isFinite(start) || start < 0 || !Number.isFinite(duration) || duration <= 0) {
    return NextResponse.json(
      { error: 'Provide a video file, start (>= 0 seconds) and duration (> 0 seconds)' },
      { status: 400 }
    );
  }

  // Production uses durable Cloud Tasks + Cloud Run. Local development deliberately retains the
  // existing in-process runner so Docker/Google Cloud are never required on this machine.
  if (process.env.OMNIX_JOB_DISPATCHER === 'cloud-tasks') {
    if (process.env.OMNIX_STORAGE_MODE !== 'blob' || process.env.OMNIX_DB_MODE !== 'neon') {
      return NextResponse.json({ error: 'Durable video jobs require OMNIX_STORAGE_MODE=blob and OMNIX_DB_MODE=neon' }, { status: 503 });
    }
    const inputKey = `video/input-${randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    const jobs = jobRepository();
    const job = await jobs.create({
      module: 'video',
      type: 'trim',
      inputAssetKey: inputKey,
      requestJson: { start, duration, sourceContentType: file.type || 'video/mp4' },
    });
    try {
      await assetStore().put({
        key: inputKey,
        data: Buffer.from(await file.arrayBuffer()),
        contentType: file.type || 'video/mp4',
      });
      await productionJobDispatcher().dispatch({
        version: 1,
        jobId: job.id,
        module: 'video',
        kind: 'trim',
        inputAssetKeys: [inputKey],
        options: { start, duration },
      });
      return NextResponse.json({ jobId: job.id }, { status: 202 });
    } catch (err) {
      const failed = await jobs.updateStatus(job.id, 'failed', { error: err instanceof Error ? err.message : String(err) });
      return NextResponse.json({ job: failed }, { status: 502 });
    }
  }

  const inputPath = await stageUpload(file);
  const outDir = await ensureVideoDir();
  const output = join(outDir, `trimmed-${randomUUID()}.mp4`);
  const ffmpeg = createFfmpegClient({ ffmpegPath: env.ffmpegPath() });

  const { jobId } = startJob(db, { module: 'video', type: 'trim', input_path: inputPath }, async (onProgress) => {
    await produce(output, [inputPath], () => trimVideo(ffmpeg, inputPath, output, { start, duration }, onProgress));
    return { output_path: output, provider: 'ffmpeg' };
  });

  return NextResponse.json({ jobId }, { status: 202 });
}
