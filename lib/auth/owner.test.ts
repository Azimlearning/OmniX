import { expect, setSystemTime, test } from 'bun:test';
import { createOwnerSession, isOwnerPassword, safeNextPath, verifyOwnerSession } from './owner';
import { createThrottle } from './throttle';

test('a session opens only with its own password, untouched, and for 30 days', async () => {
  const { value } = await createOwnerSession('right');
  expect(await verifyOwnerSession(value, 'right')).toBe(true);
  expect(await verifyOwnerSession(value, 'changed since')).toBe(false);
  const [expires, signature] = value.split('.');
  for (const forged of [undefined, '', 'x', `${value}x`, `${Number(expires) + 1}.${signature}`, `${expires}.`]) {
    expect(await verifyOwnerSession(forged, 'right')).toBe(false);
  }
  setSystemTime(Date.now() + 31 * 24 * 60 * 60 * 1000);
  expect(await verifyOwnerSession(value, 'right')).toBe(false);
  setSystemTime();
});

test('only the exact password is accepted', async () => {
  expect(await isOwnerPassword('right', 'right')).toBe(true);
  for (const guess of ['Right', 'right ', '', undefined, null, 0, ['right']]) expect(await isOwnerPassword(guess, 'right')).toBe(false);
});

test('signing in never sends you to another site', () => {
  expect(safeNextPath('/pdf/merge?x=1')).toBe('/pdf/merge?x=1');
  for (const next of [null, '', 'https://evil.example', '//evil.example', '/\\evil.example', '/login']) expect(safeNextPath(next)).toBe('/');
});

test('guessing stops after a few wrong passwords, for that caller only', () => {
  let now = 0;
  const throttle = createThrottle({ max: 8, now: () => now });
  for (let tries = 0; tries < 8; tries++) {
    expect(throttle.wait('a')).toBe(0);
    throttle.fail('a');
  }
  expect(throttle.wait('a')).toBe(15 * 60);
  expect(throttle.wait('b')).toBe(0);
  now += 15 * 60 * 1000 + 1;
  expect(throttle.wait('a')).toBe(0);
});
