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
import { hosted, runInRequest } from '@/lib/video/hosted-job';
import { audioSeconds } from '@/lib/video/audio-length';
import { visitorAiRefusal } from '@/lib/visitor-budget';
import { env } from '@/config/env';

export const maxDuration = 300;

const WHISPER_PER_MINUTE = 0.006;
const LONGEST_MINUTES = 15;

// Auto-captions: send an audio/video file to Whisper, write the .srt to the workspace. Async via the
// job runner for UI consistency (and because long media takes a while). The .srt feeds burn-subtitles.
export async function POST(req: NextRequest) {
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

  if (hosted()) {
    // The page has already turned the clip into small speech audio. Its length sets the price, so it
    // is measured here and never taken from the caller.
    const data = Buffer.from(await file.arrayBuffer());
    const seconds = await audioSeconds(data);
    if (!seconds) return NextResponse.json({ error: 'The sound in this file could not be read.' }, { status: 400 });
    if (seconds > LONGEST_MINUTES * 60 + 5) return NextResponse.json({ error: `Captions work on clips up to ${LONGEST_MINUTES} minutes here. Trim the clip first.` }, { status: 400 });
    const refusal = await visitorAiRefusal((Math.ceil(seconds) / 60) * WHISPER_PER_MINUTE);
    if (refusal) return refusal;
    return runInRequest({ module: 'video', type: 'transcribe' }, async (jobId) => {
      const audio = { data, name: 'audio.mp3', mimeType: 'audio/mpeg' };
      const result = await runChain(transcribeChain, { audio, durationSeconds: seconds }, { onAttempt: apiCallLedger(jobId, 'video.transcribe') });
      return { ...result, data: Buffer.from(result.data, 'utf-8'), name: 'captions.srt' };
    });
  }

  const refusal = await visitorAiRefusal(0.1);
  if (refusal) return refusal;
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
