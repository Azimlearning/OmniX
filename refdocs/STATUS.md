# OmniX — Build Status

> **Read this first to know where we are.** Updated at the end of every build session. Phases and scope come from `refdocs/OmniX-PRD.md` §9. Don't reorder phases without updating this file and saying why (CLAUDE.md "keep docs current").

**Build philosophy (confirmed):** function first, UI last, within each module. Wire one backend operation end-to-end (route → job → provider → result) before touching its UI; do one UI pass once a module's functions are done. Never start the next module until the current one is green end-to-end.

---

## Phase checklist

| Phase | Module | Status |
|---|---|---|
| **P0** | Foundation (Next.js shell, SQLite job model, provider router, Docker Compose) | ✅ Done |
| **P1** | PDF Manager | ✅ **Done** — 14 functions built; 11 are live-verified, 3 new ones (sign, convert-from-HTML, convert-from-Markdown) are unit-tested + `tsc`-clean but not yet live-verified (Docker was unstable this session) |
| **P2** | Image Editor | ✅ **Done** — AI generate/edit live-verified; manual canvas (Konva: layers, crop, resize/rotate, filters, eraser mask, text) built & live-verified through the browser. Multi-image blend remains a deferred fast-follow. |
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
| Sign (digital certificate) | Stirling PDF (local) | ✅ Done, unit-tested, not yet live-verified — `/api/pdf/sign` (`cert-sign`; supports PKCS12/PFX/JKS/PEM/SERVER) |
| Convert HTML → PDF | Stirling PDF (local) | ✅ Done, unit-tested, not yet live-verified — `/api/pdf/convert-from-html` |
| Convert Markdown → PDF | Stirling PDF (local) | ✅ Done, unit-tested, not yet live-verified — `/api/pdf/convert-from-markdown` |
| Batch pipelines (chain multiple operations) | Stirling PDF (local) | ⬜ **Deliberately deferred** — every individual operation already has its own working endpoint, so chaining is a convenience feature, not a capability gap. Stirling's pipeline controller also has two real reliability concerns found during research: it swallows internal exceptions and returns an empty 200 instead of an error, and its JSON request shape needs one more field-name check (`operations` vs `pipeline`) against `PipelineConfig.java` before it could be wired up safely. Not worth the risk for a single-user tool right now. |

> Endpoint details for the Stirling operations above were researched and source-cited against the live `Stirling-Tools/Stirling-PDF` GitHub source — see `refdocs/execution/2026-06-19-pdf-manager-functions.md` for the original 8, and the 2026-06-20 changelog entry for sign/HTML/Markdown.

**11 of 14 backend functions are live-verified (2026-06-20).** `merge`, `analyze`, `rotate`, `compress`, `watermark`, `redact`, `split`, `reorder`, `ocr`, `convert-to-word`, `convert-to-image` were run end-to-end against a real running Stirling PDF container (image `stirlingtools/stirling-pdf:latest`, v2.13.1) + the real Claude API key, with real multi-page PDFs — all returned `done` with **valid output files** (verified by `file`: 7-page merged PDF, a 2-file split `.zip`, real `.docx` and `.png`), all persisted to the SQLite job ledger; Claude `analyze` logged a real `$0.0009` cost.

