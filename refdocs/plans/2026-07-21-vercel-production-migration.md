# Plan — Vercel production migration (personal-use hybrid deployment)

> Created 2026-07-21. This plan is deliberately post-feature-completion work: it changes where
> OmniX runs, not what OmniX can do. It supersedes the old shorthand in CLAUDE.md that only
> Stirling/FFmpeg need relocation; the current implementation also relies on a local filesystem,
> SQLite, and an in-process async runner, none of which can be production state on Vercel.

## Target architecture

```text
Browser
  └─ Vercel / Next.js: UI, authenticated API, provider-router, dashboard
       ├─ Vercel Blob: original uploads and generated outputs
       ├─ Neon Postgres: jobs, assets, API-call/cost ledger
       ├─ Cloud Tasks: durable job dispatch
       ├─ Cloud Run PDF worker: Stirling-PDF JAR + narrow authenticated adapter
       ├─ Cloud Run media worker: FFmpeg + Node + Playwright/MotionForge
       └─ Existing managed AI / RunPod providers
```

### Why this shape

- Vercel remains the only public web application and owns all browser-facing authorization.
- Vercel Blob replaces `~/OmniX/workspace`; it holds private input/output objects addressed by key,
  not server filesystem paths.
- Neon Postgres replaces `better-sqlite3`; it is the durable job, asset, and spend source of truth.
- Cloud Tasks replaces `startJob()`'s un-awaited in-memory promise. It gives retries and survives
  server restarts.
- Cloud Run has the runtime freedom required by Stirling, FFmpeg, Chromium, and Playwright. It can
  scale to zero for personal use, but its filesystem remains temporary, so every durable artifact
  still goes to Blob.

## Non-negotiable deployment boundaries

1. No cloud API key ships to the browser. Vercel and workers receive secrets as server environment
   variables only.
2. Every personal-use route requires an authenticated owner session before it can create a job,
   read history, download an object, or spend provider credits.
3. Browser uploads use short-lived signed/direct Blob uploads; Vercel Functions never proxy large
   media through an ephemeral local path.
4. Workers accept a signed job payload containing job id and Blob keys only. They must re-read the
   job state, be idempotent, and report state through a signed internal callback.
5. Workers may use `/tmp` only for temporary tools; cleanup is mandatory and outputs are written to
   Blob before a job is marked `done`.
6. Consent/watermark checks remain in the Vercel route before a face job is dispatched and are
   rechecked by the worker from immutable job metadata.

## Workstreams and ordering

### M0 — accounts, private access, and cost guardrails

- Create the Vercel project, Neon database, Vercel Blob store, Google Cloud project (Cloud Run +
  Cloud Tasks), and production RunPod endpoints. All accounts use spend alerts/budgets.
- Configure an app-level owner-only login (GitHub OAuth with an allow-listed email is the baseline).
  Do not rely only on a hidden URL or Vercel preview protection; paid AI routes must be authenticated
  in application code.
- Put production secrets in Vercel/Cloud Run secret stores. Rotate any token previously pasted into
  chat, especially `HF_TOKEN`.
- Keep `.env.local` and local mode intact; production values belong only in deployment consoles.

### M1 — create portable storage and database seams

- Add `lib/storage/` with an `AssetStore` interface: create upload target, put/get bytes, delete,
  create time-limited download URL, and identify an object by `storageKey` + content metadata.
- Implement a local adapter for current development and a Blob adapter for production. No feature
  route can call `writeFile`, `readFile`, `homedir`, or construct a workspace path after migration.
- Add a relational repository interface to replace direct `db.prepare()` calls. Keep a SQLite adapter
  for local development; add a Postgres adapter and versioned SQL migration for production.
- Extend the durable job model: `progress`, `attempts`, `request_json`, `input_asset_ids`,
  `output_asset_id`, `started_at`, and `completed_at`. Preserve the existing jobs/assets/api_calls
  semantics so dashboard history survives the migration.
