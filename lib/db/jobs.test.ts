import { describe, test, expect } from 'bun:test';
import { readFileSync } from 'fs';
import { join } from 'path';
import { Database } from 'bun:sqlite';
import { createJob, getJob, updateJobStatus } from './jobs';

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
    const updated = updateJobStatus(db, job.id, 'done', { output_path: '/tmp/out.pdf', provider: 'stirling-pdf' });
    expect(updated.status).toBe('done');
    expect(updated.output_path).toBe('/tmp/out.pdf');
    expect(updated.provider).toBe('stirling-pdf');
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
