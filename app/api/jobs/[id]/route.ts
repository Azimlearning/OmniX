import { NextRequest, NextResponse } from 'next/server';
import { jobRepository } from '@/lib/repository';
import { getJobProgress } from '@/lib/video/runner';

// Generic poll endpoint for every async job. The legacy /api/video/jobs/[id] remains compatible;
// face Stage C uses this module-neutral route because its job lives in the same shared ledger.
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const job = await jobRepository().get((await params).id);
  if (!job) return NextResponse.json({ error: 'Job not found' }, { status: 404 });
  return NextResponse.json({ job, progress: getJobProgress(job.id) ?? null });
}
