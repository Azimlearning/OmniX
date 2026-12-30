import { NextResponse } from 'next/server';
import type { Module } from '@/lib/db/jobs';
import { jobRepository } from '@/lib/repository';
import { assetStore } from '@/lib/storage';
import { contentTypeFor } from '@/lib/storage/files';
import { ownedKey } from '@/lib/visitor';

export const hosted = (): boolean => process.env.VERCEL === '1';

interface Finished {
  name: string;
  data: Uint8Array;
  provider: string;
  costEstimate?: number;
}

/**
 * On Vercel, work stops once the answer is sent, so there the job finishes inside the request and the
 * answer carries the finished job. Elsewhere the same tools use startJob and polling.
 */
export async function runInRequest(meta: { module: Module; type: string }, work: (jobId: string) => Promise<Finished>): Promise<Response> {
  const jobs = jobRepository();
  const job = await jobs.create(meta);
  try {
    await jobs.updateStatus(job.id, 'running');
    const { name, data, provider, costEstimate } = await work(job.id);
    const stored = await assetStore().put({ key: await ownedKey(`${meta.module}/${meta.type}/${job.id}/${name}`), data, contentType: contentTypeFor(name) });
    return NextResponse.json({ job: await jobs.updateStatus(job.id, 'done', { outputAssetKey: stored.key, provider, costEstimate }) });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ job: await jobs.updateStatus(job.id, 'failed', { error: message }), error: message }, { status: 502 });
  }
}
