# Execution — P3-UI Stage A: stand up the OpenCut editor at `/video/editor`

> Plan: `refdocs/plans/2026-06-21-p3-ui-opencut-motionforge.md` §3 Stage A. Goal of Stage A: the
> OpenCut **classic** timeline editor mounts inside OmniX as a client-only route with zero console
> errors and working trim/scrub/text — no auth, no Postgres, no Drizzle. Export bridging = Stage B.

**Written:** 2026-06-21, before Stage A code. Source: `vendor/opencut/apps/web` (`@opencut/web`,
Next 16.1.3 · React 19 · Zustand 5).

---

## Task A0 — Dependency & import mapping (✅ done 2026-06-21)
Traced the full import closure rooted at `src/app/editor/[project_id]/page.tsx` via an Explore agent.
Findings (this is now the sizing source of truth — the original "half-day" estimate below was wrong):

- **643 source files across 38 `src/*` directories** are in the closure: `core` (13), `editor` (5),
  `timeline` (105), `preview` (24), `canvas`+`rendering` (3), `commands` (53), `actions` (20),
  `selection` (13), `clipboard` (5), `masks` (25), `animation` (17), `stickers` (15), `graphics` (11),
  `text` (6), `subtitles` (7), `retime` (8), `effects` (7), `ripple` (4), `sounds` (4), `speed` (1),
  `services` (128, incl. the IndexedDB storage adapter + CanvasRenderer + transcription/waveform
  caching), `media` (11), `project` (5), `export` (3), `transcription` (8), `components` (86),
  `hooks` (9), `utils` (10), `fonts` (4), `fps` (4), `guides` (9), `gradients` (3), `background` (2),
  `data` (3), `types` (2), `diagnostics` (2), `params` (3), `panels` (1) — plus 13 **cosmetic** files
  pulled in for branding only: `changelog` (4), `site` (8), `feedback` (1).
- **Confirmed clean — zero server coupling:** no `auth/`, `db/`, `blog/`, `sponsors/` imports anywhere
  in the closure; no `"use server"`, no `drizzle-orm`/`postgres`/`better-auth` imports. Project
  persistence is IndexedDB only (`services/storage/indexeddb-adapter.ts` + `service.ts`) — exactly the
  client-only path we want.
- **Exactly one runtime API call found:** `sounds/components/assets-view.tsx:127` fetches
  `/api/sounds/search?page_size=50&sort=downloads` (a sound-effects library browser, unauthenticated).
  → A3 will stub this to an empty result; it's not a P3 feature OmniX needs yet.
- **40+ npm deps needed**, notably `opencut-wasm ^0.2.10` (the canvas-rendering WASM binary — the
  single biggest integration risk), `zustand ^5.0.2` (finally wired, per ADR-012), `mediabunny`,
  `wavesurfer.js`, `soundtouchjs`, 14 `@radix-ui/*` packages, plus icon/util packages (full list in the
  A0 agent report). React 19 / Next 16 already match OmniX, so no peer-version fights expected there.
- **Decision:** drop the 13 cosmetic `changelog`/`site`/`feedback` files from the port — they're
  OpenCut's own marketing chrome, not editor functionality, and OmniX has no use for them. If anything
  in the closure imports from them for a non-cosmetic reason, that'll surface as a build error in A3
  and we'll deal with it then (expected: it won't, they're branding-only per the trace).
- **Revised effort estimate: 10-20 hours (was scoped as "a sitting" — wrong).** Highest risk items:
  WASM asset bundling/loading and WebGL canvas init (A4). Second risk: integrity of a 643-file copy
  (A1). Dependency/version conflicts and path-alias rework are low risk given the stack match.

## Task A1 — Land the editor source in OmniX
- Copy the A0 closure into OmniX under `components/video/opencut/` (lib/components) + a route
  `app/video/editor/page.tsx` that renders OpenCut's editor shell, dynamically imported `ssr:false`
  (it touches `window`/canvas/WASM at import — same reason as `ManualCanvas`).
- Keep OpenCut's relative import structure intact inside the copied tree to minimise churn; only the
  entry route is OmniX-native.
- **Verify:** files in place; no edits yet.

## Task A2 — Reconcile dependencies
- Add the A0 dep list to OmniX `package.json` (expected: `@ffmpeg/ffmpeg`, `@ffmpeg/util`, `zustand`
  — finally wiring Zustand per ADR-012 — plus OpenCut's editor-only UI/util libs). `bun install`.
- Pin versions to OpenCut's where they differ from OmniX to avoid runtime surprises; note any peer
  conflicts with OmniX's existing deps (React/Next already match).
- **Verify:** `bun install` clean; `bunx tsc --noEmit` may still error on the un-pruned bits — that's A3.

## Task A3 — Prune server/auth/DB coupling
- Strip/replace imports of `better-auth`, `drizzle-orm`, `postgres`, and any `src/db`/`src/auth` usage
  in the copied tree. The classic editor persists projects in **IndexedDB**; keep that path, remove the
  cloud-sync/account paths.
- For any editor→`/api/*` call found in A0: either point it at an existing OmniX route (e.g.
  transcription → `/api/video/transcribe`) or stub it to a no-op/local behaviour.
- **Verify:** `bunx tsc --noEmit` clean across the copied tree.

## Task A4 — Mount & smoke-test
- Wire `app/video/editor/page.tsx` into the app (link from `/video`).
- `bun run build` clean. Then `bun dev` + browser: editor mounts with **zero console errors**, can
  import a local clip, scrub the timeline, trim a clip, add a text overlay. (Export not required yet.)
- **Verify:** documented browser smoke (Playwright if available, like the ManualCanvas verification).

## Task A5 — Docs
- `STATUS.md`: add a P3-UI sub-section (Stage A done / B,C pending).
- `CHANGELOG.md`: entry. `DECISIONS.md`: ADR if the port forced any non-obvious call (e.g. how the two
  video engines — OpenCut WASM vs server fluent-ffmpeg — coexist).

---

## Honest scope note
Task A0's closure size determines whether Stage A is one sitting or several. OpenCut's editor is a
large client app; expect A1–A3 to be the bulk of the effort (copy + dep reconcile + de-coupling), with
real friction around WASM asset loading and any deep server assumptions. Stage A is **not** a
small task — it is the single biggest remaining piece of P3. Stages B (export bridge) and C
(MotionForge) follow only once A mounts cleanly.
