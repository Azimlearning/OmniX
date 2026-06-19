# OmniX — Claude Context

> Read this file at the start of every session, then check `refdocs/STATUS.md` for where we are, then skim `refdocs/OmniX-PRD.md`. OmniX is a **single-user, local-first AI creative super-tool** (PDF · Video · Image · Face) with a Next.js frontend, local Docker/CLI services, and pay-per-use cloud AI. The PRD is the source of truth — this file is the short operating brief. Keep it short.

---

## Order of authority (when docs conflict, surface it — don't resolve silently)

0. `refdocs/STATUS.md` — **where we are right now.** Phase checklist + current module's function-by-function progress. Check this first, every session.
1. `refdocs/OmniX-PRD.md` — **what & why.** Owns scope, the 4 modules, architecture, provider strategy, roadmap, Decision Log.
2. `refdocs/changelog/DECISIONS.md` — **settled calls.** Read before re-debating an architectural choice.
3. `refdocs/plans/*.md` — **what to build & why** (produced by the planning skill).
4. `refdocs/execution/*.md` — **how & in what order** (produced by the planning skill).
5. `refdocs/omnix-sources.md` — **raw research** (the original tool/repo references).

If two docs disagree, stop and ask. Don't pick one and move on.

---

## Mandatory rules

### 1. Update the changelog after every session
After any session that changed code, made a decision, or modified a plan, add an entry to **`refdocs/changelog/CHANGELOG.md`** (format is in that file). Do not skip. Even a one-line fix gets a one-line entry.

### 2. Plan before you build
Before implementing any non-trivial feature, a **plan doc** (`refdocs/plans/`) and an **execution doc** (`refdocs/execution/`) must exist. If they don't, create them (or run the planning skill) before writing code.

### 3. Log decisions as ADRs
New architectural/design decision → add an ADR to `refdocs/changelog/DECISIONS.md` (Decision → Why → Rejected/Trade-off). Mark unresolved assumptions `ASSUMED:` and surface them at the next checkpoint.

### 4. Keep docs current
If you deviate from a plan during execution, update the execution doc to match reality. Stale docs are worse than no docs.

---

## The hard constraints (these are mechanism, not preference)

1. **CPU-only dev machine.** No local GPU. Never assume local Stable Diffusion / FaceFusion / local Whisper will run usably here — they are the **optional local lane**, off by default (PRD §3, D-19).
2. **Pay-per-use only.** No subscriptions. Default to the **cheapest** model that works; escalate on failure (PRD §4.2).
3. **Keys are server-side only.** API keys live in `.env.local`, used only from route handlers — never `NEXT_PUBLIC_`, never shipped to the browser.
4. **All AI goes through the Provider Router.** Never call a provider SDK directly from a feature. Add/Reorder providers in `config/providers.ts`; each function has an ordered fallback chain (PRD §4.3).
5. **Guardrails can't be stripped from managed APIs.** Fewer restrictions = the rented Cloud-GPU lane or local engines (open-weight models), never an app-side "bypass" (PRD §4.4).
6. **Face-swap safety stays.** Consent reminder + optional watermark/C2PA for real people. No illegal-content support — independent of which lane runs (D-07/ADR-007).
7. **Heavy/generative work is an async job.** Submit → `jobId` → poll/stream. Log provider + estimated cost to the SQLite `api_calls` table (the spend/audit ledger).
8. **Respect the local/cloud boundary.** Only Stirling PDF (Docker) + FFmpeg (binary) need local execution — keep them isolated so a future Vercel deploy only relocates those two (D-09).

---

## Three generation lanes (know which one you're on)

| Lane | What | When |
|---|---|---|
| **Managed API** | Nano Banana, gpt-image, Whisper, fal.ai, Higgsfield | Default — cheap, fast |
| **Cloud-GPU (rented)** | RunPod running ComfyUI/Flux/Wan/FaceFusion | Managed API refused, or "use unrestricted" toggle |
| **Local engine (optional)** | `engines/*` on this machine | Only meaningful once a GPU exists; off by default |

---

## Stack (confirmed — see DECISIONS ADR-008..010)

Next.js 14+ App Router · TypeScript · Tailwind · Framer Motion · Zustand · **bun** · SQLite (`better-sqlite3`/Drizzle) · **Konva** (image canvas) · OpenCut **classic** embedded as a route · Stirling PDF (Docker) · FFmpeg (`fluent-ffmpeg`) · RunPod (Cloud-GPU).

External sources are cloned by `scripts/clone-sources.sh` into `vendor/` (forked/embedded), `engines/` (optional local), `reference/` (study). These dirs are git-ignored — the script reproduces them. See PRD §7 and `README.md`.

---

## Build sequence (PRD §9)

**P0** Foundation (Next.js shell, module router, SQLite job model, Provider Router, Docker Compose w/ Stirling PDF, env plumbing) → **P1** PDF Manager → **P2** Image Editor → **P3** Video Editor → **P3.5** Cloud-GPU lane → **P4** Face/AR → **P5** Polish.

**Never build the second of anything until the first is green end-to-end.** One file → one job → one provider call → one result written back locally, before scaling out.

---

## When blocked

- **Open question:** check PRD §11. If unresolved, write your assumption to `DECISIONS.md` as `ASSUMED:`, proceed, surface at the next checkpoint.
- **Doc conflict:** stop. Quote both passages and ask. Don't pick silently.
- **Ambiguous spec:** prefer the cheaper / less-coupled / more-private option. Log the choice.

---

*Companion brief to `refdocs/OmniX-PRD.md`. Last updated: 2026-06-19.*
