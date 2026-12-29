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
| **P3** | Video Editor | ✅ **Done — backend + all P3-UI stages (A OpenCut embed, B export bridge, C MotionForge render) built AND interactively browser-verified (2026-06-22).** 5 FFmpeg ops + transcribe live-verified (ffprobe'd); Stages A/B/C driven through a real browser (Playwright MCP) end-to-end — Stage A browser test found+fixed a runtime `TooltipProvider` crash + 2 missing-asset 404s. Only `generate` remains unverified (blocked on fal account balance, not code). |
| **P3.5** | Cloud-GPU lane | 🔶 **MVP built (2026-06-24), live GPU run gated on a RunPod account** — RunPod Serverless provider (`lib/providers/runpod.ts`, `kind:'gpu'`) appended last in `generateImageChain`; pure `filterChainByForce` router helper drives the "use unrestricted" toggle; `/api/image/generate` honours `force:'gpu'`; P2 image UI has the toggle. `tsc`/build clean, 76 own-code tests pass. **Verified live** (except the GPU call itself): default path still routes to managed (`openai-gpt-image-1`, real PNG); `force:'gpu'` without config → clean failed job naming the lane; invalid `force` → 400. Live GPU image needs `RUNPOD_API_KEY` + a Serverless Flux/SDXL endpoint id (same gate as fal). Video(Wan)/face(P4) GPU entries deferred. |
| **P4** | Face / AR | 🔶 **Stages A–C built; external live verification pending** — browser AR is verified; photo swap is gated on fal balance/schema; video swap uses documented `fal-ai/pixverse/swap` with an optional RunPod FaceFusion lane, consent gate, and visible video watermark. |
| **P5** | Polish | 🔶 **Core product polish built** — `/dashboard` delivers job history, spend summaries, safe workspace downloads, and provider-chain/configuration visibility. Final browser regression and paid-service gates remain. |

---

## Visual design — OmniX Cafe (2026-07-26)

The brutalist iLovePDF×RawBlock visual system (archived at
`Design/archives/omnix-DESIGN.md`) has been replaced app-wide with the
"OmniX Cafe" editorial system (`Design/omnix-cafe/`, ADR-028). This was a
copy/CSS/data ripple, not a functional change: `app/globals.css` was
rewritten token-for-token (paper/ink/acid/ember/steel/plum/crema replacing
the old black/white/module-hue palette) while every class name stayed
stable, so no page.tsx needed structural changes. `lib/tools/*.ts` gained a
`productName` field (the counter's own flavor name for each function — e.g.
Compress → "Concentrate Shot") rendered as a small tag on tool cards;
titles/descriptions stayed literal for findability. Module accents are now
centralized in `lib/tools/types.ts` (`MODULE_ACCENT`, `MODULE_COUNTER`)
instead of being duplicated across `ToolGrid.tsx`/`ToolGallery.tsx`. PDF's
Order Button verb is now "Brew" across `FileOpSection`/`SignSection`/
`FormFillSection`/`ReorderPagesSection`. `tsc --noEmit` and `bun run build`
both pass clean. See `refdocs/plans/2026-07-26-omnix-cafe-redesign.md` and
its execution doc for the full file list.

**Not yet done:** a dedicated Consent Slip component redesign (Face module's
consent gate keeps its existing implementation/copy, just inherits the new
CSS tokens); Video/Image/Face don't yet have the same depth of bespoke
per-counter component work PDF got, since their tool pages already shared
`ToolGallery`/`ToolPageShell` and inherited the reskin "for free."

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

**Fast-follow built, unverified (2026-07-22):** all four phases of the iLovePDF feature-parity gap
(`refdocs/plans/2026-07-22-pdf-feature-parity.md` + execution doc + ADR-025) were implemented in one
pass at the user's request — code written directly against source-verified Stirling PDF fields, no
live Docker run and no new unit tests (explicitly deferred; the user will manually test in production
and flag bugs). New: `lib/stirling/client.ts` gained `addPassword`/`removePassword`/`repair`/`crop`/
`addPageNumbers`/`convertToPdfA`/`imagesToPdf`/`convertToPresentation`/`convertToExcel`/`officeToPdf`/
`convertToMarkdown`/`listFormFields`/`fillForm`. 13 new routes under `app/api/pdf/` (protect, unlock,
repair, crop, page-numbers, convert-to-pdfa, image-to-pdf, convert-to-powerpoint, convert-to-excel,
office-to-pdf, convert-to-markdown, form-fields, form-fill), all following the existing local-Stirling
FormData pattern (not the Vercel-Blob merge path). `app/pdf/page.tsx` gained gallery entries + panels
for all of these, a Translate preset on the existing Ask-Claude panel (no new backend), a bespoke
`FormFillSection`, and a bespoke `ComparePdfSection` (new `components/pdf/ComparePdf.tsx` — 100%
client-side pdf.js render + pixel-diff, no Stirling wrapper exists for Compare PDF, confirmed against
source). Added dependency: `pdfjs-dist` (worker loaded from a version-pinned CDN URL, same posture as
P4 Stage A's MediaPipe CDN-first approach). `bunx tsc --noEmit` and `bun run build` are both clean —
that's the only verification performed. **Everything above needs a real Docker Stirling container and
a real browser pass before it's trustworthy** — the ADR-025 version-drift risk (`:latest` vs. the
`main` branch these fields were verified against) and the Phase D form-fill wire-format details
(`@RequestPart` byte[] binding) are the most likely places a live test finds something to fix.

**UI architecture superseded (2026-07-25):** the single-page-with-`?tool=`-branching architecture
described above (`app/pdf/page.tsx` exposing everything via inline panels) was restructured — see
`refdocs/plans/2026-07-25-tool-pages-restructure.md` + ADR-026. All 27 PDF functions (plus Video's 10,
Image's 3, Face's 3) now live at dedicated routes (`/pdf/merge`, `/pdf/reorder`, etc.); `FileOpSection`
and friends moved to `components/pdf/*.tsx`; `app/pdf/page.tsx` is now just the gallery. Functionally
equivalent — same endpoints, same live-verification gaps noted above — plus drag-and-drop upload
everywhere and drag-to-reorder for Merge, Image-to-PDF, and Reorder Pages (page thumbnails).

**Production Stirling connectivity + Blob storage fixed, Cloud Run deploy blocked on GCP billing (2026-07-26):** a live production test found every Stirling-backed PDF tool (24 of 27) had never worked on `omnix-phi.vercel.app` — `STIRLING_PDF_URL` defaults to `localhost:8080` (unreachable from Vercel), and those routes wrote output to local disk instead of `assetStore()`, so even a successful conversion had no way back to the browser. All 24 routes now write through `assetStore()` (Blob in prod, local disk in dev, same as Merge already did); 19 of them share a new `lib/pdf/route-helpers.ts` batch helper and support multi-file upload (zipped when >1); PDF-to-Word/PowerPoint gained an "OCR first" toggle for scanned PDFs; every route's UI now shows a real download button instead of a raw path. See ADR-027, CHANGELOG 2026-07-26. `bunx tsc --noEmit` and `bun run build` are both clean. **What's still needed:** GCP billing is disabled on the `OmniX` project — Stirling PDF cannot be deployed to Cloud Run and `STIRLING_PDF_URL` cannot be set in Vercel prod until the user enables it (payment method entry, not CLI-automatable): https://console.cloud.google.com/billing/linkedaccount?project=gen-lang-client-0082139257. `OMNIX_STORAGE_MODE=blob`/`BLOB_READ_WRITE_TOKEN` were already live in Vercel production, so the storage-migration half of this fix is effective on next deploy regardless. No live Stirling conversion was run this session (Docker Desktop wasn't up locally).

**Stirling PDF (Docker/Cloud Run) fully retired — Boas-PDF is now the only PDF engine (2026-07-26, ADR-029/030).** `docker-compose.yml` and `lib/stirling/client.ts` are deleted; every PDF route now calls `lib/boas-pdf/` — pure `pdf-lib` + `pdfjs-dist` + `jszip`, in-process, zero network calls. This retires the entire Cloud Run blocker ADR-027 (2026-07-26, same day) had just introduced: no image to version-drift against, no container to deploy or keep warm, no `STIRLING_PDF_URL` to misconfigure, no GCP billing gate to wait on. `lib/boas-pdf/capabilities.ts` is now the single source of truth for what's real vs. stubbed per operation. Some operations are simplified relative to Stirling's Java/LibreOffice/Ghostscript stack — `compress` re-serializes rather than truly recompressing; `pdf-to-word`/`pdf-to-excel` extract plain text into a minimal document shell, not a layout-preserving conversion; `pdf-to-pdfa` rewrites metadata but isn't true PDF/A-conformant — flagged in ADR-029, not hidden.

**Expanded to ~40 total PDF tools reaching near-full Stirling parity (2026-07-27).** New: extract/remove/duplicate/reverse/blank/scale/multi-page-layout/split-by-size/auto-split/table-of-contents/overlay/flatten/remove-blank-pages (page ops); add-text/add-image/add-file-name/remove-annotations/sanitize/auto-rotate/desaturate/adjust-colours/scanner-effect/extract-images (content ops); convert-to-csv/convert-to-rtf (format conversion); metadata read/write, permissions report (encryption/security-filter detection), show-javascript, auto-rename, verify-signature (document inspection). `tsc --noEmit`, `bun test config lib` (92 pass — the 2 fail/2 errors are unrelated pre-existing noise from the vendored `Stirling-PDF` frontend source getting swept into the test glob), and `bun run build` are all clean; live-verified on `omnix-phi.vercel.app`.

**PDF-to-Markdown production upload fix (2026-08-09):** `/api/pdf/convert-to-markdown` previously received every selected PDF in one multipart request; multi-file batches could exceed Vercel's request-body limit and fail with HTTP 413 before the route executed. The PDF-to-Markdown page now uploads source PDFs directly to Vercel Blob under `pdf/convert-inputs/`, posts a small JSON asset-key list, converts through the existing Boas-PDF job path, and removes staged inputs after processing. `bunx tsc --noEmit` passed; focused PDF/Boas tests passed 10/10. Deployed and Ready in Vercel production as deployment `dpl_14fBPPYoSqyoUQzHxpE2FNSo6HkB`; `/pdf/pdf-markdown` returned HTTP 200 through `omnix-phi.vercel.app`.

**Deployment correction (2026-08-10):** A follow-up live inspection found the first production deployment still served the old multipart client bundle, which explains the unchanged 413 message. A cache-free forced deployment (`dpl_E5BL6Av2wgrwRKeF3Ai55tPjR495`) is now Ready and promoted to `omnix-phi.vercel.app`, with the direct-Blob PDF-to-Markdown client and routes included.

**PDF text decoding fix (2026-08-10):** Boas-PDF now supplies PDF.js with its packaged CMaps and standard-font data when extracting text in Node/Vercel. This addresses garbled output from PDFs using CID or encoded fonts. The Unicode extraction regression test passes, `bun run build` passes, and deployment `dpl_2PadVvj46RqvboKmirzYRs7dxPEv` is Ready in production. OCR remains required for image-only PDFs.

**Remaining capability gaps (`capabilities.ts`: `in_progress`/`planned`) — plan exists, not yet built:** OCR, password protect/unlock (encryption — `pdf-lib` has no write-encryption support, needs a different library), certificate signing, PDF-to-image rendering, split/merge by bookmarks, remove images. See `refdocs/plans/2026-07-27-boas-pdf-full-parity.md` + its execution doc for the phased build order (cheapest pure-`pdf-lib` surgery first, encryption/rendering last since both need an unconfirmed dependency validated via a research spike before any route code). Adjacent gaps found by the same audit but not in this plan's scope: true `pdf-to-pdfa` conformance (current `archive()` is a metadata-only stand-in) and `auto-split-scans` (blank/marker-page scan splitting, distinct from the already-available fixed-count `auto-split`).

### How to run the PDF Manager locally
1. ensure `.env.local` has a real `ANTHROPIC_API_KEY` (copy from `.env.local.example`) — no Docker, no external service needed for any PDF operation now
2. `bun dev` → open `http://localhost:3000/pdf`
3. outputs are written to `~/OmniX/workspace/pdf/` (or Blob storage in production, per `OMNIX_STORAGE_MODE`)

**Verification gaps:** the 8 capabilities listed above as `in_progress`/`planned`. Everything else is confirmed live.

---

## P2 — Image Editor (✅ done)

**Functions (backend first):**

| Function | Source | Status |
|---|---|---|
| Generate (text-to-image) | Gemini 2.5 Flash Image ("Nano Banana") → OpenAI gpt-image-1 → **Hugging Face Inference (FLUX.1-schnell)** fallback → RunPod GPU (forced/last-resort, P3.5) | ✅ Done & live-verified — `/api/image/generate`. **HF fallback live-verified 2026-06-24** (real 1024×1024 PNG via the `nscale`-routed provider, $0.003 est.) — available as an automatic fallback if Gemini/OpenAI both fail, not forced. |
| Edit (inpaint / bg-removal / object swap/remove / style transfer / prompt edit) | Same chain, image+prompt | ✅ Done & live-verified — `/api/image/edit` (one route covers all of these — same prompt-driven pattern as PDF's analyze presets) |
| Multi-image blend | Same chain, multiple source images | ⬜ Deferred fast-follow — current provider functions take a single `sourceImage`; needs generalizing to an array before this is wired up |
| Manual canvas (layers, crop, resize, filters, masks, text) | Browser (Konva), no backend | ✅ Done & live-verified — `components/image/ManualCanvas.tsx` + `/api/image/save-canvas` (local save, no provider) |

**Live-verified (2026-06-20):** Both AI routes were run against the real dev server with real prompts. Confirmed: `generate` produced a real 1024×1024 PNG (job `bb3ecaef…`, cost `$0.011`), `edit` (re-editing that same PNG with an edit instruction) produced a real 1024×1536 PNG (job `938eb7ac…`), both persisted to the SQLite job ledger with `status='done'`.

**Known gap — Gemini primary path blocked by a 0-quota free tier, not a code bug:** with `GEMINI_API_KEY` now set, every real call still falls through to the `openai-gpt-image-1` fallback. Direct invocation surfaced the actual cause: Google's free tier has a **hard 0 request/day quota** for `gemini-2.5-flash-preview-image` (`429 RESOURCE_EXHAUSTED`, `limit: 0` on `generate_content_free_tier_requests`) — image generation on this model is not available on the free tier at all, billing must be enabled on the Google AI Studio project (pay-per-use, not a subscription — consistent with CLAUDE.md's "pay-per-use only" constraint). This did usefully prove `runChain`'s fallback logic works correctly end-to-end, not just the happy path. **Action needed:** enable billing on the `OmniX` Google AI Studio project, then re-verify that `generate`/`edit` jobs report `provider: gemini-2.5-flash-image` instead of the OpenAI fallback.

**Manual canvas — live-verified (2026-06-20):** `components/image/ManualCanvas.tsx` (Konva via `react-konva`, dynamically imported with `ssr: false` since Konva touches `window` at import). Covers layers (add image/text, bring-forward/send-backward, delete), drag + resize/rotate via a `Transformer` attached to a `Group` (so transform stays in sync with drag), crop (drag a rect → Apply resets canvas size and re-origins layers), per-image filters (brightness/contrast/blur/grayscale, applied with `node.cache()`), an eraser **mask** (free-draw strokes composited `destination-out`), and editable text (double-click to edit, size/colour controls). Save renders the stage to a 2× PNG and POSTs base64 to `/api/image/save-canvas`, which writes to `~/OmniX/workspace/image/` and logs a `local-canvas` job. **Verified through the real browser (Playwright):** component mounts with no console errors, Add-Text wires selection + the text property panel, and Save produced a real **1600×1200** PNG on disk (800×600 canvas @ 2×) with a `done` job row.

**UI:** `app/image/page.tsx` now has Generate + Edit (AI) in a narrow column plus the full-width Manual Editor below. A dedicated polish pass is still a P5 concern, but every P2 function is reachable.

---

## P3 — Video Editor (✅ done — backend + all UI stages built and interactively browser-verified)

Plan: `refdocs/plans/2026-06-21-video-editor.md` · Execution: `refdocs/execution/2026-06-21-video-editor.md` · Decisions: ADR-013/014.

**Functions (backend first):**

| Function | Source | Status |
|---|---|---|
| Async job runner + poll | in-process (`lib/video/runner.ts`) | ✅ Done, unit-tested — `startJob` returns `jobId` immediately; `GET /api/video/jobs/[id]` polls. The P3 architectural core (ADR-013). |
| Trim / cut | local FFmpeg | ✅ **Live-verified** — `/api/video/trim`; output 2.07s clip (start=1,dur=2), video+audio. |
| Transcode → MP4 (H.264) | local FFmpeg | ✅ **Live-verified** — `/api/video/transcode`; valid 5.0s H.264/AAC out. |
| Extract audio (MP3) | local FFmpeg | ✅ **Live-verified** — `/api/video/extract-audio`; 5.0s audio-only MP3. |
| Concatenate clips | local FFmpeg | ✅ **Live-verified** — `/api/video/concat`; 5s+4s → 9.02s joined clip. |
| Burn-in subtitles | local FFmpeg | ✅ **Live-verified** — `/api/video/burn-subtitles` (video + .srt). |
| Auto-captions (transcribe) | OpenAI Whisper (cloud) | ✅ **Live-verified** — `/api/video/transcribe`; Whisper returned an accurate SRT from a synthesized speech clip. Reuses `OPENAI_API_KEY`. |
| Generate video (text→/image→video) | fal.ai (cloud) | 🔶 **Integration verified, blocked on fal balance** — `/api/video/generate`; key valid & request authenticated, but fal returned 403 *"Exhausted balance"*. Error propagates cleanly to a `failed` job. **Top up at fal.ai/dashboard/billing** (same pattern as P2 Gemini). |
| Timeline UI (OpenCut embed) | OpenCut classic (fork) | ✅ **P3-UI Stage A built + interactively browser-verified (2026-06-22)** — `components/video/opencut/` (the traced 643-file import closure, server-coupling-free) embedded as `/video/editor` + `/video/editor/[project_id]`, linked from `/video`. `tsc`/build clean. Browser test (Playwright MCP) drove the full loop: projects-list → create project → editor mounts → assets-panel tabs (Media/Text/etc) → add a text element → it appears as a Text track clip → select it → Properties panel populates → preview renders the text. **Found+fixed two bugs the HTTP smoke test couldn't catch** (SSR was 200 but the client render crashed): a runtime `` `Tooltip` must be used within `TooltipProvider` `` crash (port dropped OpenCut's root-layout TooltipProvider — re-added scoped to the editor route) and two missing-asset 404s (`/effects/preview.jpg`, `/fonts/font-atlas.json` — copied OpenCut's `public/effects` + `public/fonts` into OmniX). Final state: editor fully functional, **zero console errors**. |
| Export bridge (OpenCut → workspace) | `app/api/video/opencut-export` | ✅ **P3-UI Stage B built + interactively browser-verified (2026-06-22)** — `export-button.tsx`'s `handleExport` POSTs the WASM-rendered buffer to the new route, which writes it to `~/OmniX/workspace/video/opencut-export-<uuid>.<format>` and logs a `video / opencut-export` job (`provider: opencut-wasm-export`), synchronously (no `startJob`/poll — render already finished client-side; mirrors `save-canvas`). Browser's old Save-As `downloadBuffer()` is dropped on success, kept only as a fallback if the POST fails. **Browser test:** clicked Export in a real loaded project (with a text element on the timeline) → dialog (MP4/H.264, High) → Export → "Saved to: …opencut-export-….mp4" shown in-dialog → `ffprobe` confirmed a real **1920×1080, 5.0s, H.264** MP4 on disk. (Also previously curl-smoke-tested.) |
| Programmatic gen (MotionForge) | MotionForge (fork), genuine server render | ✅ **P3-UI Stage C built + browser-verified** — `/api/video/motionforge-render`; see below. Browser test: filled the `/video` MotionForge form → Render → progress → "Saved to" → `ffprobe` confirmed a 1280×720, 12-frame MP4, zero console errors. |
| Cloud-GPU (Wan) video tail | RunPod | ⬜ **P3.5** (per PRD roadmap). |

**Offline verification gate — green (2026-06-21):** `bun test` 65 pass / 0 fail (11 files incl. new `ffmpeg/client`, `video/runner`, `openai-whisper`, `fal`); `bunx tsc --noEmit` clean; `bun run build` succeeds with all 8 video routes + the `[id]` poll endpoint registered.

**Live-verification — DONE for the local lane + transcribe (2026-06-21):** ran the real dev server against generated test media. All 5 FFmpeg ops + transcribe returned `done` with **valid outputs verified by `ffprobe`** (correct durations/streams: trim 2.07s, transcode/extract/burn 5.0s, concat 9.02s; transcribe produced an accurate SRT via Whisper). Temp uploads auto-cleaned. The full path — route → async runner → fluent-ffmpeg (via `FFMPEG_PATH`, ffmpeg 8.1.1) → workspace file → job ledger → poll endpoint — is proven end-to-end. **Only `generate` remains unverified**, blocked solely on fal account balance (403 "Exhausted balance" — code/integration confirmed correct via a direct fal REST call). **Still outstanding:** P1's sign/HTML/Markdown against a live Stirling container (needs Docker up).

**P3-UI Stage A (2026-06-21/22):** Ported OpenCut classic's editor closure into `components/video/opencut/`, mounted at `/video/editor` (projects list) and `/video/editor/[project_id]` (timeline). Work: installed 26 grep-verified dependencies (skipped ~12 confirmed-unused ones, e.g. individual `@radix-ui/react-*` packages in favor of the `radix-ui` meta-package actually imported); excluded `vendor/` and `**/__tests__/**` from `tsconfig.json`'s `tsc` scope (vendor noise unrelated to the port, tests have no runner wired up); stripped OpenCut's marketing/feedback/changelog subsystem (deleted unreferenced files outright, rewrote `editor-header.tsx`/`onboarding.tsx` copy for files still reachable from the editor route) and fixed two stray `/projects` route literals left over from the entry-route-only sweep. Found and fixed two genuine API-drift bugs **inside OpenCut's own upstream source** (not introduced by the port): `IndexedDBAdapter`'s constructor/`.set()` had moved to a destructured-object signature but two legacy migration files (`runner.ts`, `v1-to-v2.ts`) still called it positionally; and `persistence.ts` imported `isShortcutKey`/`isActionWithOptionalArgs` type guards that don't exist anywhere in OpenCut's own repo at this commit (confirmed via `vendor/opencut`) — implemented both from the underlying type definitions (`actions/keybinding.ts`, `actions/types.ts`) rather than guessing. Stubbed `/api/sounds/search` (OpenCut's Freesound-backed sound library, out of scope for OmniX) to return an empty, terminal page so the sounds panel doesn't error. Result: `bunx tsc --noEmit` and `bun run build` both clean; `/video/editor` returns HTTP 200 with zero server-log errors. **Interactive browser verification — DONE (2026-06-22), and it caught what HTTP testing couldn't:** drove the editor through Playwright MCP (create project → editor mounts → assets tabs → add text element → clip on Text track → select → Properties panel populates → preview renders). The HTTP smoke test had returned 200 because **SSR succeeded**, but the *client* render crashed with `` `Tooltip` must be used within `TooltipProvider` `` (`panels/assets/tabbar.tsx`) — OpenCut's upstream root layout wrapped the app in a `TooltipProvider` that the port didn't carry over (OmniX has its own root layout). Fixed by wrapping the editor route (`app/video/editor/[project_id]/page.tsx`) in `<TooltipProvider>` (scoped, not global; nested providers in child panels are fine). Also surfaced two missing-asset 404s (`/effects/preview.jpg`, `/fonts/font-atlas.json`) — OpenCut's editor fetches these at runtime but the port stripped all of `public/`; copied `vendor/opencut/apps/web/public/{effects,fonts}` (2.4M) into OmniX's `public/`. After both fixes: editor fully functional, **zero console errors**.

