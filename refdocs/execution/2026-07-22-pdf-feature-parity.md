# Execution — PDF Manager feature parity with iLovePDF

> Plan: `refdocs/plans/2026-07-22-pdf-feature-parity.md`. Each task follows the P1 pattern exactly:
> `lib/stirling/client.ts` method → `app/api/pdf/<op>/route.ts` (job + Stirling call + workspace
> write, copy `watermark/route.ts`'s shape) → `FileOpSection` entry on `app/pdf/page.tsx`. Every task
> ends with a **live** Stirling call against the real container, not just a unit test with a fake
> fetch — P1's history (watermark/cert-sign NPEs from unstated required fields) is the reason why.

## Before starting: reconfirm the endpoint

For **every** task below: `docker compose up -d`, then hit the endpoint once with `curl`/Postman using
only the fields listed, and read the actual response. If Stirling 400s/500s on a field assumed to have
a default, that's the same class of bug P1 already hit twice — fix the client call, not the plan.

## Phase A — password + document hygiene

### A1 — Protect PDF (`add-password`)
- `lib/stirling/client.ts`: add `addPassword(file, opts)` → `POST /api/v1/security/add-password`.
  Start with just `password` + `ownerPassword` exposed; hardcode the 8 `prevent*` booleans to `false`
  and `keyLength` to `256` for the MVP (mirrors the P1 cert-sign precedent of hardcoding the
  rarely-needed knobs and only exposing what a single user actually wants).
- `app/api/pdf/protect/route.ts`, job type `pdf/protect`.
- UI: needs a password **text input**, not just a file — `FileOpSection` may need a small prop
  extension (an optional extra text field) rather than a bespoke section; check whether `watermark`'s
  section already has this pattern (it takes `watermarkText`) before adding a new one.
- **Verify:** live call produces a PDF that fails to open without the password (spot-check with any
  PDF viewer, or `pdftk <file> input_pw <password> dump_data` style check).

### A2 — Unlock PDF (`remove-password`)
- `removePassword(file, password)` → `POST /api/v1/security/remove-password`.
- `app/api/pdf/unlock/route.ts`, job type `pdf/unlock`. Needs the existing password as input.
- **Verify:** round-trip with A1's output — protect then unlock, confirm the file opens without a
  password afterward.

### A3 — Repair PDF (`repair`)
- `repair(file)` → `POST /api/v1/misc/repair`. No extra fields — the simplest task in this plan.
- `app/api/pdf/repair/route.ts`, job type `pdf/repair`.
- **Verify:** run against a deliberately-corrupted or truncated PDF (truncate a valid file with `head -c`)
  and confirm the output opens cleanly.

### A4 — Crop PDF (`crop`)
- `crop(file, opts)` → `POST /api/v1/general/crop`. MVP: expose only `autoCrop: true` (whitespace
  auto-detect) first — it needs no coordinate UI. Manual `x`/`y`/`width`/`height` cropping is a fast
  follow once there's a page-preview UI to pick coordinates from (there isn't one yet in `/pdf`).
- `app/api/pdf/crop/route.ts`, job type `pdf/crop`.
- **Verify:** live call on a PDF with visible margins; confirm output page size shrank.

### A5 — Page numbers (`add-page-numbers`)
- `addPageNumbers(file, opts)` → `POST /api/v1/misc/add-page-numbers`. Confirm live whether omitted
  fields (`customMargin`, `fontType`, `fontColor`, `zeroPad`) need explicit defaults the way
  watermark/cert-sign did — **do not assume Stirling's schema defaults apply**; send them explicitly
  if a bare 400/500 shows up. Expose `position` (1-9 grid) and `startingNumber` as the only user-facing
  fields for the MVP.
- `app/api/pdf/page-numbers/route.ts`, job type `pdf/page-numbers`.
- **Verify:** live call; open the output and visually confirm numbers appear in the chosen position.