Three real bugs were caught only by this live testing (commit `760924c`) — unit tests with fake `fetch` couldn't surface them: (1) `docker-compose.yml` used an outdated env var so Stirling demanded auth; (2) the upload Blob needed an explicit `application/pdf` content-type or convert-to-word 400'd; (3) `addWatermark` had to send `alphabet`/`customColor`/`convertPDFToImage` explicitly (Stirling doesn't apply its own documented defaults) and `opacity` is 0.0–1.0 not 0–100.

**3 newer functions (sign, convert-from-HTML, convert-from-Markdown) are not yet live-verified** — added 2026-06-20 after re-auditing P1 against PRD §5.1 and finding these (plus batch pipelines) were specified but never built, despite this file previously saying P1 was "fully done." Docker Desktop crashed mid-session (`Error response from daemon: Docker Desktop is unable to start`) before the live check could run. Given the watermark/cert-sign pattern of Stirling not applying its own documented field defaults, treat these three as **likely to need one more live-debugging pass**, not as proven.

**UI: ✅ Done.** `app/pdf/page.tsx` exposes all 13 functions with a backend route (everything except the deferred pipeline) — a config-driven `FileOpSection` component for file-based operations (one config block each, not copy-pasted sections), a dedicated `SignSection` for the cert-type-dependent file/field logic, and an `AnalyzeSection` with 4 instruction presets (Summarize/Q&A/Extract-as-JSON/Rewrite) on the existing analyze flow.

**P1 is functionally complete; live-verification of the 3 newest functions is the one open item.** Next phase: P2 Image Editor (manual canvas).

### How to run the PDF Manager locally
1. `docker compose up -d` (starts Stirling PDF on :8080 — first run pulls a large image, ~5 min)
2. ensure `.env.local` has a real `ANTHROPIC_API_KEY` (copy from `.env.local.example`)
3. `bun dev` → open `http://localhost:3000/pdf`
4. outputs are written to `~/OmniX/workspace/pdf/`

**Verification gaps:** sign / convert-from-HTML / convert-from-Markdown need a live pass once Docker is stable (see above). Everything else is confirmed.

---

## P2 — Image Editor (✅ done)

**Functions (backend first):**

| Function | Source | Status |
|---|---|---|
| Generate (text-to-image) | Gemini 2.5 Flash Image ("Nano Banana") → OpenAI gpt-image-1 fallback | ✅ Done & live-verified — `/api/image/generate` |
| Edit (inpaint / bg-removal / object swap/remove / style transfer / prompt edit) | Same chain, image+prompt | ✅ Done & live-verified — `/api/image/edit` (one route covers all of these — same prompt-driven pattern as PDF's analyze presets) |
| Multi-image blend | Same chain, multiple source images | ⬜ Deferred fast-follow — current provider functions take a single `sourceImage`; needs generalizing to an array before this is wired up |
| Manual canvas (layers, crop, resize, filters, masks, text) | Browser (Konva), no backend | ✅ Done & live-verified — `components/image/ManualCanvas.tsx` + `/api/image/save-canvas` (local save, no provider) |

**Live-verified (2026-06-20):** Both AI routes were run against the real dev server with real prompts. Confirmed: `generate` produced a real 1024×1024 PNG (job `bb3ecaef…`, cost `$0.011`), `edit` (re-editing that same PNG with an edit instruction) produced a real 1024×1536 PNG (job `938eb7ac…`), both persisted to the SQLite job ledger with `status='done'`.

**Known gap — Gemini primary path blocked by a 0-quota free tier, not a code bug:** with `GEMINI_API_KEY` now set, every real call still falls through to the `openai-gpt-image-1` fallback. Direct invocation surfaced the actual cause: Google's free tier has a **hard 0 request/day quota** for `gemini-2.5-flash-preview-image` (`429 RESOURCE_EXHAUSTED`, `limit: 0` on `generate_content_free_tier_requests`) — image generation on this model is not available on the free tier at all, billing must be enabled on the Google AI Studio project (pay-per-use, not a subscription — consistent with CLAUDE.md's "pay-per-use only" constraint). This did usefully prove `runChain`'s fallback logic works correctly end-to-end, not just the happy path. **Action needed:** enable billing on the `OmniX` Google AI Studio project, then re-verify that `generate`/`edit` jobs report `provider: gemini-2.5-flash-image` instead of the OpenAI fallback.

**Manual canvas — live-verified (2026-06-20):** `components/image/ManualCanvas.tsx` (Konva via `react-konva`, dynamically imported with `ssr: false` since Konva touches `window` at import). Covers layers (add image/text, bring-forward/send-backward, delete), drag + resize/rotate via a `Transformer` attached to a `Group` (so transform stays in sync with drag), crop (drag a rect → Apply resets canvas size and re-origins layers), per-image filters (brightness/contrast/blur/grayscale, applied with `node.cache()`), an eraser **mask** (free-draw strokes composited `destination-out`), and editable text (double-click to edit, size/colour controls). Save renders the stage to a 2× PNG and POSTs base64 to `/api/image/save-canvas`, which writes to `~/OmniX/workspace/image/` and logs a `local-canvas` job. **Verified through the real browser (Playwright):** component mounts with no console errors, Add-Text wires selection + the text property panel, and Save produced a real **1600×1200** PNG on disk (800×600 canvas @ 2×) with a `done` job row.

**UI:** `app/image/page.tsx` now has Generate + Edit (AI) in a narrow column plus the full-width Manual Editor below. A dedicated polish pass is still a P5 concern, but every P2 function is reachable.

## How to update this file

After finishing a function/task, flip its row to ✅ and add a one-line note if anything deviated. After finishing a whole phase, flip the phase table row and move the next phase's module to "current phase" with its own function checklist (copy the pattern from PRD §5 for that module).
