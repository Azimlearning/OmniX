// Headless server-side renderer for MotionForge compositions (P3-UI Stage C). The actual browser
// driving happens in ./capture-script.mjs, run as a child `node` process — Playwright's
// chromium.launch() hangs indefinitely (confirmed via direct testing: 180s timeout) when called from
// code running inside Bun (the pipe-based CDP transport it uses for launch isn't compatible with
// Bun's child_process implementation). Since this Next.js dev server runs under bun (CLAUDE.md /
// ADR-008..010), this module shells out to a real `node` binary for just the Playwright step, and
// keeps everything else (the route, FFmpeg encoding) on Bun as normal.
//
// capture-script.mjs lives next to this file. Turbopack statically traces child_process.spawn()'s
// script-path argument for serverless file-bundling purposes and hard-errors ("Module not found")
// whenever it can't fully resolve that path at build time — tried a process.cwd()-based path, a
// parent-traversing relative path, a same-directory join, and a `turbopackIgnore` magic comment,
// all hit the same error. Obtaining `spawn` via eval('require') (instead of a static `import`)
// removes it from Turbopack's static binding analysis entirely, since it no longer resolves to a
// traceable import — the standard escape hatch for this class of bundler/dynamic-require conflict.
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { rm } from 'fs/promises';
import { env } from '@/config/env';
import type { spawn as SpawnType } from 'child_process';

// eslint-disable-next-line no-eval
const spawn: typeof SpawnType = eval('require')('child_process').spawn;

const moduleDir = dirname(fileURLToPath(import.meta.url));

export interface MotionForgeRenderOptions {
  text: string;
  fps: number;
  width: number;
  height: number;
  durationInFrames: number;
}

// Caller owns framesDir lifecycle (create before, clean up after) since the route also needs the
// directory to exist for ffmpeg's framesToVideo to read from afterwards.
export async function renderMotionForgeFrames(
  framesDir: string,
  opts: MotionForgeRenderOptions,
  onProgress?: (pct: number) => void
): Promise<void> {
  const config = JSON.stringify({ framesDir, baseUrl: env.baseUrl(), ...opts });
  const scriptPath = join(moduleDir, 'capture-script.mjs');

  await new Promise<void>((resolve, reject) => {
    const child = spawn('node', [scriptPath, config], { stdio: ['ignore', 'pipe', 'pipe'] });
    let stderr = '';

    child.stdout.on('data', (chunk: Buffer) => {
      for (const line of chunk.toString().split('\n')) {
        const match = line.match(/^PROGRESS ([\d.]+)/);
        if (match) onProgress?.(Number(match[1]));
      }
    });
    child.stderr.on('data', (chunk: Buffer) => {
      stderr += chunk.toString();
    });
    child.on('error', reject);
    child.on('exit', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`capture-script.mjs exited with code ${code}: ${stderr.slice(-2000)}`));
    });
  });
}

export async function cleanupFrames(framesDir: string): Promise<void> {
  await rm(framesDir, { recursive: true, force: true }).catch(() => {});
}
