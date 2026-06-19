# OmniX — Changelog

> Mandatory AI session log. Add an entry after **every** session where code changed, a decision was made, or a plan was modified. Newest first. Even a one-line fix gets a one-line entry.

Entry format:
```
### YYYY-MM-DD — [short summary of session goal]
- **Changed:** what files/components were touched and why
- **Decided:** any architectural or design decisions and the reasoning
- **Deviations:** anything that differed from the plan, and why
- **Known issues / next steps:** what was left open
```

---

### 2026-06-19 — Task 7: Provider router core (`runChain`)
- **Changed:** Added `lib/providers/types.ts` (`ProviderResult`, `ProviderFn`, `ProviderChainEntry`), `lib/providers/router.ts` (`runChain`, `AllProvidersFailedError`), and `lib/providers/router.test.ts` (3 tests). Strict TDD: confirmed `Cannot find module './router'` failure before implementing, then 3/3 pass after. `bunx tsc --noEmit` clean.
- **Decided:** No new architectural decisions — this implements the fallback-chain executor already specified in PRD §4.3 (Provider Router). Sequential `for`-loop with `try/catch` per entry, short-circuits on first success, aggregates `{name, error}` per failed attempt into `AllProvidersFailedError.attempts`.
- **Deviations:** None — implemented exactly per Task 7 spec.
- **Known issues / next steps:** This module is generic/pure logic with no provider implementations wired in yet. Next tasks (Stirling client, Anthropic provider, `analyzeDocument` chain) will plug `ProviderChainEntry` instances into `runChain`.

### 2026-06-19 — Implementation plan for P0 + P1, git repo fixed
- **Changed:** Wrote `refdocs/execution/2026-06-19-foundation-pdf-manager.md` — a full task-by-task TDD implementation plan (15 tasks) covering P0 Foundation and a P1 PDF Manager thin slice (merge + summarize). Added ADR-011/012 to `DECISIONS.md`. Initialized OmniX's own `git init` and added remote `origin` → https://github.com/Azimlearning/OmniX (empty repo, description "all in one super editor").
- **Decided:** DB layer is plain `better-sqlite3` (no Drizzle) — ADR-011. Zustand wiring deferred until a module has real cross-component state — ADR-012. PDF Manager P1 scope is deliberately thin (merge + summarize only; PDF text auto-extraction and the other 58 Stirling tools are fast-follows).
- **Deviations:** None yet — plan not executed in this session.
- **Known issues / next steps:** Diagnosed the long-standing "bad config line 1" git error — it was never OmniX's own config; a stray, corrupted `git init` at `C:\Users\User\.git` (the Windows user-home directory) was being inherited by any project without its own `.git`, including OmniX. Left that stray repo untouched (out of scope, may affect other projects under `C:\Users\User\Documents\...`) and instead gave OmniX its own repo, which resolves it locally. **Docker Desktop is not installed** on this machine — required before executing Task 13/15 of the new plan. Next: execute the plan (subagent-driven or new session, per `executing-plans`).

### 2026-06-19 — Brainstorming → PRD for OmniX
- **Changed:** Created `refdocs/OmniX-PRD.md` (full PRD, all 4 modules). Moved `omnix-sources.md` into `refdocs/`. Added `scripts/clone-sources.sh`. Created `CLAUDE.md`, `README.md`, and this changelog + `DECISIONS.md`. Set up `refdocs/{plans,execution}/` for the planning skill.
- **Decided:** 20 logged decisions (see `DECISIONS.md` / PRD §10). Headline calls: (1) reframed from "100% local" to **local-first + cloud-assisted** because the dev laptop is **CPU-only**; (2) generative AI via **pay-per-use APIs** with a **provider-router fallback chain** per function (fal.ai as the video/face/audio gateway; OpenRouter is text/image-only, *not* a universal fallback); (3) added a rented **Cloud-GPU "unrestricted" lane** + **optional local engines** so there are three generation lanes (managed API / Cloud-GPU / local); (4) stack: Next.js + **bun** + Konva + SQLite, OpenCut **classic** embedded as a route, **RunPod** for Cloud-GPU; (5) face-swap retains consent/watermark guardrails — no illegal-content support.
- **Deviations:** None — pre-implementation.
- **Known issues / next steps:** No blocking open questions. Next: run the **planning skill** to turn PRD Phase 0 (Foundation) + Phase 1 (PDF Manager) into `refdocs/plans/` + `refdocs/execution/` docs. No app code scaffolded yet. Note: repo `.git/config` is currently malformed ("bad config line 1") — fix before relying on git.