**P3-UI Stage B (2026-06-22):** Bridged OpenCut's export (`components/video/opencut/export/index.ts` — a WASM render that produces an in-memory `ArrayBuffer`, entirely client-side) to OmniX's workspace/job-ledger convention. New `app/api/video/opencut-export/route.ts` follows the `save-canvas` precedent exactly (client already did the rendering; server just persists + logs `done`/`failed` synchronously — no FFmpeg, no provider call, so it doesn't go through `lib/video/runner.ts`'s async `startJob`, which exists for genuinely long work). `export-button.tsx`'s `handleExport` now POSTs the buffer as multipart `FormData` instead of immediately calling `downloadBuffer()`; on success it shows "Saved to: {path}" in the popover (same pattern as `app/video/page.tsx`'s `FileOpSection`), and only falls back to the old browser-download if the POST itself fails — so a render the WASM exporter already finished is never lost to a dead network call. `bunx tsc --noEmit` and `bun run build` both clean; curl smoke test confirmed a dummy multipart POST produces a `done` job row with a real `output_path` and the file lands in `~/OmniX/workspace/video/`. **Interactive browser verification — DONE (2026-06-22):** in a real loaded project (with a text element on the timeline), clicked Export → dialog (MP4/H.264, High quality) → Export → "Saved to: …opencut-export-….mp4" appeared in the dialog; `ffprobe` confirmed a real **1920×1080, 5.0s, H.264** MP4 on disk.

