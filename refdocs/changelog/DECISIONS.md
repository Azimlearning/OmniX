# Architectural Decisions — OmniX

> Record decisions here so they aren't re-debated in future sessions.
> Format: **Decision** → **Why** → **Trade-offs / what was rejected**.
> Canonical list lives in `refdocs/OmniX-PRD.md` §10; this file expands the load-bearing ones.

---

## Product & Scope

### ADR-001 — Single-user personal tool (no auth, no multi-tenancy)
**Decision:** OmniX serves exactly one user (the owner). No accounts, no sharing, no per-user isolation.
**Why:** Confirmed scope. Removes the single largest source of complexity.
**Rejected:** Multi-user / self-host-for-others — out of scope (PRD §12).

### ADR-002 — Local-first + cloud-assisted (NOT "100% local")
**Decision:** Deterministic file work (PDF, FFmpeg) runs locally; generative AI runs through cloud APIs by default.
**Why:** The dev laptop is **CPU-only** — local Stable Diffusion, FaceFusion, and local Whisper need a GPU to be usable. The source doc's "nothing leaves your machine" promise is not honestly achievable on this hardware.
**Rejected:** Fully local (source doc vision) — not viable CPU-only. **Trade-off:** AI actions send data to a provider; mitigated by clear 🟢/☁️ labelling and the optional local/Cloud-GPU lanes.

---

## AI Provider Architecture

### ADR-003 — Pay-per-use APIs only, cheapest-default
**Decision:** All cloud AI is per-call/per-token; default to the cheapest model that works, escalate on failure.
**Why:** User has pay-per-use credits and explicitly wants no monthly subscriptions; cheapest-default controls spend.
**Rejected:** Subscriptions; quality-first defaults.

### ADR-004 — Provider Abstraction Layer with per-function fallback chains
**Decision:** Capability functions (`generateImage`, `generateVideo`, `swapFace`, `transcribe`, `analyzeDocument`) each have an ordered, config-driven provider chain that auto-falls-through on error/refusal. **fal.ai** is the multi-model gateway for video/face/audio.
**Why:** "Always have backups" requirement. Resilience against rate-limits, refusals, and provider outages.
**Rejected:** One hard-coded provider per function. **Trade-off:** more integration surface; mitigated by a uniform internal interface.

### ADR-005 — OpenRouter is a text/image fallback only — NOT universal
**Decision:** OpenRouter sits at the tail of the **text** and **image** chains only.
**Why:** OpenRouter does not serve video generation, face swap, or audio transcription — it physically cannot be "the final fallback for everything." Those route through fal.ai / Replicate.
**Rejected:** OpenRouter as universal last-resort (original assumption) — technically impossible.

### ADR-006 — Three generation lanes: managed API / rented Cloud-GPU / local engine
**Decision:** Each generative function can run on (a) a managed cloud API (cheap default), (b) a **rented Cloud-GPU** running open-weight models (RunPod; unrestricted; pay-per-hour), or (c) an **optional local engine** on the user's machine (private/free; GPU-recommended).
**Why:** User wants both local generation **and** API, and wants fewer content-filter false-positives. Managed-API guardrails run on the provider's servers and **cannot be removed app-side** — the only genuinely permissive paths are open-weight models on a rented or local GPU. Same engines serve both the Cloud-GPU and local lanes (one integration, two deploys).
**Rejected:** Pretending the app can strip provider guardrails; consumer-API-only. **Trade-off:** local lane is impractically slow on the current CPU-only laptop, so it's off by default but first-class in config.

### ADR-007 — Face-swap safety boundary retained
**Decision:** Real-person face swap keeps a consent reminder + optional watermark/C2PA metadata. No support for illegal content (CSAM, non-consensual intimate imagery, fraud/impersonation).
**Why:** Deepfake-misuse and legal exposure exist regardless of which lane generates the output. This is a product boundary, not a guardrail that the unrestricted lane removes.

---

## Stack & Tooling (user-confirmed)

### ADR-008 — Next.js + bun + Konva + SQLite
**Decision:** Next.js 14+ App Router (TypeScript, Tailwind, Framer Motion, Zustand); **bun** package manager; **Konva** for manual image-canvas editing; **SQLite** (`better-sqlite3`/Drizzle) for the local job/cost ledger.
**Why:** Matches source-doc stack; bun aligns with OpenCut's toolchain (easier fork merge); Konva is React-friendly with layers/masks; SQLite needs no server for a single user and doubles as the spend/audit log.
**Rejected:** pnpm; Fabric.js; server DB.

