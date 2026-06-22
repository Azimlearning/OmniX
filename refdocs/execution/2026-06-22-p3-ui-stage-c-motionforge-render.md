# Execution — P3-UI Stage C: MotionForge server-side render (MVP)

> Plan: `refdocs/plans/2026-06-22-p3-ui-stage-c-motionforge-render.md`. Goal: render one MotionForge
> composition (`KineticTypography`) headlessly via Playwright, encode to MP4 via FFmpeg, land it in
> `~/OmniX/workspace/video/` as a polled async job — same shape as every other video route.

**Written:** 2026-06-22, before Stage C code.

## Task C1 — Port the composition primitives
Copy the minimum slice of `vendor/motionforge/packages/motionforge/src` needed to mount
`KineticTypography` under `FrameProvider`: `core/context.tsx`, `core/types.ts`,
`utils/animation.ts` (interpolate/spring/Easing), `components/animations/KineticTypography.tsx`.
Land under `components/video/motionforge/` (mirrors `components/video/opencut/`'s placement).
**Verify:** files copied, no edits yet.

## Task C2 — Render-target route
New `app/video/motionforge-render/page.tsx`, `'use client'`, dynamically rendered with no
chrome/layout — just `FrameProvider` (frozen at a `frame` query param, `playing={false}`) wrapping
`KineticTypography` with `text`/`fps`/`width`/`height` from query params, sized to fill the
viewport exactly at `width`×`height`. Sets `window.__omnixRenderReady = true` in a `useEffect` once
mounted (and re-sets to `false` synchronously before each new frame value is applied, so the
renderer's wait-loop can't read a stale ready flag from the previous frame).
**Verify:** `bunx tsc --noEmit` clean; manually hit
`http://localhost:3000/video/motionforge-render?text=Hello&frame=10&fps=30&width=1280&height=720`
and confirm it renders text with no console errors.

## Task C3 — FFmpeg image-sequence method
Add `framesToVideo(framesDir, output, opts: { fps })` to `lib/ffmpeg/client.ts`:
`inputs: [{ path: join(framesDir, 'frame-%06d.png'), inputOptions: ['-framerate', String(fps)] }]`,
`outputOptions: ['-c:v', 'libx264', '-pix_fmt', 'yuv420p']`. Add a unit test using the existing
fake-`run` DI pattern (`lib/ffmpeg/client.test.ts`) asserting the constructed `FfmpegJob` shape.
**Verify:** `bun test` green.

## Task C4 — Playwright renderer
`bun add -d playwright` (devDependency is wrong — this runs at request time in the dev server
process, so it must be a real dependency) + `bunx playwright install chromium` (disk check first:
confirm C: has >1GB free before running). New `lib/motionforge/renderer.ts`: launches Chromium once,
navigates once to the render-target route (frame=0), then per frame calls
`page.evaluate((f) => { window.__omnixSetFrame(f) }, frame)` (route also exposes a `__omnixSetFrame`
setter wired to the `FrameProvider`'s `setFrame`), polls for `window.__omnixRenderReady` via
`page.waitForFunction`, screenshots to `frame-<NNNNNN>.png` in a per-job temp dir under
`videoTmpDir()`, then calls the new `framesToVideo()` and cleans up the temp frame dir.
**Verify:** a standalone script run (`bun run` a throwaway test invocation) produces a playable MP4
from a few frames before wiring the route — cheaper to debug Playwright/ffmpeg interaction in
isolation than through the full async-job route.

## Task C5 — Route + job wiring
New `app/api/video/motionforge-render/route.ts`: `POST { text, durationInFrames, fps, width,
height }` → `startJob(db, { module: 'video', type: 'motionforge-render' }, work)` where `work` calls
the Task C4 renderer and returns `{ output_path, provider: 'motionforge-playwright' }`. Returns
`{ jobId }` (202) — reuses the existing `/api/video/jobs/[id]` poll endpoint untouched.
**Verify:** curl smoke test — POST a short job (e.g. `durationInFrames: 30`, ~1s at 30fps), poll
until `done`, confirm `ffprobe` reports a valid MP4 with the expected frame count/duration.

## Task C6 — UI trigger
Add a `MotionForgeSection` to `app/video/page.tsx`, structurally adjacent to the existing
`GenerateSection` (text input → Render button → poll → "Saved to" line on done).
**Verify:** `bunx tsc --noEmit` + `bun run build` clean.

## Task C7 — Docs
`STATUS.md` row + paragraph, `CHANGELOG.md` entry, flag the same browser-automation verification
gap as Stages A/B if no tool becomes available (the curl-level smoke test in C5 substitutes for a
manual click-through, but doesn't replace it).

---
MVP is intentionally one composition. Adding the other 8 MotionForge effects later is a registry
entry in the render-target route + UI dropdown, not new plumbing — explicitly deferred per the plan.