**P3-UI Stage C (2026-06-22):** Built a genuine headless-browser server-render pipeline for MotionForge (a Remotion-style React video-composition library, vendored at `vendor/motionforge`) — not just an embedded client-side preview. MotionForge's `FrameProvider` (`components/video/motionforge/core/context.tsx`, ported verbatim) freezes a composition at any `initialFrame`; a new render-target route (`app/video/motionforge-render/page.tsx`) mounts `KineticTypography` (the sole MVP effect — chosen because it's DOM/CSS, not canvas, the harder screenshot case) frozen at a controllable frame, exposing `window.__omnixSetFrame`/`window.__omnixRenderReady` so a single Playwright page can be driven frame-by-frame without a reload. **Three real bugs found only by running the actual route/build, not by isolated scripts:** (1) `chromium.launch()` hangs for the full default timeout when called from code running inside this project's Bun-hosted dev server process — the pipe-based CDP transport Playwright's launch uses isn't compatible with Bun's `child_process` implementation, confirmed by direct A/B testing (`bun run` hangs 180s on launch; the identical call via plain `node` resolves immediately). Fixed by moving the actual Playwright driving into a standalone script (`lib/motionforge/capture-script.mjs`) that `lib/motionforge/renderer.ts` spawns as a real `node` child process — Bun hosts the route, Node drives the browser. (2) Once that was fixed, the per-frame capture loop still hung on frame 0 specifically: the render page kept frame in React state and reset `frame` to `0` (its already-current initial value) on the first capture call, so React bails out of re-rendering on the no-op `setState`, and the `useEffect` that flips `__omnixRenderReady` back to `true` never reran. Fixed by tracking a monotonically increasing generation counter (`{frame, gen}`) instead of relying on frame-value equality, so the readiness effect always reruns. (3) `bun run build` (Turbopack) failed with "Module not found: Can't resolve <dynamic>" on the `spawn(...)` call — Turbopack statically traces `child_process.spawn()`'s script-path argument for serverless file-bundling and hard-errors when it can't fully resolve it; a `--webpack` fallback build was tried and rejected (breaks on OpenCut's `opencut-wasm` needing WASM experiments webpack doesn't enable by default). Fixed by obtaining `spawn` via `eval('require')('child_process').spawn` instead of a static `import`, removing the call from Turbopack's static analysis entirely (see ADR-016 for full detail on all three). New `framesToVideo()` on `lib/ffmpeg/client.ts` assembles the PNG sequence into an MP4 (unit-tested, 9/9 `bun test` pass). Wired async through `lib/video/runner.ts`'s `startJob` exactly like the FFmpeg ops (progress: 0–90% capture, 90–100% encode). **Live-verified end-to-end** via curl + `ffprobe` against the real dev server, before and after the build fix: a 5-frame job produced a 1280×720, 30fps, 0.167s MP4 (5/5 frames); a 45-frame job produced a 1.5s MP4 (45/45 frames); an 8-frame post-build-fix regression check also completed cleanly; temp frame directories were confirmed cleaned up after every job. `bunx tsc --noEmit` and `bun run build` are both clean (all 30 routes registered). UI: `MotionForgeSection` on `/video` (text input, frame-count input, progress bar, poll loop — same pattern as the other `/video` sections). **Interactive browser verification — DONE (2026-06-22):** filled the `/video` MotionForge form (text + 12 frames) → clicked Render → progress bar → "Done." + "Saved to: …motionforge-….mp4 · motionforge-playwright"; `ffprobe` confirmed a 1280×720, 30fps, 12-frame MP4, zero console errors. The other 8 MotionForge effects remain out of scope (deferred as a future data-driven registry entry, per the plan doc).

