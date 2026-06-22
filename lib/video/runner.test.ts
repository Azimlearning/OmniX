import { describe, test, expect } from 'bun:test';
import { readFileSync } from 'fs';
import { join } from 'path';
import { Database } from 'bun:sqlite';
import { startJob, getJobProgress } from './runner';
import { getJob } from '../db/jobs';

function freshDb(): Database {
  const db = new Database(':memory:');
  db.exec(readFileSync(join(import.meta.dir, '..', 'db', 'schema.sql'), 'utf-8'));
  return db;
}

// A promise we can resolve/reject from the test, to control when the background work finishes.
function deferred<T>() {
  let resolve!: (v: T) => void;
  let reject!: (e: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe('startJob', () => {
  test('returns a jobId immediately with the row already in running', () => {
    const db = freshDb();
    const d = deferred<{ output_path: string }>();
    const { jobId } = startJob(db, { module: 'video', type: 'trim' }, () => d.promise);

    // Synchronous, before the work resolves: row exists and is running.
    expect(getJob(db, jobId)?.status).toBe('running');
    d.resolve({ output_path: '/out.mp4' }); // let it settle so we don't leak a pending promise
  });

  test('flips the row to done and records output/provider/cost when work resolves', async () => {
    const db = freshDb();
    const { jobId } = startJob(db, { module: 'video', type: 'transcode' }, async () => ({
      output_path: '/out.mp4',
      provider: 'ffmpeg',
      cost_estimate: 0,
    }));

    await new Promise((r) => setTimeout(r, 10));
    const job = getJob(db, jobId);
    expect(job?.status).toBe('done');
    expect(job?.output_path).toBe('/out.mp4');
    expect(job?.provider).toBe('ffmpeg');
    expect(getJobProgress(jobId)).toBeUndefined(); // cleared on finish
  });

  test('flips the row to failed and records the error when work rejects', async () => {
    const db = freshDb();
    const { jobId } = startJob(db, { module: 'video', type: 'transcode' }, async () => {
      throw new Error('ffmpeg blew up');
    });

    await new Promise((r) => setTimeout(r, 10));
    const job = getJob(db, jobId);
    expect(job?.status).toBe('failed');
    expect(job?.error).toBe('ffmpeg blew up');
    expect(getJobProgress(jobId)).toBeUndefined();
  });

  test('tracks progress while the work is running', async () => {
    const db = freshDb();
    const d = deferred<{ output_path: string }>();
    const { jobId } = startJob(db, { module: 'video', type: 'transcode' }, async (onProgress) => {
      onProgress(57);
      return d.promise;
    });

    await new Promise((r) => setTimeout(r, 10));
    expect(getJobProgress(jobId)).toBe(57);
    d.resolve({ output_path: '/out.mp4' });
  });
});
