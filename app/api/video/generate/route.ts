import { NextRequest, NextResponse } from 'next/server';
import { join } from 'path';
import { randomUUID } from 'crypto';
import { writeFile } from 'fs/promises';
import { db } from '@/lib/db/client';
import { startJob } from '@/lib/video/runner';
import { runChain } from '@/lib/providers/router';
import { generateVideoChain } from '@/config/providers';
import { ensureVideoDir } from '@/lib/video/workspace';
import { apiCallLedger } from '@/lib/repository/ledger';
import { produce } from '@/lib/video/operations';
import { localOnlyResponse } from '@/lib/video/local-only';
import { compileSeedancePrompt, type SeedanceShotBrief } from '@/lib/seedance/director';

// AI video generation via fal.ai (text→video, or image→video when imageUrl is supplied). Async: the
// model runs on fal's queue and can take minutes. imageUrl must be a publicly-fetchable URL (uploading
// a local image through fal storage is a future enhancement — see P3 plan §4 item 8).
export async function POST(req: NextRequest) {
  const unavailable = localOnlyResponse();
  if (unavailable) return unavailable;

  let body: { prompt?: string; imageUrl?: string; seedance?: SeedanceShotBrief };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const imageUrl = body?.imageUrl;
  if (imageUrl !== undefined && (typeof imageUrl !== 'string' || !/^(https?:\/\/|data:image\/)/i.test(imageUrl))) {
    return NextResponse.json({ error: 'Source image URL must start with http:// or https://' }, { status: 400 });
  }
  const brief = body?.seedance;
  if (brief && ![brief.intent, brief.subject, brief.action, brief.endpoint].every((v) => typeof v === 'string' && v.trim())) {
    return NextResponse.json({ error: 'A shot brief needs intent, subject, action and endpoint' }, { status: 400 });
  }
  const prompt = brief ? compileSeedancePrompt(brief) : body?.prompt;
  if (typeof prompt !== 'string' || !prompt.trim()) {
    return NextResponse.json({ error: 'prompt is required' }, { status: 400 });
  }

  const outDir = await ensureVideoDir();
  const output = join(outDir, `generated-${randomUUID()}.mp4`);

  const { jobId } = startJob(db, { module: 'video', type: 'generate' }, async (_onProgress, jobId) => {
    const result = await runChain(generateVideoChain, { prompt, imageUrl }, { onAttempt: apiCallLedger(jobId, 'video.generate') });
    await produce(output, [], () => writeFile(output, result.data));
    return { output_path: output, provider: result.provider, cost_estimate: result.costEstimate };
  });

  return NextResponse.json({ jobId }, { status: 202 });
}