**Design notes:** Long ops are real async jobs (ADR-013) — route returns `{ jobId }` (HTTP 202), work runs in the dev-server process, progress tracked in an in-memory map and surfaced via the poll endpoint; the UI shows a progress bar. FFmpeg is wrapped behind a DI'd client (`lib/ffmpeg/client.ts`) so command construction is unit-tested without the binary. Temp uploads are staged under `~/OmniX/workspace/video/tmp/` and cleaned up after each job.

### How to run the Video Editor locally
1. Install ffmpeg (`winget install Gyan.FFmpeg`), confirm `ffmpeg -version`.
2. `.env.local`: ensure `OPENAI_API_KEY` (captions) and, for AI generation, `FAL_KEY`.
3. `bun dev` → open `http://localhost:3000/video`. Outputs land in `~/OmniX/workspace/video/`.

---

## P4 — Face / AR (Stages A–C built; paid-provider live verification pending)

Plan: `refdocs/plans/2026-06-24-p4-face-ar.md`. Execution (Stage A): `refdocs/execution/2026-06-24-p4-stage-a-browser-ar.md`.

**Functions (per PRD §5.4):**

| Function | Source | Status |
|---|---|---|
| Real-time AR filters (webcam, face mesh / landmarks) | MediaPipe `@mediapipe/tasks-vision` (FaceLandmarker), browser-only | ✅ **Stage A done & browser-verified** — `app/face/page.tsx` + `components/face/ARStage.tsx`. |
| Photo face swap | fal.ai face-swap → Cloud-GPU FaceFusion (P3.5 lane, Stage C) | 🔶 **Stage B built + unit-tested, live-gated on fal balance** — `lib/providers/fal-faceswap.ts` + `app/api/face/swap` + `FaceSwapSection` on `/face`. The consent-reminder + watermark/metadata safety boundary (ADR-007/D-10/D-15/D-16/ADR-019) is enforced **in the route**, not just the UI — a swap is refused with a 400 before any provider call unless `consent:'true'`; output is watermarked by default. |
| Video face swap | fal PixVerse Swap → Cloud-GPU FaceFusion | 🔶 **Stage C built + unit-tested; live-gated** — async `/api/face/swap-video`, a route-level consent gate, default visible FFmpeg watermark, `fal-ai/pixverse/swap` managed lane, and optional GPU-only RunPod FaceFusion lane. |
| Real-time face swap | Cloud-GPU FaceFusion (RunPod) | ⬜ **Stage C, deferred** (Phase 4+ per PRD; accepts latency). |

