# Execution — Close Boas-PDF's remaining capability gaps

> Plan: `refdocs/plans/2026-07-27-boas-pdf-full-parity.md`. Each task follows the established
> Boas-PDF pattern exactly: function in `lib/boas-pdf/` (or a sibling file) → `app/api/pdf/<op>/route.ts`
> (`handleBatchConversion`/`parseUploadForm` from `lib/pdf/route-helpers.ts`) → gallery entry in
> `lib/tools/pdf.ts` → flip the status in `lib/boas-pdf/capabilities.ts` from `in_progress`/`planned`
> to `available` only once a task's **Verify** step actually passes — not when the code compiles.

## Before starting each task: don't guess the library's API

For Phases B, C, and D specifically: read the actual library's README/type definitions/source
before writing the route, the same way Stirling's field names were confirmed against source three
times over (ADR-019/020/025). A library that "should" work per its marketing copy is not the same
as one confirmed to work with a real file in this codebase.

## Phase A — pure `pdf-lib`/`pdfjs-dist` surgery, no new dependencies

### A1 — Remove images
- New function in `lib/boas-pdf/index.ts`, e.g. `removeImages(file: BoasPdfFile): Promise<Buffer>`.
- For each page: walk `page.node.Resources().lookup(PDFName.of('XObject'), PDFDict)`, identify
  entries whose `Subtype` is `/Image`, remove them from the resource dict — **and** parse the
  page's content stream to strip the corresponding `Do` operator invocations (deleting only the
  resource entry leaves a dangling reference that can break rendering in some viewers, not just
  "harmlessly do nothing").
- `app/api/pdf/remove-images/route.ts` (new), job type `pdf/remove-images`.
- Add a `lib/tools/pdf.ts` entry (category `Edit`, icon: reuse `redact` or `trim` — no new icon
  needed, pick whichever reads better next to the existing entries).
