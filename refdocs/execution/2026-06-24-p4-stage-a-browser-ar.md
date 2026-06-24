# Execution — P4 Stage A: Browser AR (webcam → MediaPipe FaceLandmarker → overlay)

> Plan: `refdocs/plans/2026-06-24-p4-face-ar.md`. The fully-buildable-now slice (no external account).
> Goal: a real client-side AR experience at `/face` — live webcam, face landmarks, ≥1 filter/overlay,
> zero uploads. Each task has a verify step; the whole thing is browser-verifiable via Playwright MCP.

## Tasks

### A1 — Install MediaPipe tasks-vision; decide WASM/model hosting
- `bun add @mediapipe/tasks-vision`. Decide model + WASM delivery: start with the official CDN URLs
  for the `FaceLandmarker` task + `face_landmarker.task` model; if the CDN is flaky, self-host the
  WASM bundle + model under `public/mediapipe/` (mirrors the OpenCut font-atlas self-host fix).
- **Verify:** `bunx tsc --noEmit` clean with the new dep; the package resolves.

### A2 — Client-only AR component (`components/face/ARStage.tsx`)
- A `'use client'` component, dynamically imported into `/face` with `ssr:false` (webcam/WebGL touch
  `navigator`/`window` at import — same guard as P2's Konva canvas). Responsibilities:
  - `getUserMedia({ video: true })` → a hidden `<video>`; a visible `<canvas>` overlay sized to it.
  - Create a `FaceLandmarker` (VIDEO mode); per-frame `requestAnimationFrame` loop:
    `detectForVideo(video, ts)` → draw the landmark mesh / chosen overlay on the canvas.
  - Clean teardown: stop tracks + cancel the RAF on unmount.
- Handle the no-camera / permission-denied path with a clear message (don't crash).
- **Verify:** `tsc` clean; mounts without SSR errors.

### A3 — One filter/overlay on top of landmarks
- Beyond the raw mesh, add at least one actual *filter*: e.g. a face-mesh tesselation overlay, or a
  positioned sticker/emoji anchored to landmark indices (eyes/nose), toggleable in the UI.
- A small control row: start/stop camera, toggle mesh, pick filter.
- **Verify:** toggling changes the rendered overlay; no console errors.

### A4 — Wire `/face` page + privacy note
- Replace the placeholder `app/face/page.tsx` with the AR stage (dynamic import, `ssr:false`) + a
  visible "Your camera feed stays on your machine — nothing is uploaded" note (it's literally true).
- Link/relate to the rest of the app consistently with the other module pages.
- **Verify:** `/face` → 200, AR stage renders.

### A5 — Browser verification (Playwright MCP) + offline gate
- `bunx tsc --noEmit` + `bun run build` clean. Drive `/face` through Playwright MCP: grant a camera
  (fake device stream is fine), confirm the `<canvas>` overlay renders over the video and the
  filter toggles work, with **zero console errors** (the same bar that caught the P3-UI TooltipProvider
  crash). Capture a screenshot as evidence.
- **Verify:** all green; document any gaps (e.g., if a real webcam isn't available in the headless
  browser, note the fake-stream caveat — analogous to the fal/RunPod live-gate notes).

### A6 — Docs
- `STATUS.md`: flip P4 to current phase, add a Face module function table with Stage A done.
- `CHANGELOG.md`: entry for Stage A. ADR only if a real decision emerged (e.g., self-hosting the
  MediaPipe WASM, or the Jeeliz-vs-MediaPipe split being settled in code — otherwise the plan covers it).

## Definition of done (Stage A)
- `/face` shows a live webcam AR overlay (MediaPipe FaceLandmarker) with ≥1 toggleable filter,
  client-only, zero uploads. `tsc` + `build` clean; browser-verified with zero console errors.
- Teardown is clean (camera light off on unmount/navigate-away).

## Out of scope (Stage A) — do NOT build here
Face swap / `swapFace` provider + route + safety boundary (Stage B); Jeeliz GL filters (fast-follow
after the MediaPipe loop is green); video/real-time swap (Stage C).
