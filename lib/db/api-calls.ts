import { randomUUID } from 'crypto';
import type { SqliteDatabase } from './types';

export interface ApiCallInput {
  jobId: string | null;
  provider: string;
  /** What the call was for, e.g. 'image.generate'. */
  fn: string;
  costEstimate?: number;
  success: boolean;
}

/** One row per provider attempt, including failed ones, so the ledger shows what a fallback chain really did. */
export function recordApiCall(db: SqliteDatabase, call: ApiCallInput): void {
  db.prepare(
    `INSERT INTO api_calls (id, job_id, provider, function, cost_estimate, success) VALUES (?, ?, ?, ?, ?, ?)`
  ).run(randomUUID(), call.jobId, call.provider, call.fn, call.costEstimate ?? null, call.success ? 1 : 0);
}
