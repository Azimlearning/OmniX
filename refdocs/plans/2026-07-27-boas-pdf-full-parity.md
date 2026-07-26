# Plan — Close Boas-PDF's remaining capability gaps to reach full Stirling parity

> Fast-follow to the Stirling→Boas-PDF migration (ADR-029) and the ~30-tool expansion batch
> (CHANGELOG 2026-07-27). Boas-PDF (`lib/boas-pdf/`) is now the only PDF engine — no Docker, no
> Cloud Run, in-process on Vercel. This plan closes the last capability gaps it explicitly stubs
> as unavailable, per `lib/boas-pdf/capabilities.ts`'s own `in_progress`/`planned` markers.

## Why this exists

`lib/boas-pdf/capabilities.ts` is a self-reported capability map — every operation either
`available`, `in_progress`, or `planned`. Six operations are not implemented, and the routes that
front them call `unavailable(...)` explicitly (see `lib/boas-pdf/index.ts`'s `BoasCapabilityError`)
rather than silently no-oping or producing a wrong result. That honesty is exactly ADR-030's point —
this plan is what turns those honest stubs into real implementations.

## What's already covered (no work needed)

Merge, split, rotate, reorder, reverse/extract/remove/duplicate pages, crop, watermark, page
numbers, form fill/fields, HTML/Markdown/image/office → PDF, PDF → Word/Excel/PowerPoint/Markdown/
CSV/RTF, metadata read/write, remove-annotations, overlay, multi-page-layout, scale-pages,
table-of-contents, auto-rename, auto-rotate, extract-images, remove-blank-pages, split-by-size,
auto-split, add-image/text/blank-pages/file-name, flatten, redact, sanitize, adjust-colours,
desaturate, scanner-effect, certificate-verify (signature *reporting*, not signing). All backed by
`pdf-lib` + `pdfjs-dist` + `jszip`, all in-process, all live on `omnix-phi.vercel.app`.

## The six gaps (plus two adjacent ones surfaced by the same audit)

| Capability | Route already stubbed | Current behavior | Why it's hard |
|---|---|---|---|
| OCR | `/api/pdf/ocr` | `unavailable('OCR')` | Needs a real text-recognition engine — `pdf-lib`/`pdfjs-dist` have no OCR of their own. |
| Password protect (encrypt) | `/api/pdf/protect` | `unavailable('password protection')` | `pdf-lib` has **no write-encryption support** (long-standing upstream limitation) — needs a library that can actually produce an RC4/AES-encrypted PDF. |
| Password unlock (decrypt) | `/api/pdf/unlock` | `unavailable('password removal')` | Same root cause as above: `PDFDocument.load(buf, { ignoreEncryption: true })` skips the encryption *check*, it does not implement RC4/AES decryption — a genuinely encrypted PDF's content streams come out garbled, not decrypted. Needs the same capable library as protect. |
| Certificate signing | `/api/pdf/sign` | `unavailable('certificate signing')` | Needs real PKCS#7/CMS signing over the PDF's byte-range per the PDF spec's signature dictionary — not something `pdf-lib` does natively. |
| PDF to image rendering | `/api/pdf/convert-to-image` | `unavailable('PDF to image')` | Needs to rasterize a page to pixels — `pdfjs-dist` can drive the render but needs a `<canvas>` implementation, and Node has no DOM. |
| Remove images | *(no route yet)* | `remove-images: planned` | Needs to walk each page's XObject resources *and* rewrite the content-stream operators that reference them — deleting only the resource entry leaves dangling `Do` calls. |
| Split by bookmarks | *(no route yet)* | `split-by-bookmarks: planned` | `pdf-lib` has no high-level outline/bookmark API — needs `pdfjs-dist`'s `getOutline()` to read the tree and resolve destinations to page indices. |
| Merge by bookmarks | *(no route yet)* | `merge-by-bookmarks: planned` | Inverse of the above — needs to *write* an outline dictionary, which is manual low-level PDF object construction in `pdf-lib` (no high-level writer API exists). |

**Also found in `capabilities.ts` but not in the user's original six** (flagged for awareness, not
scoped into this plan unless wanted): `pdf-to-pdfa` is marked `planned` because the current
`/api/pdf/convert-to-pdfa` route (`archive()`) only re-serializes with producer/creator metadata —
it is not true PDF/A conformance (no ICC profile embedding, no XMP metadata validation). And
`auto-split-scans` (`planned`) — splitting a multi-document scan by detecting blank/marker
separator pages — is a distinct feature from the already-`available` `auto-split` (fixed page
count).

