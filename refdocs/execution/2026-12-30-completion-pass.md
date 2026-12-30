# Execution: completion pass (2026-12-30)

> Plan: `refdocs/plans/2026-12-30-completion-pass.md`. Branch: `polish/2026-12-30`, not pushed.
> Decisions: ADR-031 to ADR-037.

## What was built, in order

| Step | Commit | Result |
|---|---|---|
| Keep the August work as found | `51a1f75` | A clean starting point |
| Write every provider attempt to `api_calls` | `45c7e87` | The spend ledger is no longer empty; the test script runs only our own tests |
| Video and face reliability | `50587e0` | Trim cuts on the exact second, mismatched clips join, jobs cut off by a restart say so |
| Image and providers | `d4bb290` | Retired models replaced, every call has a time limit, canvas eraser fixed |
| Competitor reviews | `84cc5d6` | 8,015 reviews, five complaints, three headlines |
| PDF engine and one upload path | `356ff2f` | Every gap in the July plan closed, silent wrong results fixed |
| Sign-in | `4d1330c` | Password guesses limited, return to the page asked for |
| Tool search and prices | `88c3a7a` | Tools can be found by everyday words |
| Home shelf | `cc20927` | Getting started list, usual tools, latest files |
| PDF tools in the built app | `a4c1fe5` | Page-reading tools work in production again; pictures saved faster |
| Large downloads | `2e1c074` | Sent straight from storage when hosted |
| Public demo mode | `25d2ed8` | Ready behind `OMNIX_DEMO=1`, off by default |
| Logo directions | `ceab3d7` | Three options in `docs/brand/options/`, waiting for a choice |
| Tour, plain words, phone layout | `dab09d7` | 12 chapters, 22 steps |

## Changed from the plan

- `@cantoo/pdf-lib` replaced `pdf-lib` everywhere, not only for passwords. One engine is simpler (ADR-031).
- `@pdf-lib/fontkit` was not used; `fontkit` 2 does the job.
- The plan did not foresee the production-only PDF failure (ADR-035). It was found by clicking through the
  built app, and `bun run smoke` now guards it.
- Large downloads, the demo mode and the phone layout fixes were added along the way.

## Found late, while taking the README pictures

The timeline editor worked but looked broken: its colours were never carried over when it was embedded, and
OmniX's own button style covered it in black blocks. `components/video/opencut/theme.css` now defines the colours in
OmniX Cafe terms, and `app/globals.css` leaves the editor's controls alone. The empty Sounds, Transitions and Adjustment
tabs are gone, the flag stickers load, and an export ends with a download link.

## Speed, measured on this laptop

| Job | Before | After |
|---|---|---|
| Split by size, 1 MB parts, 120 pages | about 4.4 s | about 0.2 s |
| Redact, 120 pages, no match | about 6 s | about 0.7 s |
| PDF to images, 120 pages | about 37 s | about 11 s |

## How it was checked

All against the production build, in Chrome, with a throwaway database and no provider keys.

| Check | Result |
|---|---|
| Build and type check | Pass |
| `bun run test` | 143 tests in 34 files pass, about 35 s |
| `bun run smoke` | 12 of 12 PDF tools |
| Each of 50 plain PDF tools with a 3-page and a 120-page file, downloads opened | Pass |
| Split, reorder, compare, sign, overlay, add image, metadata, forms, canvas, FFmpeg video tools, wrong input | Pass |
| All 84 pages at desktop and phone width: errors, sideways scroll, missing labels | Pass, except the internal MotionForge render page, which users never open |
| Tour, 22 steps, desktop and phone | Pass |
| Timeline editor: import a clip, add it, export, check the file with ffprobe | Pass |
| Sign-in: closed without a password, wrong guesses stopped after 8, return address stays inside the app | Pass |
| Demo mode: paid tools, video, face and job history refused, 40-run limit | Pass |

## Not checked

- The camera page with a real camera.
- Any paid provider call. The new model ids come from the providers' documentation.
- Uploads and downloads against the live Blob store.
- Safari and Firefox. All browser checks used Chrome.

## Left open

- `fal-ai/face-swap` looks retired by fal, so photo face swap fails with a clear message. Replace it or hide the card.
- OpenAI retires `whisper-1` on 2027-02-26. Captions need a new model before then.
- Batch pipelines and multi-image blend stay deferred, as decided in June.