### ADR-009 — OpenCut "classic" embedded as a route
**Decision:** Fork OpenCut **classic** (stable branch) and embed it as a route inside the OmniX app (not iframe/proxy, not the in-progress rewrite).
**Why:** Stability now; deeper integration than an iframe; rewrite is moving and not yet feature-stable.
**Trade-off:** miss the rewrite's upcoming MCP/agent features; revisit later.

### ADR-010 — RunPod Cloud-GPU, cold-start per job
**Decision:** RunPod is the default Cloud-GPU provider; GPU workers cold-start per job and tear down after.
**Why:** Simplest serverless-GPU setup with ready ComfyUI templates; cold-start-per-job is cheapest and the lane is a last-resort anyway.
**Rejected:** Vast.ai / fal.ai-GPU as default; warm keep-alive window (idle cost).

### ADR-011 — Two SQLite drivers behind one structural interface (not Drizzle)
**Decision:** The job/asset/cost store (PRD §6/§8) uses hand-written SQL, not Drizzle ORM. `lib/db/jobs.ts` (the CRUD logic) is typed against a minimal structural interface (`SqliteDatabase`/`SqliteStatement` in `lib/db/types.ts`) instead of importing a concrete driver's type. `lib/db/client.ts` (the real singleton, loaded by Next.js route handlers) instantiates `better-sqlite3`. `lib/db/jobs.test.ts` (unit tests, run via `bun test`) instantiates Bun's built-in `bun:sqlite`. Both satisfy the same structural shape, so `jobs.ts`'s logic is identical and fully tested regardless of which driver is behind it.
**Why — the long way round to get here:** PRD §6 left the ORM question open ("better-sqlite3 or Drizzle"); Drizzle's query-builder/migration tooling costs more setup than it saves for 3 small tables, so plain SQL stays. The driver choice took three iterations because of a genuine, non-obvious runtime split, confirmed empirically at each step — **don't re-litigate this without re-reading the evidence below:**
  1. `better-sqlite3` (original PRD wording) → its native N-API binding throws `ERR_DLOPEN_FAILED` under Bun's own JS engine ([oven-sh/bun#4290](https://github.com/oven-sh/bun/issues/4290)). `bun test` runs under that engine, so tests broke.
  2. Switched everything to `bun:sqlite` (Bun's built-in, zero dependency, "inspired by better-sqlite3") → fixed tests, but broke the live app: **Next.js route handlers load compiled bundles via genuine Node's CJS `require()` even when the dev server is launched with `bun dev`** (confirmed via stack trace showing `node:internal/modules/cjs/loader`) — `bun:sqlite` is a Bun-only built-in, unresolvable there. Every request to `/api/pdf/merge`/`/api/pdf/analyze` crashed with HTTP 500, `Cannot find module 'bun:sqlite'`, discovered during P1 Task 15's end-to-end pass (the unit tests never caught this, since `bun test` itself runs under Bun's engine and masked the gap).
  3. Final fix: split by consumer instead of picking one driver — `better-sqlite3` for the Node-loaded app, `bun:sqlite` for the Bun-run tests — unified behind the structural interface so `jobs.ts` never imports either concretely.
**Rejected:** Drizzle ORM (more than this scale needs, and would need adapters for both drivers anyway, not avoiding the problem). One driver everywhere (empirically impossible — each half of the stack runs under a different JS engine). Forcing Next.js itself to run under Bun's engine instead of Node to keep a single driver (would require fighting Next.js's own server architecture, far more invasive than a 9-line interface). **Trade-off:** no compile-time query-shape checking (`.get()`/`.all()` return `unknown`, cast at the call site) — same trade-off plain SQL always had; both drivers have the identical limitation, so the structural-interface fix doesn't add new risk. Revisit if the schema grows past a handful of tables.

### ADR-012 — Zustand wiring deferred until a module needs shared state
**Decision:** Zustand is a confirmed dependency (ADR-008) but is not added to `package.json` or wired into any component during P0/P1.
**Why:** YAGNI — P1's PDF Manager UI has no state that crosses components; local `useState` is sufficient. An empty store with nothing in it is dead code.
**Rejected:** Scaffolding an unused store "for later." **Trade-off:** none — add it the moment P2 (Konva canvas) needs cross-component state; no migration cost since nothing depends on its absence.