## Architecture: same posture as the last migration, no exceptions

Every phase below adds at most one focused dependency to `lib/boas-pdf/index.ts` (or a sibling
file), keeps the "never make a network call" property Boas-PDF was built on, and follows the
existing route pattern exactly: `lib/boas-pdf/` function → `app/api/pdf/<op>/route.ts`
(`handleBatchConversion`/`parseUploadForm` from `lib/pdf/route-helpers.ts`, same as every other
route) → gallery entry already exists in `lib/tools/pdf.ts` for five of the eight (protect, unlock,
sign, ocr, convert-to-image) and needs adding for the three bookmark/image-removal ones.

**This project's established rule applies again here (ADR-019/020/025): don't guess a library's
API from memory and ship it.** Two phases below (C and D) name a *candidate* library with a
confidence level, not a confirmed API — the execution doc's first step for each is always "read
the real docs/source for the actual function signatures before writing the route," the same
discipline that caught Stirling's undocumented required fields three separate times.

## Phased build order (cheapest/most-isolated first)

**Phase A — pure `pdf-lib`/`pdfjs-dist` surgery, zero new dependencies:**
Remove images, split by bookmarks, merge by bookmarks. All three are "harder to get exactly right"
rather than "need new infrastructure" — content-stream/outline manipulation is fiddly but self-
contained, and both libraries are already proven dependencies in this codebase.

**Phase B — one new pure-JS/WASM dependency each, no native binary, no headless browser:**
OCR (`tesseract.js` — WASM, actively maintained, documented Node support, no native compile step)
and certificate signing (`node-signpdf` + `node-forge` — the standard pure-JS PDF PKCS#7 signing
combo, no native compile step). Both are reasonably safe bets for a Vercel serverless function;
the real unknowns are bundle size and cold-start time, not platform compatibility.

**Phase C — encryption, research spike required before any code:**
Password protect + unlock. `pdf-lib` cannot do this; candidates to actually evaluate (not assume):
a maintained pdf-lib fork with encryption support, or `muhammara` (native addon with prebuilt
binaries — works but is not "pure JS," so its Vercel/Fluid-Compute compatibility needs a real
deployed test, not a read of its README). Do not write route code until one candidate is confirmed
to actually encrypt/decrypt a real file in a local test.

**Phase D — rendering, the highest-risk phase, research spike required before any code:**
PDF to image. Candidate: `pdfjs-dist` + `@napi-rs/canvas` (prebuilt-binary canvas, generally more
serverless-friendly than classic `node-canvas`'s native compile step) — but this is exactly the
kind of "does a native/prebuilt-binary dependency actually run on Vercel's Lambda-like runtime"
question that can't be answered by reading docs; it needs one route deployed and hit live before
trusting it. If that spike fails, the fallback is scoping this down to a lower-fidelity preview
(e.g. text-only rasterization) rather than blocking the whole phase — flag that decision back
rather than silently downgrading.

## Explicitly out of scope (surfaced, not forgotten)

- **`pdf-to-pdfa` true conformance** (ICC/XMP validation) — the current `archive()` stand-in stays;
  revisit only if the user actually needs archival-standard PDF/A, not just an "advanced" tag.
- **`auto-split-scans`** (blank/marker-page scan splitting) — distinct feature, not blocking
  anything above; pick up as its own small follow-on if wanted.

## Risks / watch-items

| Risk | Handling |
|---|---|
| Phase C encryption library turns out to not exist/not work in a serverless function | The research spike is a hard gate — do not commit to a route until a real local encrypt→decrypt round-trip works against a real file. |
| Phase D rendering dependency (prebuilt native binary) fails to cold-start or exceeds Vercel's function size limit | Deploy the spike to a preview environment and hit it live before writing the real route — this is a platform-compatibility question a local `bun test` cannot answer. |
| OCR/tesseract.js language-data bundle size bloats the serverless function bundle | Confirm the actual bundled size and cold-start latency before wiring it into the shared route pattern; consider lazy-loading language data only on first use. |
| Content-stream surgery (remove-images) silently corrupts unrelated page content | Verify against pages with mixed text+image content, not just image-only pages — the failure mode is dangling operator references, which may not show up as an error, just a broken render. |
| Bookmark read/write drifts from the PDF outline spec's edge cases (nested bookmarks, non-page destinations) | Scope the MVP to flat (non-nested) bookmarks pointing at plain page destinations first; nested trees and named-destination targets are a legitimate fast-follow, not required for "done." |
