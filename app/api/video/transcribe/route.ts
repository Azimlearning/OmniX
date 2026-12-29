import { NextRequest, NextResponse } from 'next/server';
import { join } from 'path';
import { randomUUID } from 'crypto';
import { readFile, writeFile } from 'fs/promises';
import { db } from '@/lib/db/client';
import { startJob } from '@/lib/video/runner';
import { runChain } from '@/lib/providers/router';
import { transcribeChain } from '@/config/providers';
import { stageUpload, ensureVideoDir, videoTmpDir, uploadedFile, cleanup } from '@/lib/video/workspace';
import { createFfmpegClient } from '@/lib/ffmpeg/client';
import { prepareWhisperAudio } from '@/lib/video/operations';
import { apiCallLedger } from '@/lib/repository/ledger';
import { localOnlyResponse } from '@/lib/video/local-only';
import { env } from '@/config/env';

// Auto-captions: send an audio/video file to Whisper, write the .srt to the workspace. Async via the
// job runner for UI consistency (and because long media takes a while). The .srt feeds burn-subtitles.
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
    return NextResponse.json({ error: 'Provide an audio or video file' }, { status: 400 });
  }

  const inputPath = await stageUpload(file);
  const audioPath = join(videoTmpDir(), `speech-${randomUUID()}.mp3`);
  const outDir = await ensureVideoDir();
  const output = join(outDir, `captions-${randomUUID()}.srt`);
  const ffmpeg = createFfmpegClient({ ffmpegPath: env.ffmpegPath() });

  const { jobId } = startJob(db, { module: 'video', type: 'transcribe' }, async (_onProgress, jobId) => {
    try {
      const durationSeconds = await prepareWhisperAudio(ffmpeg, inputPath, audioPath);
      const audio = { data: await readFile(audioPath), name: 'audio.mp3', mimeType: 'audio/mpeg' };
      const result = await runChain(transcribeChain, { audio, durationSeconds }, { onAttempt: apiCallLedger(jobId, 'video.transcribe') });
      await writeFile(output, result.data, 'utf-8');
      return { output_path: output, provider: result.provider, cost_estimate: result.costEstimate };
    } finally {
      await cleanup(inputPath, audioPath);
    }
  });

  return NextResponse.json({ jobId }, { status: 202 });
}