---

## P3 — Video Editor

### ADR-013 — Async jobs run in-process (child + poll), not via an external queue
**Decision:** P3's long-running work (FFmpeg encodes, fal.ai generation) runs through `lib/video/runner.ts`: a route calls `startJob`, which creates the `jobs` row, marks it `running`, kicks off the work **without awaiting**, and returns a `jobId` immediately. The work updates the row to `done`/`failed` when it settles. Live progress lives in a **module-level `Map<jobId, number>`** (ephemeral), exposed via `GET /api/video/jobs/[id]`; the UI polls every ~1s.
**Why:** CLAUDE.md #7 / PRD §6 require heavy work to be submit-then-poll, and a CPU encode takes minutes — holding an HTTP request open that long times out. For a single-user local tool the dev-server's own Node process is a perfectly good place to run the child; an external queue (Redis/BullMQ) is infrastructure with nothing to do here. No schema change: progress is ephemeral so it doesn't belong in SQLite, and terminal state already fits the existing `jobs` columns.
**Rejected:** (a) synchronous-in-route like P1/P2 — fine for fast Stirling/Claude calls, breaks on minute-long encodes; (b) external job queue — over-built for one user; (c) adding a `progress` column — needless migration for an ephemeral value. **Trade-off:** progress and the running child are lost if the dev server restarts mid-job (the row is left at `running`). Acceptable for a personal tool; revisit (a real worker + heartbeat) only if crash-recovery or multi-job concurrency becomes a real need.
**ASSUMED:** in-process is sufficient — surfaced in the P3 plan §3.

### ADR-014 — Video provider chains (Whisper transcribe, fal.ai generate); fluent-ffmpeg via an injected runner
**Decision:** Two new Provider-Router chains: `transcribeChain` = OpenAI **Whisper** (`whisper-1`, reuses the existing `OPENAI_API_KEY`) → fal wizper (deferred); `generateVideoChain` = **fal.ai** (cheap default, needs `FAL_KEY`) → Higgsfield (deferred) → Cloud-GPU Wan (P3.5). FFmpeg is wrapped in `lib/ffmpeg/client.ts` as a DI factory: methods build a structured `FfmpegJob` handed to an injected `run`, whose default implementation uses **fluent-ffmpeg** (honouring D-09/§5.2) — so command construction is unit-tested with a fake `run` and no binary is needed for `bun test`.
**Why:** Consistency with the established provider pattern (`anthropic`/`gemini`/`openai-image`: DI factory + fake-client tests, no live key in CI) and with the cheapest-default fallback strategy (ADR-003/004). Whisper reuses an existing key (zero new credentials); fal.ai is the confirmed video/face/audio gateway (D-12).
**Rejected:** Calling SDKs directly from routes (violates the router rule); raw `child_process` instead of fluent-ffmpeg (would deviate from §5.2 for no test-ability gain, since the injected-runner seam already gives full testability).
**Live-verification deferred (prerequisites not yet present):** the **ffmpeg binary is not installed** (`winget install Gyan.FFmpeg`) and **`FAL_KEY` is not acquired** — same posture as P2's Gemini-billing gap. All P3 code is unit-tested + `tsc`/`build`-clean; live runs are batched into one post-P3 session alongside P1's deferred Stirling checks (sign/HTML/Markdown).