**P4 Stage A (2026-06-24):** Built a real-time, 100%-client-side AR experience: `components/face/ARStage.tsx` (`'use client'`, dynamically imported into `app/face/page.tsx` with `ssr:false` — same guard as P2's Konva canvas, since `getUserMedia`/WASM/canvas touch `navigator`/`window` at import) does `getUserMedia` → MediaPipe `FaceLandmarker` (`runningMode:'VIDEO'`) in a `requestAnimationFrame` loop → draws either a face-mesh overlay (tesselation + oval + eyes + lips, using `FaceLandmarker`'s static landmark-connection sets) or raw landmark dots onto a `<canvas>` positioned over the `<video>`. A `LandmarkConnection` type is declared locally since MediaPipe's own `Connection` type isn't exported from the package (caught by `tsc`). Teardown (`stop()`) cancels the RAF loop, stops all `MediaStream` tracks, and calls `FaceLandmarker.close()` — verified clean on unmount and on manual Stop, and confirmed safe to start→stop→start again (re-creates the landmarker without throwing). A visible note states the obvious-but-worth-saying truth: video never leaves the machine. **Browser-verified (Playwright MCP):** granted a fake camera device via `context.grantPermissions(['camera'])`, clicked Start → "Running." + the live face count, switched the filter dropdown with no new errors, clicked Stop → clean "Camera off." state, restarted successfully. The 1-2 console "errors" present throughout are MediaPipe/TFLite's own internal init logging (`Created TensorFlow Lite XNNPACK delegate for CPU`, GL-context/feedback-manager warnings) piped through Emscripten at `console.error`/`console.warn` level — not bugs, not visible to a real user as page errors, confirmed by reading the actual message text. `bunx tsc --noEmit` + `bun run build` clean (`/face` registers as a static route). `bun test` unaffected (no new test surface — Stage A has no server-side logic to unit-test; the safety-boundary and provider tests arrive with Stage B). **Known limitation:** the headless test browser exposes a synthetic/no-signal camera, so "faces detected: 0" is the expected, correct result for this verification — it proves the camera→WASM→render pipeline runs end-to-end, not that landmark detection finds a face in this specific test environment (a real webcam with a real face would show non-zero counts, by the same code path).

