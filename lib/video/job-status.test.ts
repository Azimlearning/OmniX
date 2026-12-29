import { test, expect } from 'bun:test';
import { readFileSync } from 'fs';
import { join } from 'path';
import { Database } from 'bun:sqlite';
import { createJob, updateJobStatus, type Module } from '../db/jobs';
import { INTERRUPTED_ERROR, readJob } from './job-status';
import { startJob } from './runner';

function setup() {
  const db = new Database(':memory:');
  db.exec(readFileSync(join(import.meta.dir, '..', 'db', 'schema.sql'), 'utf-8'));
  const jobs = { get: async (id: string) => (db.prepare('SELECT * FROM jobs WHERE id = ?').get(id) ?? undefined) as any };
  const orphan = (module: Module, type: string) => updateJobStatus(db, createJob(db, { module, type }).id, 'running').id;
  return { db, jobs, orphan };
}

test('a running job left over from before a restart is reported as failed', async () => {
  const { db, jobs, orphan } = setup();
  const found = await readJob(orphan('video', 'transcode'), jobs, db);
  expect(found?.job).toMatchObject({ status: 'failed', error: INTERRUPTED_ERROR });
});

test('live jobs, jobs from other routes and cloud jobs are left alone', async () => {
  const { db, jobs, orphan } = setup();
  const live = startJob(db, { module: 'video', type: 'transcode' }, () => new Promise(() => {}));
  expect((await readJob(live.jobId, jobs, db))?.job.status).toBe('running');
  expect((await readJob(orphan('face', 'swap'), jobs, db))?.job.status).toBe('running');

  const previous = process.env.OMNIX_JOB_DISPATCHER;
  process.env.OMNIX_JOB_DISPATCHER = 'cloud-tasks';
  try {
    expect((await readJob(orphan('video', 'trim'), jobs, db))?.job.status).toBe('running');
  } finally {
    if (previous === undefined) delete process.env.OMNIX_JOB_DISPATCHER;
    else process.env.OMNIX_JOB_DISPATCHER = previous;
  }
});

test('a job that finishes during the read is not overwritten with a failure', async () => {
  const { db, orphan } = setup();
  const id = orphan('video', 'transcode');
  const stale = db.prepare('SELECT * FROM jobs WHERE id = ?').get(id) as any;
  updateJobStatus(db, id, 'done', { output_path: '/out.mp4' });
  expect((await readJob(id, { get: async () => stale }, db))?.job.status).toBe('done');
});
