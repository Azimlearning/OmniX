import { recordApiCall } from '@/lib/db/api-calls';
import { createJob, getJob, getJobSummary, listJobs, updateJobStatus } from '@/lib/db/jobs';
import type { SqliteDatabase } from '@/lib/db/types';
import type { JobRepository } from './types';

export function createLocalJobRepository(db: SqliteDatabase): JobRepository {
  return {
    async create(input) {
      return createJob(db, { module: input.module, type: input.type, input_path: input.inputAssetKey });
    },
    async get(id) {
      return getJob(db, id);
    },
    async updateStatus(id, status, fields = {}) {
      return updateJobStatus(db, id, status, {
        output_path: fields.outputAssetKey,
        provider: fields.provider,
        cost_estimate: fields.costEstimate,
        error: fields.error,
      });
    },
    async list(limit) {
      return listJobs(db, limit);
    },
    async summary() {
      return getJobSummary(db);
    },
    async recordApiCall(call) {
      recordApiCall(db, call);
    },
  };
}
