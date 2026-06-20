# OmniX — Build Status

> **Read this first to know where we are.** Updated at the end of every build session. Phases and scope come from `refdocs/OmniX-PRD.md` §9. Don't reorder phases without updating this file and saying why (CLAUDE.md "keep docs current").

**Build philosophy (confirmed):** function first, UI last, within each module. Wire one backend operation end-to-end (route → job → provider → result) before touching its UI; do one UI pass once a module's functions are done. Never start the next module until the current one is green end-to-end.

---

## Phase checklist

| Phase | Module | Status |
|---|---|---|
| **P0** | Foundation (Next.js shell, SQLite job model, provider router, Docker Compose) | ✅ Done |
| **P1** | PDF Manager | ✅ **Done & fully verified live** — all 11 functions produce valid outputs against a running Stirling container + real Claude API key |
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

**All P1 backend functions are done AND live-verified (2026-06-20).** 11 routes total: `merge`, `analyze`, `rotate`, `compress`, `watermark`, `redact`, `split`, `reorder`, `ocr`, `convert-to-word`, `convert-to-image`. Every one was run end-to-end against a real running Stirling PDF container (image `stirlingtools/stirling-pdf:latest`, v2.13.1) + the real Claude API key, with real multi-page PDFs — all returned `done` with **valid output files** (verified by `file`: 7-page merged PDF, a 2-file split `.zip`, real `.docx` and `.png`), all persisted to the SQLite job ledger; Claude `analyze` logged a real `$0.0009` cost.

Three real bugs were caught only by this live testing (commit `760924c`) — unit tests with fake `fetch` couldn't surface them: (1) `docker-compose.yml` used an outdated env var so Stirling demanded auth; (2) the upload Blob needed an explicit `application/pdf` content-type or convert-to-word 400'd; (3) `addWatermark` had to send `alphabet`/`customColor`/`convertPDFToImage` explicitly (Stirling doesn't apply its own documented defaults) and `opacity` is 0.0–1.0 not 0–100.

**UI: ✅ Done.** `app/pdf/page.tsx` exposes all 11 functions — a config-driven `FileOpSection` component for the 10 file-based operations (one config block each, not 10 copy-pasted sections), plus an `AnalyzeSection` with 4 instruction presets (Summarize/Q&A/Extract-as-JSON/Rewrite) on the existing analyze flow.

**P1 is fully done and proven. Next phase: P2 Image Editor.**

### How to run the PDF Manager locally
1. `docker compose up -d` (starts Stirling PDF on :8080 — first run pulls a large image, ~5 min)
2. ensure `.env.local` has a real `ANTHROPIC_API_KEY` (copy from `.env.local.example`)
3. `bun dev` → open `http://localhost:3000/pdf`
4. outputs are written to `~/OmniX/workspace/pdf/`

**Verification gaps:** none remaining for P1. (Historical note: Docker + a real API key were previously unavailable, so earlier sessions could only prove the failure path — both are now resolved and the success path is confirmed.)

---

## How to update this file

After finishing a function/task, flip its row to ✅ and add a one-line note if anything deviated. After finishing a whole phase, flip the phase table row and move the next phase's module to "current phase" with its own function checklist (copy the pattern from PRD §5 for that module).
