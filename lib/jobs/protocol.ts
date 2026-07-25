import { createHmac, timingSafeEqual } from 'crypto';
import type { WorkerJobPayload } from './types';

export function canonicalPayload(payload: WorkerJobPayload): string {
  return JSON.stringify(payload);
}

export function signWorkerPayload(payload: WorkerJobPayload, secret: string): string {
  return createHmac('sha256', secret).update(canonicalPayload(payload)).digest('hex');
}

export function verifyWorkerPayload(payload: WorkerJobPayload, signature: string, secret: string): boolean {
  const expected = Buffer.from(signWorkerPayload(payload, secret), 'hex');
  const received = Buffer.from(signature, 'hex');
  return expected.length === received.length && timingSafeEqual(expected, received);
}
