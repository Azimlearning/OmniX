import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db/client';
import { jobRepository } from '@/lib/repository';
import { readJob } from '@/lib/video/job-status';

// Generic poll endpoint for every async job. The legacy /api/video/jobs/[id] remains compatible;
// face Stage C uses this module-neutral route because its job lives in the same shared ledger.
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const found = await readJob((await params).id, jobRepository(), db);
  if (!found) return NextResponse.json({ error: 'Job not found' }, { status: 404 });
  return NextResponse.json(found);
}
