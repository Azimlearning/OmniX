# Plan — P3-UI: OpenCut timeline editor + MotionForge (the carved-out embeds)

> Follow-on to `refdocs/plans/2026-06-21-video-editor.md` (which built the FFmpeg lane + cloud chains
> + native UI). This plan covers plan-items **9 (OpenCut timeline UI)** and **10 (MotionForge
> programmatic gen)** — the whole-app embeds deliberately deferred there. Decisions: ADR-009 (embed as
> a route, not iframe/proxy), D-20 (OpenCut **classic**).

**Status:** Draft — 2026-06-21, after cloning + inspecting both sources. No P3-UI code yet.

---

## 1. What we actually cloned (grounded inspection, not guesses)

- **`vendor/opencut`** = `opencut-app/opencut-classic` (the archived/stable codebase — README confirms
  it; the rewrite moved elsewhere, exactly why D-20 picked classic). A **Turborepo** (`apps/web`,
  `apps/desktop`, a Rust crate) — but the piece we want is just `apps/web`. **15 MB** shallow.
- **`vendor/motionforge`** = `codedbytahir/motionforge` — Next.js app, Prisma/DB, WebGL, `packages/`,
  `mini-services/`. **6 MB** shallow.
- Both are **git-ignored** (reproduced by `scripts/clone-sources.sh`).

### The lucky part — stack compatibility
`@opencut/web` is **Next 16.1.3 · React 19 · Zustand 5**. OmniX is **Next 16.2.9 · React 19.2 · (Zustand
confirmed-but-unwired, ADR-012)**. Same framework generation → "embed as a route" (ADR-009) is viable
without a framework clash. P3-UI is finally where Zustand gets wired in (ADR-012 said "the moment a
module needs cross-component state" — the timeline editor is that moment).

### The hard part — it's a full product, not a component
`apps/web/src` has ~40 subsystem dirs (`editor`, `timeline`, `canvas`, `rendering`, `export`, `wasm`,
`masks`, `effects`, `transcription`, `media`, `project`…) **plus** product cruft we don't want
(`blog`, `changelog`, `sponsors`, `site`, `auth`, `db`) and a server stack (`better-auth`,
`drizzle-orm`, `postgres`) for accounts/cloud-project storage. The editor itself is **client-heavy**
(canvas + WASM `@ffmpeg/ffmpeg` + IndexedDB project storage) — which is good: the part we want barely
needs a server.

## 2. Strategy (per ADR-009: port & embed as a route — NOT iframe/proxy)

**Port the editor surface of `apps/web` into OmniX under `/video/editor`, pruning everything that isn't
the editor.** Keep OpenCut's in-browser WASM editing as-is (client-only: no auth, no Postgres, no
Drizzle — projects stay in IndexedDB exactly as classic already does). Bridge *export* to OmniX's
backend so finished videos land in `~/OmniX/workspace/video/` + the job ledger, consistent with every
other OmniX output.

**Rejected:** iframe/proxy (ADR-009 forbids; also loses deep integration); adopting OpenCut's
auth/DB (we're single-user, ADR-001 — dead weight); pulling the whole Turborepo in (we need one app).

## 3. Staged delivery (each stage independently green before the next)

**Stage A — Editor stands up at `/video/editor` (client-only).**
Copy the editor-critical `apps/web/src` subsystems into OmniX (likely under `components/video/opencut/`
or a co-located `app/video/editor/`), prune non-editor dirs (`blog`/`changelog`/`sponsors`/`site`/
`auth`/`db`), strip `better-auth`/`drizzle`/`postgres` imports, reconcile the dep delta into OmniX's
`package.json` (add `@ffmpeg/ffmpeg`, `zustand`, and OpenCut's editor-only libs), and get the timeline
editor mounting with **zero console errors** (load a clip, scrub, trim, add text). Verify: `tsc` +
`build` clean; browser smoke test. *This is itself a sizable chunk — treat as the first execution doc.*

**Stage B — Bridge export to OmniX's backend.**
Wire OpenCut's export action so the rendered file is written to `~/OmniX/workspace/video/` and logged
as a `video / opencut-export` job (reuse `startJob`/the ledger). Decide export engine: keep OpenCut's
WASM export (zero server load) **or** post the edit decision list to a new server route that drives our
`lib/ffmpeg/client.ts`. Default: keep WASM export first (least coupling), add a server-render path only
if WASM proves too slow CPU-side.

**Stage C — MotionForge programmatic gen.**
Separate route `/video/motionforge` (or a "Templates" panel). MotionForge is more divergent (Prisma,
its own WebGL pipeline), so likely run its generator as a `mini-service` engine that emits a file into
the workspace rather than a full UI port. Scope its own plan/exec doc when Stage A/B are green — do not
block the timeline editor on it.

## 4. Risks / watchpoints

| Risk | Mitigation |
|---|---|
| Dependency bloat on a 90%-full disk (OpenCut's node_modules) | Add only editor-needed deps; prune aggressively; watch `bun install` size; the disk-pressure memory is live. |
| OpenCut WASM ffmpeg vs OmniX server fluent-ffmpeg = two video engines | Intentional: WASM = interactive client edits; server FFmpeg = batch ops. Document the split; don't try to unify in Stage A. |
| Classic is archived (no upstream fixes) | Accepted (D-20). We own the fork once embedded. |
| License (OpenCut MIT, MotionForge MIT) | Safe to fork/embed (PRD §8); keep LICENSE/attribution. |
| Hidden server coupling (project save, transcription calling OpenCut's API routes) | Map OpenCut's `src/app/api` during Stage A; replace any needed calls with OmniX equivalents (we already have `/api/video/transcribe`). |

## 5. Out of scope / boundary
- OpenCut's accounts, cloud projects, blog/marketing, desktop app, Rust crate → **not ported**.
- This plan does not touch the FFmpeg lane / cloud chains already built — those stand on their own.

---

*Next: an execution doc for **Stage A** only (the editor port is large enough to warrant its own
test→build→smoke task list). Stages B/C get docs when A is green.*