- Flip `remove-images` to `available` in `capabilities.ts` only after Verify passes.
- **Verify:** run against a PDF with mixed text+image pages; confirm images are gone, text is
  intact, and the output opens cleanly in more than one PDF viewer (a viewer that tolerates
  dangling refs can mask a real bug that a stricter one won't).

### A2 — Split by bookmarks
- New function, e.g. `splitByBookmarks(file: BoasPdfFile): Promise<Buffer>` (returns a `.zip`, same
  shape as the existing `split()`).
- Read the outline via `pdfjs-dist`'s `document.getOutline()`; resolve each top-level bookmark's
  destination to a page index (`document.getPageIndex(destRef)` or equivalent — confirm the exact
  API by reading `pdfjs-dist`'s type definitions, don't assume the same shape as `getDocument()`'s
  other methods). Use the resolved page indices as split boundaries, reusing `PDFDocument.copyPages`
  the same way the existing `split()` function already does.
- MVP scope: flat (top-level) bookmarks only, plain page destinations only — nested bookmark trees
  and named destinations are an explicit fast-follow (per the plan's risk table), not required here.
- `app/api/pdf/split-by-bookmarks/route.ts` (new), job type `pdf/split-by-bookmarks`. Gallery entry
  in `lib/tools/pdf.ts` (category `Organize`, icon: reuse `split`).
- **Verify:** run against a real PDF with top-level bookmarks (e.g. export one from a browser's
  "print to PDF" of a long doc, or any PDF with a table of contents your PDF viewer already shows in
  its sidebar); confirm the resulting `.zip` splits at the right pages, not off-by-one.

### A3 — Merge by bookmarks
- New function, e.g. `mergeByBookmarks(files: BoasPdfFile[]): Promise<Buffer>` — merges the files
  (reuse the existing merge logic) and additionally writes a top-level outline where each entry is
  the merged document's original file name, pointing at the first page of that file's page range.
- Writing an outline in `pdf-lib` has no high-level API — build the `/Outlines` dictionary and each
  `/Outline` item dictionary manually via `context.obj(...)`/`PDFDict`, and wire the catalog's
  `/Outlines` entry. Look at a working example of manual outline construction with `pdf-lib` before
  writing this from scratch — this is exactly the kind of "no documented high-level API" case ADR-025
  flagged for Compare PDF, just smaller in scope.
- `app/api/pdf/merge-by-bookmarks/route.ts` (new), job type `pdf/merge-by-bookmarks`. Gallery entry
  (category `Organize`, icon: reuse `blend`).
- **Verify:** merge 3+ files, confirm the output PDF's bookmark/outline sidebar (in any PDF viewer
  that shows one) has one entry per source file, and clicking each jumps to the right page.

## Phase B — one new pure-JS/WASM dependency each

### B1 — OCR
- Add `tesseract.js` as a dependency. **Read its actual Node.js usage docs first** — worker
  creation, language-data loading (bundled vs. downloaded-on-first-use), and how to get a
  recognized-text layer back, not just plain text (Stirling's OCR added a searchable text layer
  *on top of* the existing scanned image; confirm whether `tesseract.js` alone can produce that, or
  whether this needs to combine `tesseract.js`'s recognized text + word bounding boxes with
  `pdf-lib` to draw an invisible text layer at the right coordinates — the latter is more work than
  "call tesseract, get a PDF back").
- New function in `lib/boas-pdf/index.ts` (or a new `lib/boas-pdf/ocr.ts` sibling file, given the
  different dependency footprint), e.g. `addOcrLayer(file: BoasPdfFile): Promise<Buffer>`.
- Rewire `app/api/pdf/ocr/route.ts` from `unavailable('OCR')` to the real call.
- Flip `ocr` to `available` in `capabilities.ts`.
- **Verify:** run against a real scanned (image-only) PDF; confirm the output is selectable/
  searchable text in a real PDF viewer, not just that the function returns without throwing. Check
  the actual serverless cold-start time once deployed — this is the task most likely to need a
  longer function timeout than the trivial Phase A routes.

### B2 — Certificate signing
- Add `node-signpdf` + `node-forge` as dependencies. **Read `node-signpdf`'s actual API first** —
  confirm whether it expects a P12/PFX buffer + passphrase directly or needs `node-forge` to
  pre-process the certificate into a specific shape; confirm how it locates/creates the signature
  placeholder in the PDF (some PDF signing libraries require the placeholder to already exist in
  the document before the signing step runs).
- New function, e.g. `signWithCertificate(file: BoasPdfFile, cert: Buffer, passphrase: string): Promise<Buffer>`.
- Rewire `app/api/pdf/sign/route.ts` from `unavailable('certificate signing')` to the real call —
  this route already has UI plumbing for a certificate file + passphrase input from the pre-Boas-PDF
  Stirling implementation, so check `components/pdf/SignSection.tsx` for what fields it already
  collects before redesigning the input shape.
- Flip `certificate-sign` to `available` in `capabilities.ts`.
- **Verify:** sign a real PDF with a real (self-signed is fine) P12 certificate; confirm a PDF
  viewer that shows signature panels (e.g. Adobe Reader, or `pdfsig` from poppler-utils if
  available) recognizes a signature is present, and that `verify-signature`'s existing
  `signatureReport()` also picks it up — that route already exists and is a natural cross-check.

## Phase C — encryption (research spike required before any code)

### C0 — Spike: confirm a library that can actually encrypt/decrypt
- `pdf-lib` cannot write encryption — confirmed from its own docs/issues, not an assumption to
  re-verify, but the *replacement* library is genuinely unconfirmed. Evaluate candidates in a throwaway
  script (not a route) before committing:
  1. Search for a maintained `pdf-lib` fork or plugin with real RC4/AES-128/256 write support.
  2. `muhammara` (native addon, prebuilt binaries per platform) — if evaluated, the test **must**
     include an actual Vercel preview deployment hitting the function, not just a local Node run;
     native/prebuilt-binary packages are exactly where "works on my machine" and "works on Vercel's
     Lambda-like runtime" diverge (different glibc, architecture, or bundling behavior).
- **Gate:** do not proceed to C1/C2 until one candidate has actually encrypted a file and actually
  decrypted it back (round-trip), confirmed by opening the encrypted file in a real PDF viewer and
  seeing a password prompt.

### C1 — Password protect (encrypt)
- New function using whatever C0 confirmed, e.g. `protect(file: BoasPdfFile, password: string, ownerPassword?: string): Promise<Buffer>`.
- Rewire `app/api/pdf/protect/route.ts` from `unavailable('password protection')`.
- Flip `password-protect` to `available`.
- **Verify:** protect a real PDF; confirm it demands a password to open in a real viewer.

### C2 — Password unlock (decrypt)
- New function using the same library, e.g. `unlock(file: BoasPdfFile, password: string): Promise<Buffer>`.
- Rewire `app/api/pdf/unlock/route.ts` from `unavailable('password removal')`.
- Flip `password-unlock` to `available`.
- **Verify:** round-trip with C1's own output — protect then unlock, confirm the file opens with no
  password afterward and the content (not just the file size) matches the original.

## Phase D — PDF to image rendering (research spike required before any code)

### D0 — Spike: confirm a canvas implementation actually renders on Vercel
- Candidate: `pdfjs-dist` (already a dependency — used for `extractText`) driving a page render into
  `@napi-rs/canvas` (prebuilt binaries, no native compile step, generally the more serverless-
  friendly modern alternative to classic `node-canvas`). **This must be deployed to a real Vercel
  preview and hit live before trusting it** — this is the same class of risk as C0, a
  prebuilt-native-binary dependency behaving differently in Vercel's actual runtime than on a local
  machine.
- **Fallback if the spike fails:** do not silently ship a broken/degraded feature. Report back with
  the actual failure (bundle size limit? missing shared library? cold-start timeout?) and let the
  user decide between a lower-fidelity text-only rendering, a different rendering approach, or
  deferring the feature — matching this project's "surface it, don't silently downgrade"
  posture (CLAUDE.md's "when blocked" guidance).

### D1 — PDF to image
- New function, e.g. `pdfToImage(file: BoasPdfFile, pageNumber = 1): Promise<Buffer>` (PNG output;
  confirm from the existing gallery entry/UI copy whether multi-page → multi-image .zip is expected,
  matching the pattern every other multi-output Boas-PDF function already uses via `jszip`).
- Rewire `app/api/pdf/convert-to-image/route.ts` from `unavailable('PDF to image')`.
- Flip `pdf-to-image` to `available`.
- **Verify:** live call (not just local) against a real multi-page PDF; confirm real, correctly-
  rendered PNG output — text is legible, not garbled or blank — and check actual cold-start latency
  once deployed.

## Definition of done (this plan)

Phase A: 3 new routes, each verified against a real PDF in more than a unit test, gallery entries
added, `capabilities.ts` flipped to `available`. Phase B: 2 new routes, same bar, new dependencies
added deliberately (not silently) with their actual Node/serverless behavior confirmed. Phase C:
gated on C0's spike actually succeeding — if it doesn't, report back before writing route code, not
after. Phase D: same gate via D0. A `CHANGELOG.md` entry per phase (or one entry covering everything
if done in one sitting), `STATUS.md`'s P1 capability table updated to match `capabilities.ts`'s real
state, not left describing the pre-Boas-PDF Stirling architecture.
