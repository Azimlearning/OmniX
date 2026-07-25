import { expect, test } from 'bun:test';
import { createOwnerSession, verifyOwnerSession } from './owner';

test('owner session accepts its own signature and rejects a tampered value', async () => {
  const session = await createOwnerSession('test-owner-password');
  expect(await verifyOwnerSession(session.value, 'test-owner-password')).toBe(true);
  expect(await verifyOwnerSession(`${session.value}x`, 'test-owner-password')).toBe(false);
});
