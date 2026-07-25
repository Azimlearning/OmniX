# Execution — Vercel production migration

> Execute only after the current local feature gates are closed or explicitly carried forward. This
> is an infrastructure migration; do not mix it with optional feature work.

## Implementation checkpoint â€” 2026-07-21

- **Implemented locally:** adapter-selected asset storage (local filesystem or private Vercel Blob),
  adapter-selected job ledger (SQLite or Neon), the Neon schema migration, repository-backed
  dashboard/download/polling reads, and image generate/edit/canvas persistence through those adapters.
  Local mode remains the default.
- **First durable vertical slice:** `video/trim` can switch to Blob â†’ Neon â†’ Cloud Tasks â†’ private
  FFmpeg Cloud Run worker â†’ signed callback â†’ dashboard/download when its production variables are
  set. `deploy/media-worker/` is deliberately limited to trim until it is smoke-tested.
- **Still required before cutover:** owner authentication, direct browser uploads, asset/API-call
  records and local-ledger import, a real staging provisioning pass, retry/recovery policies, and
  migration of PDF/remaining video/OpenCut/face routes. No cloud account, worker, or public endpoint
  was created by this repository change.

## Phase A — establish a safe baseline

1. Record `bun run test`, `bunx tsc --noEmit`, and `bun run build` results.
2. Add a small suite of route-level contract tests around job creation, output persistence, and
   authorization before altering adapters.
3. Create Vercel, Neon, Blob, Google Cloud, and RunPod production/staging projects; configure spend
   alerts and owner-only authentication. Store only placeholder names in repo docs, never secrets.
4. Add deployment environment validation that fails fast with a missing-variable message rather than
   failing during a paid operation.

**Exit:** local app still works unchanged; staging credentials exist; no cloud resource is public by
default.

## Phase B — data and object storage migration

1. Add the storage interface and local adapter with characterization tests covering existing path
   naming and downloads.
2. Add Vercel Blob adapter tests using a fake client. Implement direct upload initialization and
   complete/validate endpoints; enforce type and size limits per module.
3. Add repository interface, Postgres schema migration, and SQLite/Postgres conformance tests for
   `createJob`, status transitions, asset ownership, dashboard summaries, and API call ledger rows.
4. Add the local-ledger exporter/importer, dry-run first, then import into a staging Postgres DB.
5. Migrate image generate/edit/save-canvas and PDF outputs to asset ids. Then migrate OpenCut export,
   face swap, and dashboard/download APIs.

**Exit:** the app can run in local adapter mode or staging Blob/Postgres mode; dashboard/downloads
work without an absolute filesystem path.

## Phase C — durable job migration

1. Define job payload/lease/callback schemas and add a version field. Add HMAC signing and replay
protection tests.
2. Implement `LocalJobDispatcher` around the current runner and `CloudTasksDispatcher` around the
Google Cloud Tasks API. Feature routes use only the interface.
3. Create the Cloud Run worker HTTP skeleton: verifies Cloud Tasks identity, loads job inputs from
Blob, sends progress callbacks, and records a terminal result exactly once.
4. Move one low-risk job first: video trim. Exercise submit → queue → worker → Blob → callback →
dashboard/download on staging.
5. Add retry policy, a manual retry route, cancellation semantics where provider APIs permit it, and
the stale-job reaper.

**Exit:** killing/redeploying Vercel during a trim job does not lose the job; duplicate task delivery
does not create duplicate outputs or charges.

## Phase D — worker images

1. Build `deploy/pdf-worker/` from the official Stirling server JAR with Java 25. Keep its HTTP
surface private to Cloud Run. Start with merge/rotate/compress; add dependencies incrementally based
on test evidence.
2. Build `deploy/media-worker/` with Node, FFmpeg, Chromium, and Playwright. Configure Cloud Run
with max concurrency `1`, min instances `0`, 60-minute timeout, memory sized from a real render, and
an explicit temp-disk cleanup trap.
3. Port video processing in this order: trim → transcode → audio extraction → concat → subtitles →
transcribe → managed generation → MotionForge → video face swap/watermark.
4. Confirm that the worker's MotionForge capture points to the production render target with a
restricted internal token, not an unauthenticated public route.
5. Lock Cloud Run ingress to Cloud Tasks/IAM as applicable; workers are not public APIs.

**Exit:** every binary-dependent route runs in the correct worker and stores only temporary bytes on
the container filesystem.

## Phase E — staging verification and production launch

1. Execute the complete feature matrix: every PDF function, image generation/edit/canvas, all video
operations, MotionForge, browser AR, photo/video face swaps, dashboard, downloads, error/retry paths.
2. Verify security: unauthenticated calls fail; signed URL expiry works; a tampered job id/key cannot
access another asset; consent-less face calls fail before dispatch.
3. Verify operations: Cloud Tasks retries are idempotent, stale jobs resolve, workers scale from zero,
and spend/cost entries are correct. Compare a known local sample's output characteristics with staging.
4. Set Vercel production environment variables, DNS/custom domain, database backups, Blob retention,
Cloud Run/RunPod budgets, and error-log alerts.
5. Deploy production, run the smoke matrix, retain local mode for rollback, then update STATUS,
README, decisions, and changelog with actual service URLs/regions (never credentials).

## Estimated delivery slices

| Slice | Outcome | Estimate |
|---|---|---|
| A–B | Auth + Blob/Postgres + dashboard/output migration | 2–4 focused sessions |
| C | Durable queue plus first remote worker job | 2–3 sessions |
| D | PDF/media workers and all route migrations | 4–7 sessions |
| E | Staging hardening and production launch | 1–3 sessions plus provider/billing setup |

## External actions required from owner

- Vercel, Neon, Google Cloud billing, and RunPod access; enable cost alerts before deployment.
- A GitHub OAuth application (or chosen identity provider) restricted to the owner identity.
- Production API keys for Anthropic, OpenAI, Gemini, fal, Hugging Face, and RunPod where used.
- Domain/DNS access if a custom domain is desired.

## Rollback

- Vercel can roll back the web deployment independently.
- Keep each Cloud Run revision and Blob/database migration backward-compatible for one release.
- Do not delete the local SQLite DB or workspace until imported data and production outputs have been
manually checked.
