# OmniX — Build Status

> **Read this first to know where we are.** Updated at the end of every build session. Phases and scope come from `refdocs/OmniX-PRD.md` §9. Don't reorder phases without updating this file and saying why (CLAUDE.md "keep docs current").

**Build philosophy (confirmed):** function first, UI last, within each module. Wire one backend operation end-to-end (route → job → provider → result) before touching its UI; do one UI pass once a module's functions are done. Never start the next module until the current one is green end-to-end.

---

## Phase checklist

| Phase | Module | Status |
|---|---|---|
| **P0** | Foundation (Next.js shell, SQLite job model, provider router, Docker Compose) | ✅ Done |
| **P1** | PDF Manager | ✅ Done (functions + UI; live success-path verification still blocked on Docker + a real API key — see below) |
| **P2** | Image Editor | ⬜ Not started |
| **P3** | Video Editor | ⬜ Not started |
| **P3.5** | Cloud-GPU lane | ⬜ Not started |
| **P4** | Face / AR | ⬜ Not started |
| **P5** | Polish | ⬜ Not started |

---

## P1 — PDF Manager (current phase)

**Functions (backend first):**

| Function | Source | Status |
|---|---|---|
| Merge | Stirling PDF (local) | ✅ Done — `/api/pdf/merge` |
| Summarize | Claude (cloud) | ✅ Done — `/api/pdf/analyze` |
| Split | Stirling PDF (local) | ✅ Done — `/api/pdf/split` (output is a `.zip`, not `.pdf` — Stirling returns multiple split files) |
| Compress | Stirling PDF (local) | ✅ Done — `/api/pdf/compress` |
| Rotate | Stirling PDF (local) | ✅ Done — `/api/pdf/rotate` |
| Reorder pages | Stirling PDF (local) | ✅ Done — `/api/pdf/reorder` |
| OCR (Tesseract) | Stirling PDF (local) | ✅ Done — `/api/pdf/ocr` |
| Convert PDF → Word | Stirling PDF (local) | ✅ Done — `/api/pdf/convert-to-word` |
| Convert PDF → Image | Stirling PDF (local) | ✅ Done — `/api/pdf/convert-to-image` |
| Watermark | Stirling PDF (local) | ✅ Done — `/api/pdf/watermark` |
| Redact (auto, by text match) | Stirling PDF (local) | ✅ Done — `/api/pdf/redact` |
| Q&A over a document | Claude (cloud) | ✅ **No new backend needed** — same `/api/pdf/analyze` route, just a different `instruction`. UI-only, deferred to the UI pass. |
| Extract structured data (→ JSON) | Claude (cloud) | ✅ **No new backend needed** — same route, instruction asks Claude to return JSON as plain text (no schema validation — personal tool, a human reads the result). UI-only, deferred. |
| Rewrite/condense sections | Claude (cloud) | ✅ **No new backend needed** — same route, different instruction. UI-only, deferred. |

> Endpoint details for the 8 Stirling operations above were researched and source-cited against the live `Stirling-Tools/Stirling-PDF` GitHub source — see `refdocs/execution/2026-06-19-pdf-manager-functions.md` for the full table (endpoint paths, field names, response shapes).

**All P1 backend functions are done.** 11 routes total: `merge`, `analyze`, `rotate`, `compress`, `watermark`, `redact`, `split`, `reorder`, `ocr`, `convert-to-word`, `convert-to-image`. Every route was independently re-exercised against a live `bun dev` server with dummy input (Docker/API-key unavailable, see gaps below) and confirmed to reach a clean `job.status: "failed"` with a real error — no crashes, no 500s, across the board.

**UI: ✅ Done.** `app/pdf/page.tsx` exposes all 11 functions — a config-driven `FileOpSection` component for the 10 file-based operations (one config block each, not 10 copy-pasted sections), plus an `AnalyzeSection` with 4 instruction presets (Summarize/Q&A/Extract-as-JSON/Rewrite) on the existing analyze flow. `bunx tsc --noEmit` clean, `/pdf` confirmed reachable (200) on a live `bun dev` server.

**P1 is now fully done, pending the two external verifications below.** Next phase: P2 Image Editor.

**Verification gaps (external dependencies, not code):**
- ⬜ Docker Desktop not installed — blocks live-testing the actual success path of any Stirling PDF function (all 10 currently only prove the failure path).
- ⬜ No real `ANTHROPIC_API_KEY` in `.env.local` — blocks live-testing the actual success path of any Claude function.

---

## How to update this file

After finishing a function/task, flip its row to ✅ and add a one-line note if anything deviated. After finishing a whole phase, flip the phase table row and move the next phase's module to "current phase" with its own function checklist (copy the pattern from PRD §5 for that module).
