import { createHmac, timingSafeEqual } from 'crypto';
import type { JobStatus } from '@/lib/db/jobs';

export interface WorkerJobCallback {
  version: 1;
  jobId: string;
  status: JobStatus;
  progress?: number;
  outputAssetKey?: string;
  provider?: string;
  costEstimate?: number;
  error?: string;
}

function canonicalCallback(callback: WorkerJobCallback): string {
  return JSON.stringify(callback);
}

export function signWorkerCallback(callback: WorkerJobCallback, secret: string): string {
  return createHmac('sha256', secret).update(canonicalCallback(callback)).digest('hex');
}

export function verifyWorkerCallback(callback: WorkerJobCallback, signature: string, secret: string): boolean {
  const expected = Buffer.from(signWorkerCallback(callback, secret), 'hex');
  const received = Buffer.from(signature, 'hex');
  return expected.length === received.length && timingSafeEqual(expected, received);
}
