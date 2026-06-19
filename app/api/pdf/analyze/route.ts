import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db/client';
import { createJob, updateJobStatus } from '@/lib/db/jobs';
import { runChain } from '@/lib/providers/router';
import { analyzeDocumentChain } from '@/config/providers';

export async function POST(req: NextRequest) {
  let body: { text?: string; instruction?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const { text, instruction } = body;
  if (!text || !instruction) {
    return NextResponse.json({ error: 'text and instruction are required' }, { status: 400 });
  }

  const job = createJob(db, { module: 'pdf', type: 'analyze' });
  try {
    updateJobStatus(db, job.id, 'running');
    const result = await runChain(analyzeDocumentChain, { text, instruction });
    const done = updateJobStatus(db, job.id, 'done', {
      provider: result.provider,
      cost_estimate: result.costEstimate,
    });
    return NextResponse.json({ job: done, result: result.data });
  } catch (err) {
    const failed = updateJobStatus(db, job.id, 'failed', {
      error: err instanceof Error ? err.message : String(err),
    });
    return NextResponse.json({ job: failed }, { status: 502 });
  }
}
