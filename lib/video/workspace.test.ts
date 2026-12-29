import { test, expect, afterAll } from 'bun:test';
import { mkdtempSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import { basename, dirname, join } from 'path';
import { stageUpload, videoTmpDir } from './workspace';

const previous = process.env.OMNIX_WORKSPACE_DIR;
const root = mkdtempSync(join(tmpdir(), 'omnix-ws-'));
process.env.OMNIX_WORKSPACE_DIR = root;
afterAll(() => {
  if (previous === undefined) delete process.env.OMNIX_WORKSPACE_DIR;
  else process.env.OMNIX_WORKSPACE_DIR = previous;
  rmSync(root, { recursive: true, force: true });
});

test('hostile upload names stay inside the temp folder', async () => {
  for (const name of ['../../escape.mp4', 'a:b?c.MP4', 'x.mp4/../../y', 'noext']) {
    const path = await stageUpload(new File(['data'], name));
    expect(dirname(path)).toBe(videoTmpDir());
    expect(basename(path)).toMatch(/^[0-9a-f-]{36}(\.[a-z0-9]+)?$/);
  }
});
