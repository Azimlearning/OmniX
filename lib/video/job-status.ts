// Read side of the job poll routes.
import type { SqliteDatabase } from '../db/types';
import { getJob, updateJobStatus } from '../db/jobs';
import type { JobRepository } from '../repository/types';
import { getJobProgress } from './runner';

export const INTERRUPTED_ERROR = 'Interrupted: OmniX was restarted. Run it again.';

// Job types that only ever run inside this process (startJob). Other `running` rows (synchronous
// routes, cloud workers) are never in the progress map and must be left alone.
const IN_PROCESS = new Set([
  'video:trim',
  'video:transcode',
  'video:extract-audio',
  'video:concat',
  'video:burn-subtitles',
  'video:generate',
  'video:transcribe',
  'video:motionforge-render',
  'face:swap-video',
]);

export async function readJob(id: string, jobs: Pick<JobRepository, 'get'>, localDb: SqliteDatabase) {
  // The in-process runner always writes local SQLite, even when the repository is Neon.
  let job = (await jobs.get(id)) ?? getJob(localDb, id);
  if (!job) return null;

  if (
    process.env.OMNIX_JOB_DISPATCHER !== 'cloud-tasks' &&
    job.status === 'running' &&
    IN_PROCESS.has(`${job.module}:${job.type}`) &&
    getJobProgress(id) === undefined
  ) {
    // Re-read synchronously: the job may have finished while the await above was pending.
    const local = getJob(localDb, id);
    if (local) {
      job = local.status === 'running' ? updateJobStatus(localDb, id, 'failed', { error: INTERRUPTED_ERROR }) : local;
    }
  }
  return { job, progress: getJobProgress(id) ?? null };
}
