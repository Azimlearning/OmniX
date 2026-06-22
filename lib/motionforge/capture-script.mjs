// Runs under plain `node` (NOT bun) — Playwright's chromium.launch() hangs indefinitely when
// spawned from a Bun-hosted process (the pipe-based CDP transport it uses for launch doesn't work
// under Bun's child_process implementation; see lib/motionforge/renderer.ts). This script is the
// escape hatch: lib/motionforge/renderer.ts spawns `node` (a real Node binary, not Bun) to run this
// file, sidestepping the incompatibility while still running the rest of the OmniX server on Bun.
//
// Config arrives as JSON on argv[2]. Progress is reported as "PROGRESS <pct>\n" lines on stdout so
// the parent process can parse them without needing IPC.
import { chromium } from 'playwright';
import { mkdir } from 'fs/promises';
import { join } from 'path';

const config = JSON.parse(process.argv[2]);
const { framesDir, text, fps, width, height, durationInFrames, baseUrl } = config;

await mkdir(framesDir, { recursive: true });

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width, height } });
  const url = new URL('/video/motionforge-render', baseUrl);
  url.searchParams.set('text', text);
  url.searchParams.set('fps', String(fps));
  url.searchParams.set('width', String(width));
  url.searchParams.set('height', String(height));
  url.searchParams.set('durationInFrames', String(durationInFrames));
  url.searchParams.set('frame', '0');

  await page.goto(url.toString());
  await page.waitForFunction('window.__omnixRenderReady === true');
  const stage = page.locator('#motionforge-stage');

  for (let frame = 0; frame < durationInFrames; frame++) {
    await page.evaluate((f) => {
      window.__omnixSetFrame(f);
    }, frame);
    await page.waitForFunction('window.__omnixRenderReady === true');
    await stage.screenshot({ path: join(framesDir, `frame-${String(frame).padStart(6, '0')}.png`) });
    process.stdout.write(`PROGRESS ${((frame + 1) / durationInFrames) * 100}\n`);
  }
} finally {
  await browser.close();
}
