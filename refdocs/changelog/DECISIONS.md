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
