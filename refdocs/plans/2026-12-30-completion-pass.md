# Plan: completion pass (2026-12-30)

> Supersedes the open parts of `2026-07-27-boas-pdf-full-parity.md` and `2026-07-21-completion-roadmap.md`.
> Branch: `polish/2026-12-30`. Execution log: `refdocs/execution/2026-12-30-completion-pass.md`.

## Goal

Every tool on the counter does what its card says, on this machine, with no paid call needed to prove it.
Anything that cannot work yet says so before the user uploads a file.

## What the audit found

| Finding | Effect on the user |
|---|---|
| Redact draws a black box and leaves the text underneath | Redacted names can be copied straight back out |
| Crop returns the file unchanged | Tool does nothing |
| Compress ignores its level and only re-serialises | Little or no size change |
| Page-number position is accepted and ignored | Always bottom centre |
| Remove Blank Pages and Auto Split treat scanned pages as blank | Scanned pages are deleted |
| When PDF.js fails, the text fallback reports one page | Remove Blank Pages can drop every page after the first |
| Text extraction drops line breaks | Word, Excel, CSV and Markdown output is one long line |
| Non-Latin characters throw in every text-drawing tool | HTML, Markdown and Office to PDF fail on real documents |
| Encrypted PDFs are read as garbage without a warning | Corrupt output that looks like success |
| Split by Size rebuilds every candidate from scratch | Quadratic time on long documents |
| Six cards open a tool that always answers "not implemented" | Dead ends |
| `api_calls` is never written | The spend ledger CLAUDE.md rule 7 requires is empty |

## Scope

1. **PDF engine**: fix the above; add OCR, protect, unlock, certificate signing, PDF to image, remove images,
   split by bookmarks, merge by bookmarks.
2. **Video, face, image, providers**: reliability pass, no new features, no paid calls.
3. **Runtime performance**: measure first, then fix what the numbers point at.
4. **Tests**: remove junk and vendor noise; make each test check an outcome.
5. **First run**: onboarding tour and a 3 to 5 step checklist with a reason to come back.
6. **Presentation**: three logo directions, README, demo mode, review research.

## Dependencies added

| Package | Why | Licence |
|---|---|---|
| `@cantoo/pdf-lib` | AES-256 encrypt and decrypt (maintained fork, used for security operations only) | MIT |
| `@napi-rs/canvas` | Page rendering; already installed as a PDF.js optional dependency | MIT |
| `tesseract.js`, `@tesseract.js-data/eng` | OCR with bundled English data, no download at run time | Apache-2.0, MIT |
| `@signpdf/*`, `node-forge` | PKCS#7 signing | MIT, BSD-3-Clause |
| `@pdf-lib/fontkit` | Embed a Unicode font | MIT |
| `pptxgenjs` | Valid PowerPoint files | MIT |
| `marked` | Markdown parsing for layout | MIT |

## Not doing

- True PDF/A conformance. The tool is relabelled so it does not promise it.
- JKS and server-held certificates for signing.
- Multi-user accounts. OmniX is single-owner by design (PRD); "100,000 users" is treated as a quality bar.
- Paid live checks (fal, RunPod, Gemini). They need the owner's accounts.

## Needs the owner

Logo choice, any deploy or push, any spend, and whether a public demo should exist.
