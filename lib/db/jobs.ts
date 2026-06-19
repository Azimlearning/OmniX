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
