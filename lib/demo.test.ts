import { expect, test } from 'bun:test';
import { readdirSync } from 'fs';
import { join } from 'path';
import { demoRefusal } from './demo';

const ask = (method: string, path: string, caller = path) => demoRefusal(method, new URL(path, 'https://demo.example'), caller)?.status;

test('a demo opens only the free PDF tools', () => {
  expect(ask('POST', '/api/pdf/merge')).toBeUndefined();
  expect(ask('GET', '/pdf/merge')).toBeUndefined();
  expect(ask('POST', '/api/pdf/analyze')).toBe(403);
  expect(ask('POST', '/api/pdf/upload')).toBe(403);
  // Every other kind of API is closed, including ones added later.
  for (const folder of readdirSync(join(import.meta.dir, '../app/api')).filter((name) => name !== 'pdf')) {
    expect(ask('POST', `/api/${folder}`)).toBe(403);
    expect(ask('POST', `/api/${folder}/anything`)).toBe(403);
  }
});

test('a visitor can fetch only a file whose key they were given', () => {
  expect(ask('GET', '/api/workspace/download?key=pdf/merge/1/a.pdf')).toBeUndefined();
  expect(ask('GET', '/api/workspace/download?jobId=1')).toBe(403);
  expect(ask('GET', '/api/workspace/download?key=a&jobId=1')).toBe(403);
  expect(ask('GET', '/api/jobs/1')).toBe(403);
});

test('one visitor cannot run tools without end', () => {
  for (let run = 0; run < 40; run++) expect(ask('POST', '/api/pdf/merge', 'busy')).toBeUndefined();
  expect(ask('POST', '/api/pdf/merge', 'busy')).toBe(429);
  expect(ask('POST', '/api/pdf/merge', 'someone else')).toBeUndefined();
});
