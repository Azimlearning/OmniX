# Plan — PDF Manager feature parity with iLovePDF

> Fast-follow to P1 (PDF Manager, PRD §5.1), triggered by a direct feature comparison against the
> iLovePDF mockup (`Design/OmniX Mockup.html`). Extends the PDF module's scope rather than reopening
> P1's phase status — P1 stays "done" for its original 14 functions; this plan tracks the delta found
> by benchmarking against a mature commercial competitor.

## Why this exists

PRD §5.1's local-Stirling function list (`refdocs/OmniX-PRD.md:158`) was scoped from the original
source research, not from a feature-by-feature competitor audit. Comparing OmniX's 14 PDF functions
against iLovePDF's full toolset surfaced real capability gaps — not just UI gaps — that were never
deliberately deferred (unlike batch pipelines, which STATUS.md already documents as an intentional
deferral). This plan closes that gap where it's cheap, and explicitly scopes out what isn't.

## Interaction with the in-flight Vercel migration

CHANGELOG.md's 2026-07-22 entries show the hosted app is mid-migration (ADR-022/023): only `merge` has
been ported to a serverless-safe `pdf-lib` implementation so far, and every other Stirling-dependent
PDF function is currently **explicitly unavailable in the hosted app** pending the planned Cloud Run
Stirling worker. This plan's new endpoints all depend on Stirling, so they land the same way the
existing 13 non-merge PDF functions currently sit: fully buildable and usable in local dev now, but
gated on that Cloud Run worker for the hosted deployment. Build against local Docker Stirling first;
don't block this plan on the migration finishing.

## What's already covered (no work needed)

