import { describe, expect, test } from 'bun:test';
import { signWorkerPayload, verifyWorkerPayload } from './protocol';
import type { WorkerJobPayload } from './types';

const payload: WorkerJobPayload = { version: 1, jobId: 'job-1', module: 'video', kind: 'trim', inputAssetKeys: ['video/input.mp4'], options: { start: 1, duration: 2 } };

describe('worker job protocol', () => {
  test('accepts an intact signed payload and rejects tampering', () => {
    const signature = signWorkerPayload(payload, 'test-secret');
    expect(verifyWorkerPayload(payload, signature, 'test-secret')).toBe(true);
    expect(verifyWorkerPayload({ ...payload, kind: 'transcode' }, signature, 'test-secret')).toBe(false);
  });
});
