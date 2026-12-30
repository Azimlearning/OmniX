import { randomUUID } from 'crypto';
import type { SqliteDatabase } from './types';

export type Module = 'pdf' | 'video' | 'image' | 'face';
export type JobStatus = 'pending' | 'running' | 'done' | 'failed';

export interface Job {
  id: string;
  module: Module;
  type: string;
  status: JobStatus;
  input_path: string | null;
  output_path: string | null;
  provider: string | null;
  cost_estimate: number | null;
  error: string | null;
  created_at: string;
  updated_at: string;
}

export interface JobSummary {
  totalJobs: number;
  totalCost: number;
  savedOutputs: number;
  byModule: { module: Module; jobs: number; cost: number }[];
  byProvider: { provider: string; jobs: number; cost: number }[];
}

export function createJob(
  db: SqliteDatabase,
  params: { module: Module; type: string; input_path?: string }
): Job {
  const id = randomUUID();
  db.prepare(
    `INSERT INTO jobs (id, module, type, status, input_path) VALUES (?, ?, ?, 'pending', ?)`
  ).run(id, params.module, params.type, params.input_path ?? null);
  return getJob(db, id)!;
}

export function getJob(db: SqliteDatabase, id: string): Job | undefined {
  const row = db.prepare(`SELECT * FROM jobs WHERE id = ?`).get(id) as Job | null;
  return row ?? undefined;
}

// Read-side helpers for the P5 dashboard. Costs are estimates recorded at completion; keeping the
// aggregation here means every module gets the same accounting view without a second ledger.
export function listJobs(db: SqliteDatabase, limit = 100): Job[] {
  const safeLimit = Math.max(1, Math.min(Math.floor(limit), 500));
  return db
    .prepare(`SELECT * FROM jobs ORDER BY created_at DESC, rowid DESC LIMIT ?`)
    .all(safeLimit) as Job[];
}

export function getJobSummary(db: SqliteDatabase): JobSummary {
  const totals = db
    .prepare(`SELECT COUNT(*) AS totalJobs, COALESCE(SUM(cost_estimate), 0) AS totalCost, COUNT(output_path) AS savedOutputs FROM jobs`)
    .get() as { totalJobs: number; totalCost: number; savedOutputs: number };
  const byModule = db
    .prepare(
      `SELECT module, COUNT(*) AS jobs, COALESCE(SUM(cost_estimate), 0) AS cost
       FROM jobs GROUP BY module ORDER BY module`
    )
    .all() as JobSummary['byModule'];
  const byProvider = db
    .prepare(
      `SELECT COALESCE(provider, 'local / not recorded') AS provider, COUNT(*) AS jobs,
              COALESCE(SUM(cost_estimate), 0) AS cost
       FROM jobs GROUP BY provider ORDER BY cost DESC, provider ASC`
    )
    .all() as JobSummary['byProvider'];

  return { totalJobs: Number(totals.totalJobs), totalCost: Number(totals.totalCost), savedOutputs: Number(totals.savedOutputs), byModule, byProvider };
}

export function updateJobStatus(
  db: SqliteDatabase,
  id: string,
  status: JobStatus,
  fields: Partial<Pick<Job, 'output_path' | 'provider' | 'cost_estimate' | 'error'>> = {}
): Job {
  db.prepare(
    `UPDATE jobs SET
       status = ?,
       output_path = COALESCE(?, output_path),
       provider = COALESCE(?, provider),
       cost_estimate = COALESCE(?, cost_estimate),
       error = COALESCE(?, error),
       updated_at = datetime('now')
     WHERE id = ?`
  ).run(
    status,
    fields.output_path ?? null,
    fields.provider ?? null,
    fields.cost_estimate ?? null,
    fields.error ?? null,
    id
  );
  return getJob(db, id)!;
}