Merge, Split, Compress, Reorder (iLovePDF's "Organize"), OCR, Rotate, Watermark, Redact, PDF→Word,
PDF→JPG, HTML→PDF, Sign, and Summarize/Q&A/Extract/Rewrite (which together exceed iLovePDF's single
"AI Summarizer"). See STATUS.md's P1 table for the existing 14.

## Architecture: this is "more thin wrappers," not a new integration

`lib/stirling/client.ts` already has a proven `postMultipart` pattern (see `createStirlingClient`),
and OmniX already runs Stirling PDF locally via `docker-compose.yml`. Every gap below except Compare
PDF maps to an existing Stirling PDF REST endpoint — same shape as the 14 functions already built.

**Endpoints were confirmed against the live `Stirling-Tools/Stirling-PDF` GitHub source (`main`
branch) on 2026-07-22**, following this project's established practice (ADR-019/020) of not guessing
field names — Stirling has repeatedly shipped required fields with no working default (the
watermark/cert-sign NPE bugs from P1's live-verification pass are the cautionary precedent).

**Open risk, flagged not resolved:** `docker-compose.yml` pins `stirlingtools/stirling-pdf:latest`
(a floating tag). The `main` branch inspected here has restructured significantly since the
`v2.13.1` OmniX last live-verified against (2026-06-20) — controller packages moved from
`stirling-pdf/src/main/java/...` to `app/core/src/main/java/...`, and the repo now contains
proprietary/SaaS-tier modules alongside the OSS core. **ASSUMED:** the paths and field names below
match whatever `:latest` currently resolves to. This must be reconfirmed the moment `docker compose up`
is run against a real container — treat every endpoint below the same way ADR-019 treated the
`fal-ai/face-swap` schema: correct in the client mapping only if wrong, not a sign the plan is broken.

## Gaps and endpoints (verified against source, 2026-07-22)

| iLovePDF feature | Stirling endpoint | Key fields (from source) | Notes |
|---|---|---|---|
| Protect PDF | `POST /api/v1/security/add-password` | `fileInput`, `password`, `ownerPassword`, `keyLength` (int), 8 `prevent*` booleans (Assembly/ExtractContent/ExtractForAccessibility/FillInForm/Modify/ModifyAnnotations/Printing/PrintingFaithful) | `AddPasswordRequest` |
| Unlock PDF | `POST /api/v1/security/remove-password` | `fileInput`, `password` | `PDFPasswordRequest` |
| PDF to PDF/A | `POST /api/v1/convert/pdf/pdfa` | `fileInput`, `outputFormat` ("pdfa"/"pdfa-1"/… or "pdfx…"), `strict` (bool) | `PdfToPdfARequest`; Ghostscript preferred, PDFBox/LibreOffice fallback |
| JPG to PDF | `POST /api/v1/convert/img/pdf` | `fileInput` (array — multi-file), `fitOption` (default `fillPage`), `colorType` (default `color`), `autoRotate` (bool) | `ConvertToPdfRequest` |
| Page numbers | `POST /api/v1/misc/add-page-numbers` | `fileInput`, `customMargin`, `position` (1-9 grid), `startingNumber`, `pagesToNumber`, `customText`, `zeroPad`, `fontSize`, `fontType`, `fontColor` | `AddPageNumbersRequest` |
| Crop PDF | `POST /api/v1/general/crop` | `fileInput`, either `x`/`y`/`width`/`height` or `autoCrop` (bool) for whitespace auto-detect | `CropPdfForm` |
| Repair PDF | `POST /api/v1/misc/repair` | `fileInput` only | `PDFFile`; Ghostscript → qpdf → PDFBox fallback chain server-side |
| PDF to PowerPoint | `POST /api/v1/convert/pdf/presentation` | `fileInput`, `outputFormat` (e.g. `pptx`) | `PdfToPresentationRequest`; LibreOffice-backed |
| PDF to Excel | `POST /api/v1/convert/pdf/xlsx` | `fileInput`, `pageNumbers` | `PDFWithPageNums`; **table extraction via Tabula, not a generic export** — only pulls tabular data per page, one sheet per table. Set expectations accordingly (not a full-fidelity converter like Word). |
| Word/PPT/Excel to PDF | `POST /api/v1/convert/file/pdf` | `fileInput` (any office file; extension-validated) | `GeneralFile`; LibreOffice-backed, one endpoint for all office formats in |
| PDF to Markdown | `POST /api/v1/convert/pdf/markdown` | `fileInput` only | `PDFFile`; returns raw `text/markdown` bytes |
| Translate PDF | *(no dedicated Stirling endpoint)* | — | Reuses OmniX's existing `/api/pdf/analyze` (Claude) with a new instruction preset — same "no new backend" pattern as Q&A/Extract/Rewrite |
| PDF Forms (fill) | `POST /api/v1/form/fill` | `file` (⚠️ **not** `fileInput` — this controller is a plain `@RestController`, not the `AutoJobPostMapping` convention every other endpoint uses), `data` (JSON string of field→value pairs) | Also has `/fields`, `/fields-with-coordinates`, `/modify-fields`, `/delete-fields` on the same controller if field *creation* (not just filling) is wanted later |
| Compare PDF | *(none — client-side only)* | — | iLovePDF's own upstream, Stirling's own newer React frontend (`frontend/editor/src/core/components/tools/compare/`) implements this as a **browser-side** pixel/text diff, not a REST call. OmniX would need to build this itself (e.g. render both PDFs via pdf.js to canvases and diff), not wrap an endpoint. |

## Explicitly out of scope

- **Scan to PDF** — needs a mobile companion app/camera capture flow; no analogous OmniX surface.
- **"Create a workflow"** — this is iLovePDF's chain-builder UI; already covered by OmniX's
  deliberately-deferred **batch pipelines** (STATUS.md, P1 table) — same reasoning applies (Stirling's
  pipeline controller has known reliability issues per that entry).
- **General freehand PDF annotation editor** ("Edit PDF" in iLovePDF — draw shapes, add text boxes,
  freehand ink) — distinct from OmniX's existing redact/watermark. This is a real UI investment
  (closer to P2's Konva canvas than a thin API wrapper) and belongs in its own plan if wanted, not
  bundled into this endpoint-wiring pass.

## Phased build order

Ordered cheapest/most-isolated first, matching the "wire one thing green end-to-end" build philosophy.

**Phase A — password + document hygiene** (all trivial `postMultipart` additions, no new UI patterns):
Protect PDF, Unlock PDF, Repair PDF, Crop PDF, Page numbers, PDF→PDF/A.

**Phase B — format round-trip** (same pattern, but LibreOffice-backed so slower/heavier — flag
`resourceWeight = LARGE` from source as a hint these may need longer client timeouts):
JPG→PDF, PDF→PowerPoint, PDF→Excel (with the Tabula caveat surfaced in the UI), Office→PDF.

**Phase C — Claude-instruction variant + trivial new convert** (near-zero new backend):
Translate PDF (new `analyze` instruction preset, same route), PDF→Markdown (new thin wrapper).

**Phase D — real UI investment, do only if still wanted after A-C**:
PDF Forms fill (needs a field-name/value editor UI, not just a file picker — plus the `file`-vs-`fileInput`
field-name inconsistency to handle carefully), Compare PDF (client-side diff, no Stirling wrapper to
lean on — closer to a P2-style canvas feature than a P1-style route).

## Risks / watch-items

| Risk | Handling |
|---|---|
| `:latest` may not match the `main` branch inspected here | Re-run a live smoke test against the actual running container for each new endpoint before trusting field names, same as every prior Stirling function in P1. |
| LibreOffice-backed converters (Phase B) are slow/heavy and can fail silently on complex documents | Treat as `LARGE_WEIGHT` per source hints; add clear job-failure messaging rather than assuming success. |
| PDF→Excel undersells itself if users expect Word-level fidelity | Surface the Tabula table-extraction caveat in the UI copy, not just in this doc. |
| Form-fill's `file` field-name inconsistency causes a silent 400 like the P1 watermark/cert-sign NPEs | Call it out explicitly in the execution doc's task for Phase D; don't copy-paste the `fileInput` convention blindly. |
| Compare PDF has no backend precedent in this codebase | Scope Phase D's compare work as its own small design pass (rendering strategy, diff algorithm) before writing code — don't start typing routes. |