### ADR-015 — OpenCut port: exclude vendor + its own tests from `tsc`; stub Freesound search empty; fix upstream API drift instead of stubbing it out
**Decision:** Three calls made while de-coupling the OpenCut editor closure (`components/video/opencut/`) for P3-UI Stage A. (1) `tsconfig.json`'s `exclude` gained `vendor` and `**/__tests__/**` — `vendor/` is git-ignored raw clones never meant to be type-checked by the app, and OpenCut's own `__tests__` dirs (37 files) have no test runner wired up in OmniX, so excluding both from `tsc` scope is a scoping fix, not a coverage loss. (2) `app/api/sounds/search/route.ts` is a stub returning `{results: [], next: null, count: 0}` — OpenCut's sound panel calls out to Freesound, which is out of scope for OmniX (no key, no PRD line item); an empty terminal page keeps the panel from erroring instead of wiring a real integration. (3) Found two genuine bugs in OpenCut's **own upstream source** (not from the port): `IndexedDBAdapter` callers in two legacy migration files using a stale positional-args convention against the current destructured-object signature, and `actions/keybindings/persistence.ts` importing `isShortcutKey`/`isActionWithOptionalArgs` guards that don't exist anywhere in `vendor/opencut` either. Both were **fixed at the source** (corrected the 4 stale call sites; implemented the two missing guards from the real type definitions) rather than papering over with casts or stubs, since `persistence.ts`'s guards do real work — validating untrusted imported-keybindings JSON.
**Why:** (1)/(2) are the same "don't build what's out of scope" principle as the marketing-chrome deletion already in the Stage A execution doc. (3) matters because these are runtime correctness bugs, not type-level noise — `as any`-ing past them would leave real validation logic silently broken (migrations could throw, imported keybindings could bypass validation).
**Rejected:** wiring a real Freesound integration (no key, no PRD scope); leaving `__tests__` in scope and fixing/deleting 37 files of OpenCut-internal tests OmniX can't run anyway; casting around the `IndexedDBAdapter`/`isShortcutKey` errors instead of fixing them (would have shipped broken migrations and broken keybinding-import validation into production).
**Trade-off:** if OmniX ever adds a test runner for ported code, the `__tests__` exclude will need revisiting (it's a scope cut, not a permanent stance).

### ADR-016 — MotionForge server-render: Playwright headless capture (spawned via a real Node child process, not Bun) + FFmpeg image-sequence encode
**Decision:** For P3-UI Stage C, build a genuine server-side renderer for MotionForge compositions rather than embed its in-browser preview only. A render-target route (`app/video/motionforge-render/page.tsx`) mounts a composition frozen at a controllable frame via MotionForge's own `FrameProvider`; a Playwright page is driven frame-by-frame against it (`page.evaluate` to set the frame, `waitForFunction` for a ready flag, `locator(...).screenshot()` to capture), and FFmpeg assembles the resulting PNG sequence into an MP4 (new `framesToVideo()` on `lib/ffmpeg/client.ts`). Critically, the actual Playwright driving runs in a **separate `node` child process** (`lib/motionforge/capture-script.mjs`, spawned by `lib/motionforge/renderer.ts`), not inline in the Bun-hosted Next.js dev server — `chromium.launch()` hangs indefinitely when invoked from code running inside Bun (confirmed by direct A/B testing: identical call hangs 180s under `bun run`, resolves immediately under `node`), a known category of Bun/Playwright incompatibility around Playwright's pipe-based (fd-based) CDP launch transport. A second, separate fix was needed to make this spawn survive a **production build**: Turbopack statically traces `child_process.spawn()`'s script-path argument for serverless file-bundling and hard-errors when it can't fully resolve the path — `lib/motionforge/renderer.ts` obtains `spawn` via `eval('require')('child_process').spawn` rather than a static `import`, which removes the call from Turbopack's static analysis entirely (dev mode never hit this, since Turbopack's dev server doesn't perform this trace — it only surfaced under `bun run build`).
**Why:** MotionForge's own in-browser `VideoExportManager.exportVideo()` exists and works, but its frame-capture path is reliable only for canvas/WebGL compositions — DOM/CSS compositions like `KineticTypography` fall back to a fragile SVG-`foreignObject` hack in that exporter. A real headless-browser screenshot captures actual rendered DOM through a real browser engine regardless of canvas vs. DOM/CSS, so it's the more general, more reliable choice. The Bun/Node split is the minimum-footprint fix for the launch incompatibility: it keeps the rest of the app on Bun (D-09/ADR-008's confirmed stack) and isolates the one operation that needs vanilla Node to a single child-process boundary, rather than running the whole dev server under Node.
**Rejected:** (a) reusing `VideoExportManager.exportVideo()` directly — unreliable for the DOM/CSS case that is this MVP's actual composition; (b) switching the project's runtime/dev-server to Node to work around the Bun incompatibility — far larger blast radius than necessary, and contradicts the confirmed bun stack choice; (c) trying to force Playwright onto a TCP-based CDP transport instead of pipes from within Bun — not cleanly exposed by Playwright's public launch API, and unproven to actually fix the underlying incompatibility; (d) for the build-time issue, switching the whole project's bundler to webpack via `next build --webpack` — rejected because OpenCut's `opencut-wasm` dependency needs WebAssembly experiments webpack doesn't enable by default, so this would have required configuring WASM support project-wide just to work around an issue isolated to one unrelated module.
**Trade-off:** adds `playwright` as a **production** dependency (it runs at request time) plus a second runtime (`node`) must be present on the host alongside `bun` — acceptable for a single-user local-first tool where both are already normal to have installed, but worth remembering if this ever needs to run somewhere `node` isn't guaranteed (note for a future deploy/Docker decision, not relevant for local dev now).
**ASSUMED:** the Bun/Playwright incompatibility is specific to the pipe-based launch transport and not something a future Playwright/Bun version fixes — if it's later fixed upstream, the child-process spawn could be removed, but there's no harm in keeping it (it costs one extra process per render job, negligible for this workload).

## P3.5 — Cloud-GPU lane

### ADR-017 — Cloud-GPU lane = RunPod Serverless async-poll provider + a pure chain-filter for the "use unrestricted" toggle (router itself unchanged)
**Decision:** Implement the rented Cloud-GPU lane (ADR-006/ADR-010, D-14) as (a) a normal provider in the existing router — `lib/providers/runpod.ts`, a `createRunpodGenerateImage(client, fetchFn)` DI factory identical in shape to `fal.ts`, talking to **RunPod Serverless** (`POST /v2/{endpoint}/run` → poll `GET /v2/{endpoint}/status/{id}` → normalise `output` to a `Buffer`), reporting `costEstimate` from the status payload's `executionTime` × a configured per-second GPU-tier rate — and (b) appended as a `kind: 'gpu'` entry **last** in `generateImageChain` so managed APIs stay the default and the GPU lane is the last resort. The "use unrestricted" toggle (PRD §4.3) is **not** a change to `runChain`; it's a pure pre-filter `filterChainByForce(chain, force?)` applied before `runChain`: `force: 'gpu'` keeps only gpu entries (skipping the cheap managed APIs that would refuse), `undefined` leaves the managed-first chain untouched. MVP proves the lane on **image generation only** (one function end-to-end, per the build philosophy); video (Wan) and face-swap (FaceFusion, P4) are deferred same-shape follow-ons.
**Why:** The router already models three lanes via `ProviderChainEntry.kind` ('managed' | 'gpu' | 'local') and `runChain` already does ordered fallback — so the lane is *additive*, not a rebuild. RunPod Serverless (vs. manual Pods) is the literal mechanism behind ADR-010's "cold-start per job, tear down after" — scale-from-zero workers, REST-driven, no VM management. Async `/run` + poll (not `/runsync`) matches both RunPod's cold-start reality (can exceed runsync's ~90s window) and OmniX's existing submit→jobId→poll job model (ADR-013), so a GPU job needs zero new job infrastructure. Keeping `runChain` untouched and expressing the toggle as a pure, separately-tested filter means the default managed path is provably unchanged and the new logic is trivially unit-testable with no I/O.
**Rejected:** (a) `/runsync` blocking calls — break on minute-long cold starts and don't fit the poll-based job model; (b) adding `force`/lane logic *inside* `runChain` — needlessly complicates a tested, simple function and risks regressing the default path, when a pure pre-filter is cleaner and isolated; (c) a generic shared RunPod multi-endpoint abstraction up front — premature until ≥2 GPU functions exist (image now, video/face later); (d) building the GPU lane for video or face-swap first — face-swap is P4 and carries the consent/watermark boundary (ADR-007), and the build philosophy says prove one function (image, simplest payload, and P2 already has the route+UI to bolt the toggle onto) before scaling out; (e) an app-side "bypass" of managed-API guardrails — forbidden (PRD §4.4); the lane removes *false-positive* friction by running open-weight models, it does not weaken the illegal-content boundary.
**Trade-off / gate:** like fal `generate` and Gemini billing, the code is buildable + unit-testable + `tsc`/build-clean without any account, but **live-verification is blocked on acquiring a RunPod account** (API key + a deployed/community Serverless Flux/SDXL endpoint id + funding). Until then the lane is "built, not live-verified" in STATUS.md. The configured per-second cost rate is an estimate (ledger heads-up, not billing), consistent with how every other provider reports cost.
**ASSUMED:** the RunPod worker `output` shape (base64 image vs. result URL) is worker-image-specific; the provider normalises it in one place and it may need a one-line adjustment once a concrete endpoint is chosen — surfaced at the P3.5 live-verification checkpoint (execution Task G7).
