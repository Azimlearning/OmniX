# Plan — P3-UI Stage C: MotionForge server-side render pipeline

> Supersedes the Stage C paragraph in `refdocs/plans/2026-06-21-p3-ui-opencut-motionforge.md` §3,
> whose assumption ("likely run its generator as a mini-service engine that emits a file into the
> workspace") was wrong — `vendor/motionforge/mini-services/` is empty (`.gitkeep` only). Real
> investigation findings below replace that guess.

## What MotionForge actually is (grounded in `vendor/motionforge`)

- `packages/motionforge` is a Remotion-style **React component library** for programmatic video:
  `Composition`/`Sequence` components, `useCurrentFrame()`/`useVideoConfig()` hooks, nine cinematic
  effects (`KineticTypography`, `LiquidText`, `TextStack3D`, `DepthGallery3D`, `ShaderImageReveal`,
  `FlipImageReveal`, `DitheringEffect`, `CardExpansionMask`, `StickyGridScroll`). Zero Prisma/auth
  coupling in the library itself (those only exist in the demo host app, unused by rendering).
- **`FrameProvider`** (`core/context.tsx`) takes an `initialFrame` and only auto-advances if
  `playing` is explicitly set `true` (defaults `false`) — so mounting any composition frozen at an
  exact frame is already supported, no fork needed. This is the freeze-frame primitive Stage C
  builds on.
- There **is** a working in-browser exporter (`renderer/export.ts`'s `VideoExportManager.exportVideo`)
  that drives frames manually and captures them to canvas, but it's **only reliable for
  canvas/WebGL-based compositions** (`captureFrame` draws `<canvas>` elements directly). For
  DOM/CSS-based compositions — including the flagship `KineticTypography` — it falls back to an
  SVG-`foreignObject` DOM-to-image hack that the file's own code treats as best-effort (catches
  failures and fills a blank background), a known-fragile technique across browser engines for
  modern CSS (custom fonts, filters, some transforms).
- **Decision: build a real headless-browser renderer instead of reusing the in-browser exporter.**
  A full Playwright-driven Chromium screenshot captures the *actual rendered DOM* through a real
  browser engine, reliable for both canvas/WebGL and DOM/CSS compositions — the same fundamental
  technique Remotion (and MotionForge's own `ROADMAP_REPORT.md`) describe as the correct approach,
  vs. the in-browser exporter's narrower, best-effort coverage.

## Architecture

1. **Render-target route** `app/video/motionforge-render/page.tsx` — minimal, no chrome, `ssr:false`
   (touches `window`/canvas like every other WASM/canvas route in this app). Mounts a single
   `FrameProvider` (frozen, `playing=false`) wrapping the MVP composition (`KineticTypography`),
   sized exactly to the requested `width`×`height` via query params (`frame`, `text`, `fps`,
   `width`, `height`). Exposes `window.__omnixRenderReady = true` once mounted so the renderer knows
   when to screenshot (avoids fixed sleeps racing font/layout settling).
2. **`lib/motionforge/renderer.ts`** — launches Playwright Chromium once per job (not per frame: one
   page load, then `page.evaluate()` to bump the frame via a `window`-exposed setter — far faster
   than a full navigation per frame and avoids re-loading fonts/images each time). For each frame:
   set frame → wait for `__omnixRenderReady` → `page.screenshot()` → write PNG to a temp frame dir.
3. **`lib/ffmpeg/client.ts`** gains `framesToVideo()` — image-sequence (`-framerate fps -i
   frame-%06d.png`) to H.264 MP4, the missing primitive (every existing method assembles from
   existing video, none from a PNG sequence).
4. **Job wiring** — this is genuinely slow (frame-by-frame screenshot + encode), so unlike the
   OpenCut export bridge (Stage B, already-rendered buffer, synchronous persist) this goes through
   `lib/video/runner.ts`'s async `startJob`: `module: 'video', type: 'motionforge-render'`,
   `provider: 'motionforge-playwright'`. New route `app/api/video/motionforge-render/route.ts`
   returns `{ jobId }` immediately; reuses the existing generic `/api/video/jobs/[id]` poll endpoint
   — no new polling infra needed.
5. **UI** — a `MotionForgeSection` on `app/video/page.tsx`, same `FileOpSection`-adjacent shape as
   the existing `GenerateSection` (text input, Render button, progress poll, "Saved to" on done).

## MVP scope (deliberately narrow)

Port **one** composition end-to-end (`KineticTypography`, DOM/CSS-based — proves the harder case,
since canvas/WebGL ones are the easier case for a real-browser screenshot). The other 8 effects are
explicitly **not** ported this stage — once the pipeline is proven, adding more compositions is a
data-driven registry entry, not new plumbing.

## New dependency

`playwright` + its Chromium binary (~300-400MB). **Disk check before installing:** C: is at 97% full
(8.3GB free) — tight but sufficient for this one binary. Flagged to the user; not blocked.

## Risks / watchpoints

| Risk | Mitigation |
|---|---|
| Disk pressure (97% full) | Checked before install; Chromium binary is the only new heavy asset this stage adds. |
| CPU-only software WebGL/Chromium rendering is slow | MVP composition is DOM/CSS, not WebGL — sidesteps the worst case; defer WebGL compositions until perf is measured. |
| Playwright launch overhead per job | One browser launch per job (not per frame); acceptable for a single-user, non-concurrent tool. |
| Two more rendering engines now exist (OpenCut WASM, server FFmpeg, now Playwright+FFmpeg) | Intentional, same "document the split, don't unify" stance as ADR in Stage A/B — each serves a genuinely different job shape. |

## Out of scope this stage
- The other 8 cinematic effects (data-driven registry addition once MVP proves the pipeline).
- WebGL/Three.js compositions (defer until CPU-only render-time is measured on the DOM/CSS MVP).
- Any UI for composing/arranging multiple compositions (MotionForge's own "Composition" sequencing) —
  MVP is single-effect, single-shot.
