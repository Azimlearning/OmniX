import { NextRequest, NextResponse } from 'next/server';
import { join } from 'path';
import { randomUUID } from 'crypto';
import { writeFile } from 'fs/promises';
import { db } from '@/lib/db/client';
import { startJob } from '@/lib/video/runner';
import { runChain } from '@/lib/providers/router';
import { transcribeChain } from '@/config/providers';
import { ensureVideoDir } from '@/lib/video/workspace';

// Auto-captions: send an audio/video file to Whisper, write the .srt to the workspace. Async via the
// job runner for UI consistency (and because long media takes a while). The .srt feeds burn-subtitles.
export async function POST(req: NextRequest) {
  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ error: 'Invalid form data' }, { status: 400 });
  }

  const file = formData.get('file') as File | null;
  if (!file) {
    return NextResponse.json({ error: 'Provide an audio or video file' }, { status: 400 });
  }
  const durationRaw = formData.get('durationSeconds');
  const durationSeconds = durationRaw != null && durationRaw !== '' ? Number(durationRaw) : undefined;

  const data = Buffer.from(await file.arrayBuffer());
  const audio = { data, name: file.name, mimeType: file.type || 'application/octet-stream' };
  const outDir = await ensureVideoDir();
  const output = join(outDir, `captions-${randomUUID()}.srt`);

  const { jobId } = startJob(db, { module: 'video', type: 'transcribe' }, async () => {
    const result = await runChain(transcribeChain, { audio, durationSeconds });
    await writeFile(output, result.data, 'utf-8');
    return { output_path: output, provider: result.provider, cost_estimate: result.costEstimate };
  });

  return NextResponse.json({ jobId }, { status: 202 });
}