### A6 — PDF to PDF/A (`pdf/pdfa`)
- `convertToPdfA(file, outputFormat)` → `POST /api/v1/convert/pdf/pdfa`. Expose `outputFormat` as a
  fixed `"pdfa"` for MVP (skip the PDF/X branch — different use case, not in iLovePDF's tool either).
- `app/api/pdf/convert-to-pdfa/route.ts`, job type `pdf/convert-to-pdfa`.
- **Verify:** live call; confirm output has PDF/A metadata (e.g. via `exiftool` or `pdfinfo`).

## Phase B — format round-trip (LibreOffice-backed, `resourceWeight = LARGE` per source)

### B1 — JPG to PDF (`img/pdf`)
- `imagesToPdf(files, opts)` → `POST /api/v1/convert/img/pdf`. Note `fileInput` is an **array** here
  (multi-image), unlike every other Stirling call OmniX has wrapped so far — `postMultipart` may need
  a small extension to append multiple files under the same field name, or a dedicated helper.
  Defaults confirmed from source: `fitOption: 'fillPage'`, `colorType: 'color'`, `autoRotate: false`.
- `app/api/pdf/image-to-pdf/route.ts`, job type `pdf/image-to-pdf`.
- **Verify:** live call with 2+ JPGs; confirm a multi-page PDF comes back in the right order.

### B2 — PDF to PowerPoint (`pdf/presentation`)
- `convertToPresentation(file)` → `POST /api/v1/convert/pdf/presentation`, `outputFormat: 'pptx'`.
- `app/api/pdf/convert-to-powerpoint/route.ts`, job type `pdf/convert-to-powerpoint`.
- **Verify:** live call; confirm output is a real `.pptx` (`file` command / opens in PowerPoint/LibreOffice).
- **Watch-item:** `LARGE_WEIGHT` in source — give this a longer client-side timeout than the trivial
  Phase A calls, same caution as `convert-to-word` needed explicit content-type.

### B3 — PDF to Excel (`pdf/xlsx`)
- `convertToExcel(file, pageNumbers)` → `POST /api/v1/convert/pdf/xlsx`. This is **table extraction**
  (Tabula), not a generic converter — set that expectation in the UI copy (`outputHint` prop already
  used elsewhere on `FileOpSection` for exactly this kind of caveat, e.g. "Output is a .docx file.").
- `app/api/pdf/convert-to-excel/route.ts`, job type `pdf/convert-to-excel`.
- **Verify:** live call on a PDF that actually has a table; confirm the `.xlsx` has real cell data, not
  an empty sheet (a PDF with no tabular structure is expected to produce a near-empty result — don't
  treat that as a bug).

### B4 — Office to PDF (`file/pdf`)
- `officeToPdf(file)` → `POST /api/v1/convert/file/pdf`. Accepts Word/Excel/PowerPoint (and more) —
  one endpoint covers what iLovePDF splits into three tools. Source validates by file extension, so
  the upload filename must keep its real extension (same "content-type/filename matters" lesson as
  `convert-to-word`).
- `app/api/pdf/office-to-pdf/route.ts`, job type `pdf/office-to-pdf`.
- **Verify:** live call with a real `.docx`, `.xlsx`, and `.pptx`; confirm each produces a valid PDF.

## Phase C — Claude variant + trivial convert

### C1 — Translate PDF
- **No new provider/route.** Add a 5th instruction preset to the existing `AnalyzeSection` on
  `app/pdf/page.tsx` (alongside Summarize/Q&A/Extract/Rewrite), reusing `/api/pdf/analyze`. Prompt
  needs a target-language input (a simple text field, e.g. "Translate to: ___").
- **Verify:** live call against the real Claude key; spot-check the output is actually translated and
  a real cost was logged (same bar P1 used for `analyze`'s $0.0009 log-check).

### C2 — PDF to Markdown (`pdf/markdown`)
- `convertToMarkdown(file)` → `POST /api/v1/convert/pdf/markdown`. Simplest Phase C task — `fileInput`
  only, returns raw `text/markdown` bytes (not a PDF — the route's content-type handling needs to
  differ from the PDF-output routes, closer to how `convert-to-word`/`convert-to-image` already handle
  non-PDF output).
- `app/api/pdf/convert-to-markdown/route.ts`, job type `pdf/convert-to-markdown`.
- **Verify:** live call; confirm the `.md` output is readable and roughly matches the source PDF's text.

## Phase D — do only if still wanted after A-C (bigger design surface)

### D1 — PDF Forms (fill)
- **Before writing code:** confirm live whether `POST /api/v1/form/fill` really uses `@RequestParam("file")`
  instead of the `fileInput` convention every other endpoint in this plan uses — source shows this
  controller is a plain `@RestController`, not built on the same `@ModelAttribute` request-DTO pattern.
  Sending `fileInput` here would silently 400 exactly like the P1 gotchas this plan keeps citing.
- Needs a real design pass: how does the user see/pick which fields exist before filling them?
  (`/fields` and `/fields-with-coordinates` on the same controller can enumerate them first.) This is
  a small UI flow, not a single-file-in/file-out operation like everything else in this plan — don't
  start on route code until that flow is sketched.

### D2 — Compare PDF
- No Stirling endpoint to lean on (confirmed — it's Stirling's own frontend doing client-side diffing).
  Needs its own design pass: likely pdf.js rendering both PDFs to canvases + a pixel or text diff,
  closer in shape to P2's Konva canvas work than to any P1 route. Scope this as its own plan/execution
  pair if picked up — don't bolt it onto this doc's task list once design work starts.

## Definition of done (this plan)

Phase A-C: 10 new routes, each live-verified against a real Stirling container with real input files
(not just unit tests with a fake `fetch`), each wired into `/pdf`'s `FileOpSection` list, `STATUS.md`'s
P1 table extended with the new functions, a `CHANGELOG.md` entry per phase (or one entry covering all
of A-C if done in one sitting). Phase D is explicitly optional follow-up, not required for "done."
