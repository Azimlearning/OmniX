import { afterEach, expect, test } from 'bun:test';
import Database from 'bun:sqlite';
import { readFileSync, readdirSync } from 'fs';
import { join } from 'path';
import { createLocalJobRepository } from './repository/local';
import { isVisitor, ownedKey, visitorAiOpen, visitorRefusal } from './visitor';

const ENV = ['OMNIX_PUBLIC', 'OMNIX_VISITOR_AI_DAILY_USD', 'VERCEL', 'DATABASE_URL'] as const;
const before = Object.fromEntries(ENV.map((name) => [name, process.env[name]]));
const env = (values: Partial<Record<(typeof ENV)[number], string>>) => ENV.forEach((name) => (values[name] === undefined ? delete process.env[name] : (process.env[name] = values[name])));
afterEach(() => env(before as never));

const ask = (method: string, path: string, caller = path) => visitorRefusal(method, new URL(path, 'https://omnix.example'), caller)?.status;

test('visitors get the free tools and nothing else', () => {
  env({ OMNIX_PUBLIC: '1' });
  expect(ask('POST', '/api/pdf/merge')).toBeUndefined();
  expect(ask('GET', '/pdf/merge')).toBeUndefined();
  expect(ask('DELETE', '/api/pdf/merge')).toBe(403);
  // Every other kind of API is closed, including ones added later.
  for (const folder of readdirSync(join(import.meta.dir, '../app/api')).filter((name) => name !== 'pdf')) {
    expect(ask('POST', `/api/${folder}`)).toBe(403);
    expect(ask('POST', `/api/${folder}/anything`)).toBe(403);
  }
});

test('a visitor can fetch only a visitor file whose key they were given', () => {
  expect(ask('GET', '/api/workspace/download?key=visitor/pdf/merge/1/a.pdf')).toBeUndefined();
  expect(ask('GET', '/api/workspace/download?key=pdf/merge/1/a.pdf')).toBe(403);
  expect(ask('GET', '/api/workspace/download?jobId=1')).toBe(403);
  expect(ask('GET', '/api/workspace/download?key=visitor/a&jobId=1')).toBe(403);
  expect(ask('GET', '/api/jobs/1')).toBe(403);
});

test('paid tools stay closed until the owner sets a budget that will be remembered', () => {
  const paid = ['/api/pdf/analyze', '/api/image/generate', '/api/face/swap', '/api/video/generate'];
  env({ OMNIX_PUBLIC: '1' });
  for (const path of paid) expect(ask('POST', path)).toBe(403);
  env({ OMNIX_PUBLIC: '1', OMNIX_VISITOR_AI_DAILY_USD: '1', VERCEL: '1' });
  expect(visitorAiOpen()).toBe(false);
  env({ OMNIX_PUBLIC: '1', OMNIX_VISITOR_AI_DAILY_USD: '1', VERCEL: '1', DATABASE_URL: 'postgres://example' });
  for (const path of paid) expect(ask('POST', path)).toBeUndefined();
  expect(ask('POST', '/api/face/swap-video')).toBe(403);
});

test('one visitor cannot run tools without end', () => {
  for (let run = 0; run < 60; run++) expect(ask('POST', '/api/pdf/merge', 'busy')).toBeUndefined();
  expect(ask('POST', '/api/pdf/merge', 'busy')).toBe(429);
  expect(ask('POST', '/api/pdf/merge', 'someone else')).toBeUndefined();
});

test('without word from the proxy, a caller on a public site is a visitor', async () => {
  env({ OMNIX_PUBLIC: '1' });
  expect(await isVisitor()).toBe(true);
  expect(await ownedKey('pdf/a.pdf')).toBe('visitor/pdf/a.pdf');
  env({});
  expect(await isVisitor()).toBe(false);
  expect(await ownedKey('pdf/a.pdf')).toBe('pdf/a.pdf');
});

test("the day's budget cannot be passed", async () => {
  const db = new Database(':memory:');
  db.exec(readFileSync(join(import.meta.dir, 'db/schema.sql'), 'utf-8'));
  const jobs = createLocalJobRepository(db as never);
  expect(await jobs.reserveVisitorSpend('2026-12-30', 0.2, 0.1)).toBe(false);
  expect(await jobs.reserveVisitorSpend('2026-12-30', 0.04, 0.1)).toBe(true);
  expect(await jobs.reserveVisitorSpend('2026-12-30', 0.04, 0.1)).toBe(true);
  expect(await jobs.reserveVisitorSpend('2026-12-30', 0.04, 0.1)).toBe(false);
  expect(await jobs.reserveVisitorSpend('2026-12-31', 0.04, 0.1)).toBe(true);
});
