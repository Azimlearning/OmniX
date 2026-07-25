import { expect, test } from 'bun:test';
import { signWorkerCallback, verifyWorkerCallback, type WorkerJobCallback } from './callback';

test('worker callback protocol accepts an intact callback and rejects changes', () => {
  const callback: WorkerJobCallback = { version: 1, jobId: 'job-1', status: 'done', progress: 100, outputAssetKey: 'video/output.mp4' };
  const signature = signWorkerCallback(callback, 'test-secret');
  expect(verifyWorkerCallback(callback, signature, 'test-secret')).toBe(true);
  expect(verifyWorkerCallback({ ...callback, status: 'failed' }, signature, 'test-secret')).toBe(false);
});
