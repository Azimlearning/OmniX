import { NextRequest, NextResponse } from 'next/server';
import { join } from 'path';
import { randomUUID } from 'crypto';
import { writeFile } from 'fs/promises';
import { db } from '@/lib/db/client';
import { startJob } from '@/lib/video/runner';
import { runChain } from '@/lib/providers/router';
import { generateVideoChain } from '@/config/providers';
import { ensureVideoDir } from '@/lib/video/workspace';
import { compileSeedancePrompt, type SeedanceShotBrief } from '@/lib/seedance/director';

// AI video generation via fal.ai (text→video, or image→video when imageUrl is supplied). Async: the
// model runs on fal's queue and can take minutes. imageUrl must be a publicly-fetchable URL (uploading
// a local image through fal storage is a future enhancement — see P3 plan §4 item 8).
export async function POST(req: NextRequest) {
  let body: { prompt?: string; imageUrl?: string; seedance?: SeedanceShotBrief };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const { imageUrl } = body;
  const prompt = body.seedance ? compileSeedancePrompt(body.seedance) : body.prompt;
  if (!prompt || !prompt.trim()) {
    return NextResponse.json({ error: 'prompt is required' }, { status: 400 });
  }

  const outDir = await ensureVideoDir();
  const output = join(outDir, `generated-${randomUUID()}.mp4`);

  const { jobId } = startJob(db, { module: 'video', type: 'generate' }, async () => {
    const result = await runChain(generateVideoChain, { prompt, imageUrl });
    await writeFile(output, result.data);
    return { output_path: output, provider: result.provider, cost_estimate: result.costEstimate };
  });

  return NextResponse.json({ jobId }, { status: 202 });
}
