// In-process async job runner for long FFmpeg/cloud work (PRD §6, CLAUDE.md #7). The route calls
// startJob and returns a jobId IMMEDIATELY; the work runs in the background of the dev-server process
// and flips the SQLite row to done/failed when finished. Live progress is ephemeral, so it lives in a
// module-level Map rather than the DB (no schema migration). Single-user local tool — no external queue.
// See ADR in DECISIONS.md (2026-06-21).
import type { SqliteDatabase } from '../db/types';
import { createJob, updateJobStatus, type Module } from '../db/jobs';

const progressByJob = new Map<string, number>();

export interface JobWorkResult {
  output_path: string;
  provider?: string;
  cost_estimate?: number;
}

export type JobWork = (onProgress: (pct: number) => void) => Promise<JobWorkResult>;

// Starts the job and returns its id synchronously. The promise inside is intentionally not awaited
// here — that is the whole point (fire-and-poll). Errors are captured onto the job row, never thrown
// to the caller, so an unhandled rejection can't crash the server.
export function startJob(
  db: SqliteDatabase,
  meta: { module: Module; type: string; input_path?: string },
  work: JobWork
): { jobId: string } {
  const job = createJob(db, meta);
  updateJobStatus(db, job.id, 'running');
  progressByJob.set(job.id, 0);

  void (async () => {
    try {
      const result = await work((pct) => progressByJob.set(job.id, pct));
      updateJobStatus(db, job.id, 'done', {
        output_path: result.output_path,
        provider: result.provider,
        cost_estimate: result.cost_estimate,
      });
    } catch (err) {
      updateJobStatus(db, job.id, 'failed', {
        error: err instanceof Error ? err.message : String(err),
      });
    } finally {
      progressByJob.delete(job.id);
    }
  })();

  return { jobId: job.id };
}

export function getJobProgress(jobId: string): number | undefined {
  return progressByJob.get(jobId);
}
