# Execution — P3-UI Stage B: bridge OpenCut export to OmniX's workspace + job ledger

> Plan: `refdocs/plans/2026-06-21-p3-ui-opencut-motionforge.md` §3 Stage B. Goal: an OpenCut export
> lands in `~/OmniX/workspace/video/` and is logged as a `video / opencut-export` job, same as every
> other OmniX output — instead of triggering a bare browser Save-As download.

**Written:** 2026-06-22, before Stage B code.

## Confirmed integration point

`components/video/opencut/components/editor/export-button.tsx`'s `ExportPopover.handleExport`
calls `editor.project.export({ options })` (→ `core/managers/project-manager.ts:212`, which drives
the WASM renderer and returns `ExportResult` with `buffer: ArrayBuffer` in memory — **render is
already 100% client-side and unchanged by Stage B**). On success it currently calls
`downloadBuffer()` (`export/index.ts`) to trigger a synthetic `<a download>` click. That call is the
exact point Stage B replaces.

## Task B1 — Server route: persist + log the export

New `app/api/video/opencut-export/route.ts`, modeled directly on the existing
`app/api/image/save-canvas/route.ts` precedent (client already rendered the bytes; server's only
job is persist + ledger entry — no FFmpeg call, no provider, so it does NOT go through
`lib/video/runner.ts`'s async `startJob` — that pattern exists for multi-minute work, and writing an
already-rendered buffer to disk is synchronous and fast):
- Accepts `multipart/form-data` (`file`: Blob, `format`: `mp4`|`webm`, `projectName`: string) — not
  base64 JSON, to stay consistent with every other video route's upload convention and avoid the ~33%
  base64 bloat on what can be a large file.
- Writes to `videoDir()` (`lib/video/workspace.ts`) as `opencut-export-<uuid>.<format>`.
- `createJob(db, { module: 'video', type: 'opencut-export' })` → `running` → write file →
  `updateJobStatus(..., 'done', { output_path, provider: 'opencut-wasm-export' })`. Returns
  `{ job }` synchronously (same shape as `save-canvas`'s response).
- **Verify:** unit-test-free (mirrors `save-canvas`, which has none either — it's a thin disk write);
  smoke-test with a raw `curl -F` multipart POST of a small dummy file.

## Task B2 — Wire the export button to the bridge

In `export-button.tsx`'s `handleExport`, after `result.success && result.buffer`:
- Build a `FormData` (`file`, `format`, `projectName: activeProject.metadata.name`) and `POST` to
  `/api/video/opencut-export`.
- **Decision: drop the `downloadBuffer()` browser-download call**, not keep both. Every other OmniX
  output (PDF, image, FFmpeg, fal.ai) lands silently in `~/OmniX/workspace/<module>/` with the path
  surfaced in the UI — a parallel Save-As dialog would be the one inconsistent exit path in the whole
  app and double-produces the file for no benefit to a single local user. Surface the returned
  `job.output_path` in the popover (replace the "Export" button's success state with a short
  "Saved to: {path}" line, mirroring `app/video/page.tsx`'s `FileOpSection` pattern) instead of a
  download trigger.
- On request failure (network/non-2xx), fall back to `downloadBuffer()` so the user doesn't lose the
  already-rendered buffer — the bridge is additive infrastructure, not a single point of failure for
  work the WASM renderer already finished.
- **Verify:** `tsc --noEmit` + `bun run build` clean.

## Task B3 — Verify

- `bunx tsc --noEmit` clean, `bun run build` clean (route registered).
- HTTP-level smoke test: POST a small dummy buffer to `/api/video/opencut-export` via curl, confirm
  a `jobs` row appears `done` with a real `output_path`, and the file exists on disk.
- **Known gap, same as Stage A:** no browser-automation tool is available this session, so an actual
  in-editor export (open a project → Export → confirm "Saved to" appears → confirm the file plays)
  is not independently verified here. Flag in STATUS.md/CHANGELOG.md exactly like Stage A's gap,
  rather than claiming UI verification that didn't happen.

## Task B4 — Docs

- `STATUS.md`: flip Stage B row, note the same manual-browser-verification gap.
- `CHANGELOG.md`: dated entry for this session.
- No new ADR needed — Task B2's "drop browser download, use workspace+ledger" call is a direct
  application of the already-logged ADR-009/pattern (every OmniX output goes to the workspace), not
  a new architectural fork worth its own entry.

---
Stage C (MotionForge) follows only once B is verified end-to-end (including the manual browser pass).