**Design notes:** Stage A intentionally has zero server-side surface (no route, no job, no provider) — it's the literal "browser tier" from PRD §4.1, included here precisely because it needs none of OmniX's backend machinery.

**P4 Stage B (2026-06-24):** Built the photo face-swap backend and — critically — made the P4 safety boundary (ADR-007/D-10/D-15/D-16, see ADR-019) real code rather than a doc constraint. `lib/face/watermark.ts` (`applyWatermark`, fully unit-tested with **no network** — generates its own synthetic test images via `sharp`) draws a real, visible bottom-right text watermark via an SVG composite plus an EXIF `ImageDescription` tag noting AI-generated content; 5 tests confirm dimensions are preserved, the watermark region actually changes (pixel-diffed), a far corner is visually unaffected (within compositing rounding noise), and the EXIF tag is present with both default and custom text. `lib/providers/fal-faceswap.ts` (`createFalSwapFace`) follows the established DI-factory pattern — uploads both images via `fal.storage.upload`, calls `fal-ai/face-swap`, expects `{ image: { url } }` — 4 tests pass against a fake client. **The exact fal schema is ASSUMED, not verified** (see ADR-019): research found no live primary-source docs for `fal-ai/face-swap`'s current input fields, and the PRD's originally-cited fallback (`easel-ai/advanced-face-swap`) is now confirmed **deprecated**. `app/api/face/swap/route.ts` enforces the boundary **before any provider call**: refuses with a 400 unless `consent:'true'`; watermarks the output by default (opt-out via `watermark:'false'`, not opt-in). New `FaceSwapSection` on `/face` (two file inputs, a highlighted consent checkbox with the actual reminder text, a watermark toggle defaulted on, submit disabled until consent is checked). **Live-verified the consent gate itself** against the real dev server: missing/`false` consent → clean 400 with the consent message, *before* touching fal; `consent:'true'` → correctly reaches the real, authenticated fal API and gets `Forbidden` — the same known "exhausted balance" gate as `generateVideo` (see [[deferred-api-key-integrations]]), proving the gate logic is right even though the actual swap call is unverified pending account funding *and* schema confirmation. `bunx tsc --noEmit` + `bun run build` clean (`/api/face/swap` + `/face` registered); `bun test` → 89/89 pass (9 new: 5 watermark + 4 provider).

