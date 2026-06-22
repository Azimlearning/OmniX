import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db/client';
import { getJob } from '@/lib/db/jobs';
import { getJobProgress } from '@/lib/video/runner';

// Poll endpoint for async video jobs: the UI hits this every ~1s until status is done/failed.
// progress is the live FFmpeg percent while running, or null once the job has settled.
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const job = getJob(db, id);
  if (!job) {
    return NextResponse.json({ error: 'Job not found' }, { status: 404 });
  }
  return NextResponse.json({ job, progress: getJobProgress(id) ?? null });
}
