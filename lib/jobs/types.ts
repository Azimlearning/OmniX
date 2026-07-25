import type { Module } from '@/lib/db/jobs';

export interface WorkerJobPayload {
  version: 1;
  jobId: string;
  module: Module;
  kind: string;
  inputAssetKeys: string[];
  options: Record<string, unknown>;
}

export interface JobDispatcher {
  dispatch(payload: WorkerJobPayload): Promise<void>;
}