- Backfill/export the existing local SQLite ledger with a one-shot idempotent import script; no
  existing output path is exposed as a production object unless explicitly uploaded.

### M2 — replace workspace uploads/downloads and dashboard reads

- Add authenticated upload-init and upload-complete routes. Browser pages receive Blob upload URLs,
  then submit only asset ids to operation routes.
- Convert image, PDF, OpenCut export, and face output persistence first. Their result APIs return
  asset ids and preview/download URLs, never local paths.
- Replace `/api/workspace/download` with an authenticated, job-authorized signed Blob download
  redirect. Ensure one owner cannot use arbitrary keys or ids.
- Move dashboard history/cost queries to the repository interface and display asset downloads from
  Blob. Regression-test that dashboard totals match local SQLite before cutover.

### M3 — durable jobs and worker protocol

- Replace `lib/video/runner.ts` with a `JobDispatcher` abstraction. Local mode keeps the existing
  runner adapter; production enqueues a Google Cloud Task to a Cloud Run worker endpoint.
- Define one versioned worker payload: `{ version, jobId, kind, inputAssetIds, options }`. Cloud
  Tasks authenticates to Cloud Run with a service account; the Vercel app never exposes worker URLs.
- Add an internal callback route protected by HMAC or service-to-service identity. Workers report
  `running`, monotonic `progress`, terminal result asset, provider, cost, and sanitized error.
- Implement retry policy by kind: safe idempotent local conversions retry; paid AI generation does
  not retry automatically after an ambiguous provider submission; use a manual retry action instead.
- Add a stale-job recovery job that marks abandoned `running` jobs failed/retryable after a bounded
  lease. Remove the current process-memory progress map from production behavior.

### M4 — move binary workloads

- **PDF worker:** create a Cloud Run container containing Java 25 and the supported Stirling PDF
  server JAR. Place a narrow adapter in front of it; it reads source assets from Blob, calls Stirling
  locally, uploads the result, and reports completion. Add LibreOffice, Tesseract, QPDF, and Python
  3.11/unoserver only when the corresponding PDF function's smoke test requires it.
- **Media worker:** create a Cloud Run container with Node, FFmpeg, Chromium, and Playwright. Port
  FFmpeg routes, subtitle burn-in, video watermarking, and MotionForge capture to the worker.
  Configure bounded concurrency `1` initially, `/tmp` cleanup, a 60-minute timeout, and a maximum
  input/output size.
- Keep browser-only AR, Konva, and client-side OpenCut WASM export on Vercel. OpenCut's completed
  buffer uploads directly to Blob rather than a Vercel filesystem route.
- Keep managed provider calls in Vercel only when they are short and their output is immediately
  written to Blob. Route expensive/long calls through the durable job system.

### M5 — production cutover and decommissioning

- Deploy all services to a staging environment with a separate database/blob prefix and test keys.
- Run one end-to-end sample for every PRD feature, including a real image, PDF, video, and face job;
  verify provider cost rows, output authorization, cleanup, retries, and consent/watermark behavior.
- Migrate the desired local history, configure the production domain, enable logs/error alerts and
  monthly budgets, then deploy the Vercel production project.
- Keep local mode as a developer fallback for one release. Remove Docker Compose from the production
  instructions only after production health checks pass; Docker does not need to be reinstalled on
  the developer laptop.

## Explicit out of scope

- Multi-user collaboration, public sharing links, and team roles.
- A local GPU lane or real-time video face swap.
- Rewriting the OpenCut editor or converting the Cloud Run workers into Vercel Functions.

## Definition of done

1. A signed-in owner can use all supported modules at the production URL without a local service.
2. No production path uses SQLite, `~/OmniX/workspace`, filesystem output paths, or un-awaited
   server-process work.
3. Every output is private, authorized, durable in Blob, and represented in Postgres.
4. PDF and media worker jobs survive Vercel redeploys and report terminal status/cost correctly.
5. All previously documented managed/GPU/provider live-verification gates have passed on production
   credentials, with budgets/alerts enabled.