**P4 Stage C + P5 (2026-07-21):** `POST /api/face/swap-video` is an async shared-ledger job with two ordered lanes: managed `fal-ai/pixverse/swap` (current documented `video_url` + `image_url` schema) then the optional `runpod-facefusion` GPU worker. The route refuses missing consent before uploads, defaults to a visible `AI-GENERATED` FFmpeg `drawtext` watermark, and supports GPU-only selection; its UI polls generic `/api/jobs/[id]`. The FaceFusion worker contract is intentionally isolated in `lib/providers/runpod-face.ts`: input image/video base64 + MIME fields; output `video_url` or `video_base64`. It needs `RUNPOD_FACE_ENDPOINT_ID` and a user-deployed worker. P5 adds `/dashboard`, backed directly by the SQLite jobs ledger: spend totals by module/provider, job status/error history, provider-chain order/configuration indicators (no secret values), and a job-id-based output download endpoint that refuses paths outside the OmniX workspace. Unit/type/build checks are green (97 own-code tests); paid-service and FFmpeg live output checks remain external gates.

### How to run Face / AR locally
1. `bun dev` → open `http://localhost:3000/face`, click "Start camera", allow camera access in the browser prompt. (Stage A: no API keys, no Docker, no GPU needed — 100% local/client-side.)
2. Face swap (Stage B) needs `FAL_KEY` in `.env.local` and a funded fal account (currently gated — see [[deferred-api-key-integrations]]).

## How to update this file

After finishing a function/task, flip its row to ✅ and add a one-line note if anything deviated. After finishing a whole phase, flip the phase table row and move the next phase's module to "current phase" with its own function checklist (copy the pattern from PRD §5 for that module).
