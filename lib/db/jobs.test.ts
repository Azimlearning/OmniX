import { describe, test, expect } from 'bun:test';
import { readFileSync } from 'fs';
import { join } from 'path';
import { Database } from 'bun:sqlite';
import { recordApiCall } from './api-calls';
import { createJob, getJob, getJobSummary, listJobs, updateJobStatus } from './jobs';

function freshDb(): Database {
  const db = new Database(':memory:');
  db.exec(readFileSync(join(import.meta.dir, 'schema.sql'), 'utf-8'));
  return db;
}

describe('createJob', () => {
  test('inserts a pending job and returns it', () => {
    const db = freshDb();
    const job = createJob(db, { module: 'pdf', type: 'merge', input_path: '/tmp/a.pdf' });
    expect(job.status).toBe('pending');
    expect(job.module).toBe('pdf');
    expect(job.input_path).toBe('/tmp/a.pdf');
  });
});

describe('getJob', () => {
  test('returns the job by id', () => {
    const db = freshDb();
    const job = createJob(db, { module: 'pdf', type: 'merge' });
    expect(getJob(db, job.id)?.id).toBe(job.id);
  });

  test('returns undefined for an unknown id', () => {
    const db = freshDb();
    expect(getJob(db, 'does-not-exist')).toBeUndefined();
  });
});

describe('updateJobStatus', () => {
  test('moves a job to done and sets output_path + provider', () => {
    const db = freshDb();
    const job = createJob(db, { module: 'pdf', type: 'merge' });
    const updated = updateJobStatus(db, job.id, 'done', { output_path: '/tmp/out.pdf', provider: 'boas-pdf' });
    expect(updated.status).toBe('done');
    expect(updated.output_path).toBe('/tmp/out.pdf');
    expect(updated.provider).toBe('boas-pdf');
  });

  test('moves a job to failed and sets error, leaving output_path untouched', () => {
    const db = freshDb();
    const job = createJob(db, { module: 'pdf', type: 'merge' });
    const failed = updateJobStatus(db, job.id, 'failed', { error: 'boom' });
    expect(failed.status).toBe('failed');
    expect(failed.error).toBe('boom');
    expect(failed.output_path).toBeNull();
  });
});

describe('dashboard reads', () => {
  test('lists newest jobs and aggregates estimates by module and provider', () => {
    const db = freshDb();
    const first = createJob(db, { module: 'image', type: 'generate' });
    updateJobStatus(db, first.id, 'done', { provider: 'gemini', cost_estimate: 0.02 });
    const second = createJob(db, { module: 'video', type: 'trim' });
    updateJobStatus(db, second.id, 'done', { provider: 'ffmpeg' });

    expect(listJobs(db)).toHaveLength(2);
    const summary = getJobSummary(db);
    expect(summary.totalJobs).toBe(2);
    expect(summary.totalCost).toBe(0.02);
    expect(summary.byModule).toEqual(expect.arrayContaining([expect.objectContaining({ module: 'image', cost: 0.02 })]));
    expect(summary.byProvider).toEqual(expect.arrayContaining([expect.objectContaining({ provider: 'gemini', jobs: 1 })]));
  });
});

describe('recordApiCall', () => {
  test('stores failed and successful attempts against the job', () => {
    const db = freshDb();
    const job = createJob(db, { module: 'image', type: 'generate' });
    recordApiCall(db, { jobId: job.id, provider: 'gemini', fn: 'image.generate', success: false });
    recordApiCall(db, { jobId: job.id, provider: 'openai', fn: 'image.generate', success: true, costEstimate: 0.011 });
    const rows = db.prepare('SELECT provider, success, cost_estimate FROM api_calls WHERE job_id = ? ORDER BY rowid').all(job.id);
    expect(rows).toEqual([
      { provider: 'gemini', success: 0, cost_estimate: null },
      { provider: 'openai', success: 1, cost_estimate: 0.011 },
    ]);
  });
});
