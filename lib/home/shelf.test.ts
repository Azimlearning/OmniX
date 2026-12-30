import { expect, test } from 'bun:test';
import { readFileSync, readdirSync } from 'fs';
import { join } from 'path';
import type { Job } from '@/lib/db/jobs';
import { buildShelf, isoTime, toolForJob } from './shelf';

const job = (over: Partial<Job>): Job => ({
  id: 'a', module: 'pdf', type: 'merge', status: 'done', input_path: null, output_path: 'pdf/merge/a/merged.pdf', provider: null,
  cost_estimate: null, error: null, created_at: '2026-12-30 23:30:00', updated_at: '', ...over,
});

test('a new visitor has nothing ticked', () => {
  expect(buildShelf([])).toEqual({ madePdf: false, usedTwoCounters: false, usedVideo: false, first: null, latest: null, usual: [], files: [] });
  expect(buildShelf([job({ status: 'failed' }), job({ type: 'form-fields' })]).madePdf).toBe(false);
});

test('the shelf puts the most used tools first and offers the latest files', () => {
  const shelf = buildShelf([job({ id: 'c', module: 'image', type: 'save-canvas', output_path: 'C:\\work\\art.png' }), job({ type: 'compress' }), job({ type: 'compress' }), job({})]);
  expect(shelf.usedTwoCounters).toBe(true);
  expect(shelf.usual[0]).toMatchObject({ title: 'Compress PDF', href: '/pdf/compress', count: 2 });
  expect(shelf.files[0]).toMatchObject({ jobId: 'c', name: 'art.png', tool: 'Layer Canvas' });
});

test('times are read as UTC', () => {
  expect(isoTime('2026-12-30 23:30:00')).toBe('2026-12-30T23:30:00.000Z');
  expect(isoTime('2026-12-30T23:30:00+08:00')).toBe('2026-12-30T15:30:00.000Z');
});

test('every PDF job type leads back to a tool', () => {
  const routes = join(import.meta.dir, '../../app/api/pdf');
  let checked = 0;
  for (const folder of readdirSync(routes)) {
    const source = readFileSync(join(routes, folder, 'route.ts'), 'utf8');
    // The signing route also has a certificate type, which is not a job.
    const names = [...source.matchAll(/type: '([a-z-]+)', (?:convert|outputName|accepts)|type: '([a-z-]+)',\r?\n|runPdfJob\('([a-z-]+)'/g)];
    const name = names[0]?.slice(1).find(Boolean);
    if (!name || name === 'form-fields' || name === 'read-metadata') continue;
    checked++;
    expect(toolForJob({ module: 'pdf', type: name })?.id ?? `missing: ${name}`).not.toStartWith('missing');
  }
  expect(checked).toBeGreaterThan(54);
});
