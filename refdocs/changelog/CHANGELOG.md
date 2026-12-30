# OmniX — Changelog

> Mandatory AI session log. Add an entry after **every** session where code changed, a decision was made, or a plan was modified. Newest first. Even a one-line fix gets a one-line entry.

Entry format:
```
### YYYY-MM-DD — [short summary of session goal]
- **Changed:** what files/components were touched and why
- **Decided:** any architectural or design decisions and the reasoning
- **Deviations:** anything that differed from the plan, and why
- **Known issues / next steps:** what was left open
```

---

### 2026-12-30 — Public site, new photo face swap, order ticket logo
- **Changed:**
  - **Public site (`OMNIX_PUBLIC=1`, replaces `OMNIX_DEMO`):** anyone can use the free tools. Visitors follow an allowlist, their files live under `visitor/` and a daily task deletes them, and their history stays in their own browser. The owner still signs in.
  - **Video on the website:** trim, convert, extract audio, join and subtitles run in the browser with Mediabunny. A local install still uses FFmpeg. The editor's export downloads directly.
  - **MotionForge** draws in the browser everywhere. It took 2 seconds for a 2 second clip and no longer needs Playwright's own browser, which was missing on this computer.
  - **AI jobs on Vercel** (video, captions) finish inside the request instead of being refused. Large photos are shrunk before upload.
  - **Visitor AI budget:** `OMNIX_VISITOR_AI_DAILY_USD`, closed by default, counted in the database.
  - **Photo face swap:** Gemini, then fal Seedream edit, then OpenAI, instead of the retired fal model. Results are stored like other files.
  - **AI label** is an outline now. It was text, which a server without fonts can leave blank.
  - **Ledger:** a "Check my AI services" button. **Neon:** tables are created on first use.
  - **Logo:** order ticket in the header, browser tab, phone icon, link preview and README. Kit in `docs/brand/kit/`.
- **Decided:** ADR-038 and ADR-039.
- **Deviations:** none from the plan in `refdocs/plans/2026-12-30-public-site.md`.
- **Fixed after going live:** picture tools and OCR on Vercel (missing files in the build), odd-sized clips, and raw errors shown to visitors.
- **Verified:** on the live site too, see the execution doc.
- **Known issues / next steps:** paid services untested with real credit. No Neon database yet, so hosted history is short-lived. Video face swap stays local only.

### 2026-12-30 — Completion pass: PDF engine finished, tour, home shelf, demo mode, reliability
- **Changed:**
  - **PDF:** every planned tool now works: OCR, protect, unlock, certificate signing, PDF to image, split by bookmarks, remove images. Redact, crop, compress, page numbers, remove blank pages and auto split no longer return wrong results that look fine.
  - **PDF in the built app:** every tool that reads pages failed in a production build while tests passed. Fixed, and `bun run smoke [url]` now checks 12 tools against the built app.
  - **Video and face:** trim cuts on the exact second, mismatched clips can be joined, jobs cut off by a restart say so.
  - **Timeline editor:** it was covered in black blocks and its welcome box was unreadable. It now has its own colours, no empty tabs, working flag stickers and a download link after export.
  - **Image and providers:** retired model ids replaced, every provider call has a time limit and is written to `api_calls`. The canvas fits a phone screen and the eraser stays on its own layer.
  - **App:** guided tour, getting started list, usual tools and latest files, tool search by everyday words, plain names, phone layout, limited password guesses, optional public demo (`OMNIX_DEMO=1`, off by default).
  - **Speed:** split by size about 22 times faster, redact without a match about 9 times, PDF to images about 3 times (figures in the execution doc).
  - **Tests:** `bun test` runs only our own suites instead of also picking up vendored ones. Engine and route tests check the result, not just the file header.
  - **Research:** 8,015 competitor App Store reviews in `refdocs/research/2026-12-30-competitor-reviews.md`. Three logo directions in `docs/brand/options/`.
- **Decided:** ADR-031 to ADR-037.
- **Deviations:** `@cantoo/pdf-lib` replaced `pdf-lib` everywhere, not only for passwords. See the execution doc.
- **Verified:** see "How it was checked" in `refdocs/execution/2026-12-30-completion-pass.md`.
- **Known issues / next steps:** nothing is pushed or deployed. The live site probably has the PDF fault described above. Photo face swap needs a new model (fal's looks retired). `whisper-1` ends on 2027-02-26. No paid call and no live Blob transfer was tested.

### 2026-08-10 — Fix garbled PDF-to-Markdown text extraction
- **Changed:** Configured Boas-PDF's PDF.js Node extractor with the packaged CMaps and standard-font data, including explicit Node filesystem factories. This fixes CID/encoded-font PDFs that were exporting glyph-mapped garbage instead of readable Unicode text. Added an accented-Unicode regression assertion.
- **Verified:** `bunx tsc --noEmit`, Boas-PDF tests (9/9, 48 assertions), and `bun run build` passed. Production deployment `dpl_2PadVvj46RqvboKmirzYRs7dxPEv` completed `READY` and was promoted to `https://omnix-phi.vercel.app`.
- **Known issues / next steps:** Image-only/scanned PDFs still need OCR; PDF.js can only extract an embedded text layer.

### 2026-08-10 — Correct stale Vercel client deployment for PDF-to-Markdown
- **Changed:** Investigated the repeated HTTP 413 report and confirmed the live browser was still using the multipart client path, not the direct-Blob code. Forced a cache-free production deployment so the current `FileOpSection` and PDF-to-Markdown page are included.
- **Verified:** Vercel deployment `dpl_E5BL6Av2wgrwRKeF3Ai55tPjR495` completed `READY` and aliases `https://omnix-phi.vercel.app`. Build completed successfully with TypeScript validation and `/api/pdf/convert-to-markdown` plus `/api/pdf/upload` registered.
- **Known issues / next steps:** The owner-authenticated browser must hard-refresh the page so it loads the new client bundle; conversion itself still requires a real authenticated Blob upload test.

### 2026-08-09 — Fix PDF-to-Markdown production 413 and redeploy to Vercel
- **Changed:** PDF-to-Markdown now stages selected PDFs through direct browser-to-Vercel-Blob uploads and sends only asset keys to `/api/pdf/convert-to-markdown`. Added the shared Blob batch-conversion helper, staged-input validation/cleanup, and the `pdf/convert-inputs/` upload prefix. Multipart upload remains available for local development and compatibility.
- **Decided:** Reuse the existing Merge PDF direct-Blob pattern because the failure occurred before the route handler: Vercel rejected the combined multipart request with HTTP 413. The conversion route keeps the existing job ledger and private workspace download contract.
- **Deviations:** None; the fix is scoped to the failing production upload path and preserves the existing local multipart fallback.
- **Verified:** `bunx tsc --noEmit` passed; focused PDF/Boas tests passed (10/10); Vercel production deployment `dpl_14fBPPYoSqyoUQzHxpE2FNSo6HkB` completed with status Ready. The live `/pdf/pdf-markdown` page returned HTTP 200 through both its deployment URL and `https://omnix-phi.vercel.app`.
- **Known issues / next steps:** A non-fatal existing Turbopack NFT trace warning remains for the dynamic workspace download reader. A real multi-file conversion should still be exercised with production Blob credentials and representative PDFs.

### 2026-07-27 — Logged the Boas-PDF migration properly; planned the remaining capability gaps
- **Changed:** The prior two sessions shipped the Stirling→Boas-PDF migration and a ~30-tool
  expansion batch without the mandatory paper trail — this session is that paper trail. Added
  `refdocs/plans/2026-07-27-boas-pdf-full-parity.md` + its execution doc, scoping the 8 capabilities
  Boas-PDF still can't do (OCR, password protect/unlock, certificate signing, PDF-to-image
  rendering, split/merge by bookmarks, remove images) into 4 phases ordered cheapest-first: pure
  `pdf-lib`/`pdfjs-dist` surgery with no new dependency (remove-images, bookmark split/merge) →
  new pure-JS/WASM dependencies (`tesseract.js` for OCR, `node-signpdf`+`node-forge` for cert
  signing) → encryption (research spike required first — `pdf-lib` has no write-encryption support,
  candidate library unconfirmed) → PDF rasterization (research spike required first — needs a
  canvas implementation in a serverless function, the highest platform-compatibility risk of the
  four phases).
- **Decided:** Named a *candidate* library per phase with an honest confidence level rather than
  asserting a confirmed API — continuing this project's ADR-019/020/025 practice of not guessing
  a dependency's schema/behavior from memory. Phases C (encryption) and D (rendering) are
  explicitly gated on a research spike succeeding before any route code gets written, since both
  involve either an unconfirmed library or a prebuilt-native-binary dependency whose Vercel/Fluid-
  Compute compatibility can't be verified by reading docs alone.
- **Deviations:** None from a pre-existing plan — this session *is* the plan-writing session,
  triggered by the user asking to formalize the ad-hoc "next batch" list they'd given verbally.
- **Known issues / next steps:** No code written this session — purely documentation (ADR-029:
  Boas-PDF replaces Stirling; ADR-030: unimplemented capabilities fail loudly via
  `BoasCapabilityError` rather than silently no-oping; this changelog; `STATUS.md`'s P1 section
  updated to retire the Stirling/Docker narrative). Phase A of the new plan is the cheapest place
  to start next.

### 2026-07-27 — Expanded Boas-PDF to ~30 new tools reaching near-full Stirling parity
- **Changed:** `lib/boas-pdf/index.ts` gained implementations for page ops (extract/remove/
  duplicate/reverse/blank/scale/multi-page-layout/split-by-size/auto-split/table-of-contents/
  overlay/flatten/remove-blank-pages), content ops (add-text/add-image/add-file-name/remove-
  annotations/sanitize/auto-rotate/desaturate/adjust-colours/scanner-effect/extract-images), format
  conversions (convert-to-csv/convert-to-rtf), and document inspection (metadata read/write,
  permissions report with encryption/security-filter detection, show-javascript, auto-rename,
  verify-signature). Each got its own route under `app/api/pdf/`, its own page under `app/pdf/`, and
  a gallery entry in `lib/tools/pdf.ts`. New `lib/boas-pdf/capabilities.ts` is a self-reported
  capability map (`available`/`in_progress`/`planned` per operation) that's now the source of truth
  for what's real vs. stubbed. Also removed the `.env.local` `VERCEL=1` leftover (from a prior
  `vercel env pull`) that was 503-ing local dev, and added `.vercelignore`.
- **Decided:** Unimplemented operations (OCR, password protect/unlock, certificate signing, PDF-to-
  image) throw `BoasCapabilityError` explicitly rather than silently no-oping or producing a
  degraded result — logged as ADR-030.
- **Deviations:** This batch was built directly by the user in parallel with this session's own
  design-feedback work (visible mid-session as files changing under me — `lib/tools/pdf.ts` gained
  new entries several times while I was mid-verification of something else). Verified after the
  fact rather than planned-then-built in the usual sequence: `tsc --noEmit` clean, `bun test config
  lib` 92 pass (the "2 fail / 2 errors" are pre-existing noise from the vendored `Stirling-PDF`
  frontend source getting swept into the test glob, unrelated to this batch), `bun run build` clean,
  and a full-page screenshot of `/pdf` confirmed all ~40 tool cards render with distinct icons.
- **Known issues / next steps:** See the new plan doc (`2026-07-27-boas-pdf-full-parity.md`) for the
  remaining 8 gaps and their build order.

### 2026-07-26 — Cafe redesign, round 3: softened hover, full-bleed chapter bands, staggered reveal
- **Changed:** Responded to a second round of live feedback ("hover too harsh," "too much empty
  whitespace," "too little animation," re-pointing at the `matcha-cartel.com` reference). (1)
  `.tool-card:hover`/`.home-counter:hover` no longer fully invert to a solid ink block — they now
  lift with a subtle module-accent-tinted background wash (`color-mix()` against a new `--card-
  accent` CSS variable set per-card via inline style) plus a `border-color` shift and a 1.12×
  icon-scale, matching the reference site's own "1–2% scale, no bounce" hover language instead of
  the prior brutalist full-invert. (2) The home page (`app/page.tsx`) was restructured from one
  long column on a flat paper background into a sequence of full-bleed `<section>` bands — an acid
  hero, then ember/steel/plum-tinted bands per counter (new `.home-band`/`.home-band-inner`/`.bg-
  tint-*` classes in `app/globals.css`) — reviving the concept mockup's chapter-to-chapter contrast
  that never made it into the real site the first time. (3) Tool cards inside each home chapter now
  cascade in with a staggered fade (`.home-chapter.is-visible .tool-card:nth-child(n)` transition-
  delays) as the chapter scrolls into view, instead of the whole chapter appearing as one block;
  the masthead hero is now itself wrapped in `<Reveal>` for a fade-in on load. (4) Removed the
  "LIVE SPEND IN DASHBOARD" ledger strip + mock budget bar from the home page (dead decoration,
  redundant with the nav's own Dashboard link) — `.home-ledger`/`.budget-bar` CSS deleted as unused.
  (5) Fixed the "Download result" button on `FileOpSection`/`SignSection`/`FormFillSection`/
  `ReorderPagesSection` rendering with unreadable dark-on-dark text — same root cause as round 2's
  card-underline bug (a raw Tailwind `bg-black`/`text-white` losing to the more specific `.omnix-app
  a` rule), fixed by replacing the ad-hoc classes with a proper `.result-link` component class.
- **Decided:** None of this changed the underlying tool functionality — purely visual/interaction
  polish in direct response to feedback, no new ADR needed (round 2's ADR-028 already covers the
  overall visual identity this stays within).
- **Deviations:** A full-page Playwright screenshot initially made it look like chapter content was
  duplicating across bands — investigated and confirmed this was an artifact of `fullPage`
  screenshots not actually scrolling the browser, so off-screen chapters' scroll-reveal
  `IntersectionObserver` never fired; not a real bug, confirmed by scrolling for real.
- **Known issues / next steps:** `tsc --noEmit` and `bun run build` clean; visually verified via a
  local dev server (hover states, full-bleed bands, staggered reveal, mobile viewport). This
  landed in the same commit as the ~30-tool Boas-PDF batch below (the user asked to push
  everything together) rather than its own commit.

### 2026-07-26 — Stirling PDF (Docker) fully replaced by an in-process Boas-PDF engine
- **Changed:** Retroactively logging a migration found already sitting in the working tree this
  session (built directly by the user, not planned/executed by the assistant in the usual
  plan-then-build sequence). `docker-compose.yml` and `lib/stirling/client.ts` are deleted outright.
  New `lib/boas-pdf/index.ts` reimplements every PDF operation using `pdf-lib` (page/document
  manipulation) + `pdfjs-dist` (text/structure extraction) + `jszip` (multi-file packaging) —
  entirely in-process, zero network calls. All 24 Stirling-backed routes under `app/api/pdf/` were
  rewired to call Boas-PDF functions instead of `createStirlingClient(...).*`.
  `components/pdf/FileOpSection.tsx` also gained more robust error handling: a non-JSON response
  (a proxy/deploy error page, a stale dev server) now surfaces a clear message instead of an
  "Unexpected token '<'" network error.
- **Decided:** See ADR-029 (full reasoning) and ADR-030 (the "fail loudly on unimplemented
  capabilities" pattern this migration established). In short: ADR-027's Cloud Run path for Stirling
  was blocked on GCP billing with no committed timeline, and an in-process engine removes the whole
  class of problem (version drift, container deploys, misconfigured URLs, billing gates) rather than
  waiting on that one blocker.
- **Deviations:** Some operations are simplified relative to Stirling's Java/LibreOffice/Ghostscript
  stack — `compress` re-serializes rather than truly recompressing; `pdf-to-word`/`pdf-to-excel`
  extract plain text into a minimal document shell rather than preserving layout/formatting;
  `pdf-to-pdfa` rewrites metadata but isn't true PDF/A-conformant. Flagged in ADR-029, not hidden.
- **Known issues / next steps:** Before this session's tests/build/deploy pass (documented in the
  round-2/round-3 entries above), this migration itself was verified: 86 real tests pass (`bun test
  config lib`), `tsc --noEmit` clean, `bun run build` clean, deployed and confirmed live on
  `omnix-phi.vercel.app`.

### 2026-07-26 — Cafe redesign, round 2: custom icons, receipt texture, interactive counters, chaptered home
- **Changed:** Responded to live feedback on the first redesign pass (deployed to
  `omnix-phi.vercel.app`). (1) Home counter tiles were dead decoration — they're
  now real `<Link>`s to each module, with a hover/focus text-swap from the
  locality tag to "Enter the counter →" (CSS grid-stack crossfade, no JS
  needed). (2) Tool cards got the same "get details" affordance as a
  hover-revealed rotated stamp ("Open ticket →", `components/tools/ToolGallery.tsx`
  + `components/home/ToolGrid.tsx`), plus real receipt texture: a torn
  zigzag bottom edge (CSS gradient trick, not an image), a faint horizontal
  grain, and a decorative barcode strip — all in `app/globals.css`. (3) Every
  generic unicode-glyph icon (⊕⊘↕ etc., including the literal 🔒/🔓 lock
  emoji) was replaced by a new hand-drawn SVG icon set,
  `components/icons/CafeIcons.tsx` (~34 marks: teacup/whisk/strainer/padlock/
  wax-seal/ticket-stub/clapperboard/film-frame and more), themed per counter
  and shared where the concept is genuinely the same (e.g. one "brew" icon
  across the 5 Cross-Brew PDF converters). `lib/tools/{pdf,video,image,
  face}.ts`'s `icon` field now holds an icon-registry key instead of a
  literal glyph. (4) The home page (`app/page.tsx`) no longer dumps all ~43
  tools in one flat grid — it's now chaptered per counter (banner + a
  curated front-counter selection + "View full menu →" to the counter's own
  page), closer to the concept mockup's editorial pacing; `ToolGrid` was
  generalized to accept a `tools` prop instead of hardcoding `ALL_TOOLS`.
  Per-module gallery pages (`/pdf`, `/video`, `/image`, `/face`) keep their
  full flat grid unchanged, per explicit feedback. (5) Added the motion the
  matcha-cartel reference has and OmniX didn't: a scroll-progress hairline
  (`components/shell/ScrollProgress.tsx`, mounted in `app/layout.tsx`) and a
  scroll-reveal fade-in for home chapters (`components/shell/Reveal.tsx`),
  both `prefers-reduced-motion`-safe.
- **Decided:** Kept per-module gallery pages as a flat grid (not chaptered)
  since the user was explicit they're fine there; reserved the chaptered
  "cafe menu" treatment for home only. Reused icons across conceptually
  identical tools (e.g. all format conversions) rather than forcing 43 fully
  distinct marks — same reasoning a real icon system would use.
- **Deviations:** Found and fixed a real specificity bug while verifying:
  `.tool-card`/`.home-counter` (both `<a>` tags) were losing their
  `text-decoration: none` to the more specific `.omnix-app a` base rule,
  rendering every card as underlined — not caught in the first pass because
  the local dev server couldn't be reached then (owner-access gate). Fixed
  with `!important` on the two component rules.
- **Known issues / next steps:** Hit `ENOSPC` (0 bytes free on C:) mid-session
  during verification — see the disk-pressure memory for what happened and
  the safe fix (`rm -rf .next`, but only with the dev server stopped first).
  `tsc --noEmit` and `bun run build` both pass clean; visually verified via a
  local dev server (with `VERCEL=` overridden for this run only, working
  around the `.env.local` `VERCEL=1` leftover from `vercel env pull` that
  otherwise 503s local dev) across desktop and a 390px mobile viewport.
  Not yet committed/pushed — pending user confirmation.

---

### 2026-07-26 — Rippled the OmniX Cafe design system into the live app
- **Changed:** Implemented the `Design/omnix-cafe/` spec app-wide, per
  `refdocs/plans/2026-07-26-omnix-cafe-redesign.md`. `app/globals.css`
  rewritten in place — every existing class name kept (`.tool-card`,
  `.locality-badge`, `.dropzone`, `.module-page`, etc.), only the tokens/
  rules inside changed: paper/ink/acid/ember/steel/plum/crema tokens
  replace the old white/black/module-hue brutalist palette; hairline (1px)
  borders replace 3–5px thick borders; the three already-loaded fonts
  (Archivo Black/Work Sans/Space Mono) were reused for the display/body/
  meta roles instead of loading new ones. `lib/tools/types.ts` gained
  `productName` on `GalleryTool` plus centralized `MODULE_ACCENT` and
  `MODULE_COUNTER` constants (previously module colors were duplicated
  ad-hoc in `ToolGrid.tsx` and `ToolGallery.tsx`). `lib/tools/{pdf,video,
  image,face}.ts` gained a `productName` per tool — all 27 PDF tools got a
  full matcha-product name (e.g. Compress → "Concentrate Shot", Merge →
  "House Blend"), Video/Image/Face got lighter counter-appropriate names
  (Steam Press/Darkroom/Mask Counter vocabulary) — titles/descriptions
  stayed literal so tools are still findable by their real function.
  `ToolGrid.tsx`, `ToolGallery.tsx`, `ToolPageShell.tsx` now render the
  product tag and counter framing and use the centralized accent/counter
  constants; locality badge copy changed to "House pour"/"Sent out" (Pour
  Slip). `Dropzone.tsx` default hint copy updated. PDF's Order Button verb
  is now "Brew" (`FileOpSection.tsx`, `SignSection.tsx`,
  `FormFillSection.tsx`, `ReorderPagesSection.tsx`), with matching
  "Brewing…"/"Batch ready." status copy. `app/page.tsx` gained a
  four-counter masthead above the existing `ToolGrid` (kept the real
  live-spend ledger strip unchanged). `app/{pdf,video,image,face}/page.tsx`
  gallery titles/descriptions reworded to name each counter.
  `app/dashboard/page.tsx` reworded to "The Ledger" / "The Route Slip"
  voice (data/table logic untouched). `app/login/page.tsx` got a light
  copy pass.
- **Decided:** Executed as one pass across all four modules instead of the
  staged one-counter-at-a-time order in `Design/omnix-cafe/05-implementation.md`,
  because the app already centralizes tool chrome (`ToolGallery`,
  `ToolPageShell`, `Dropzone`, `lib/tools/*`) — rewriting the shared
  stylesheet and catalog data reskins all four counters simultaneously,
  making the staged order's per-module risk hedge unnecessary. Kept every
  CSS class name stable so no page.tsx needed structural changes beyond
  copy.
- **Deviations:** User said "proceed with implementation, don't ask for
  confirmation, just proceed until finish" — plan/execution docs were
  written and the ripple executed in the same session without further
  check-ins, per that instruction.
- **Known issues / next steps:** No dedicated Consent Slip component
  rebuild for the Face module — it inherits the new tokens but wasn't
  given bespoke attention. `tsc --noEmit` and `bun run build` both pass
  clean. Not yet live-verified in a browser (no dev server was started this
  session) — worth a visual pass before considering this fully done.

---

### 2026-07-26 — New "OmniX Cafe" design system, replacing the brutalist iLovePDF×RawBlock spec
- **Changed:** Built a full editorial redesign concept at `Design/omnix-cafe/`
  (README + 01-identity/02-system/03-components/04-motion/05-implementation +
  `tokens.css`), inspired by the transferable principles studied in
  `Design/matcha-cartel/` (an original system, not a reuse of that study's
  brand/palette/copy). Concept: OmniX as a four-counter cafe — PDF is "The
  Matcha Bar" (every PDF tool reframed as a matcha product/grade), Video is
  "The Steam Press," Image is "The Darkroom," Face is "The Mask Counter,"
  each with its own accent color (acid/ember/steel/plum) for wayfinding. The
  old system's functional components (Locality Badge, Cost Tag, Lane Badge,
  Provider Chain Indicator, Consent Gate, Spend Ledger) were reskinned, not
  redesigned, into Pour Slip / The Tab / Counter Lane / The Route Slip /
  Consent Slip / The Ledger — same underlying disclosure/consent behavior.
  A full-flythrough HTML mockup (masthead, hero board, Matcha Bar menu, a
  working order-ticket interaction, thesis panel, ledger appendix) was
  published as a Claude artifact and confirmed with the user before this
  folder was written. Old system archived (not deleted) via `git mv`:
  `Design/omnix-DESIGN.md` → `Design/archives/omnix-DESIGN.md`,
  `Design/OmniX Mockup.html` → `Design/archives/OmniX Mockup.html`.
- **Decided:** See ADR-028.
- **Deviations:** None — user confirmed scope (archive just the old system,
  reskin rather than redesign the signature components, keep per-module
  accent colors, docs + a real `tokens.css`) via explicit questions before
  this folder was written.
- **Known issues / next steps:** This is design spec only — nothing in
  `app/` has changed yet. Per CLAUDE.md's "plan before you build," a
  `refdocs/plans/` + `refdocs/execution/` pair for rippling this into real
  pages still needs to be created before any counter is rebuilt; suggested
  order is Matcha Bar (PDF) first since P1 is functionally complete, then
  home shell, then Darkroom, Steam Press, Mask Counter, then `/dashboard`
  last (see `05-implementation.md` "Ripple order"). The `git mv` of the two
  old design files is staged but not committed.

---

### 2026-07-26 — Fixed production PDF conversion: Blob storage migration, batch conversion, OCR toggle
- **Changed:** User reported PDF-to-PowerPoint failing live (`omnix-phi.vercel.app`) with a
  "Unexpected token '<'" network error. Root-caused to two stacked, pre-existing gaps rather than a
  bug in that one tool: (1) `STIRLING_PDF_URL` defaults to `localhost:8080`, unreachable from any
  Vercel serverless function — every Stirling-backed route, not just PPTX, has been non-functional in
  production since the 2026-07-22/25 sessions that built them; (2) those same 24 routes wrote output
  to local disk (`homedir()/OmniX/workspace`) via `fs/promises.writeFile` instead of `assetStore()`,
  so even a successful conversion would be unrecoverable on Vercel's ephemeral filesystem, and no route
  UI ever surfaced a `/api/workspace/download?jobId=` link — only "Merge PDF" had been migrated to the
  Blob-storage pattern. Fixed both: new `lib/pdf/route-helpers.ts` (`handleBatchConversion`,
  `parseUploadForm`, `replaceExtension`) runs 1..N uploaded files through a per-file Stirling call,
  zips results with `jszip` when N>1, and always writes through `assetStore()` (Blob in production,
  local disk in dev — picked by `OMNIX_STORAGE_MODE`, unchanged from before). All 19 single-file-in
  Stirling routes (compress, convert-from-html, convert-from-markdown, convert-to-excel,
  convert-to-image, convert-to-markdown, convert-to-pdfa, convert-to-powerpoint, convert-to-word, crop,
  ocr, office-to-pdf, page-numbers, protect, redact, repair, rotate, unlock, watermark) now go through
  this helper and support multi-file batch upload; their `page.tsx`s gained `multiple`. The 5
  differently-shaped routes (split, reorder, image-to-pdf, sign, form-fill) keep their existing
  single-call shape but now write through `assetStore()` too. `FileOpSection.tsx` gained a `checkbox`
  field type and a real "Download result" button (`/api/workspace/download?jobId=`) instead of just
  printing the raw output path; the three bespoke components (`SignSection`, `ReorderPagesSection`,
  `FormFillSection`) got the same download-button treatment. PDF-to-Word and PDF-to-PowerPoint gained
  an "Run OCR first" checkbox (chains `stirling.ocr()` before the conversion call) for scanned PDFs.
- **Decided:** See ADR-027 for the full storage-migration + Cloud Run hosting decision.
- **Deviations:** None from what the user approved (full 24-route fix + Cloud Run deploy), except the
  Cloud Run deployment itself, which is blocked — see below.
- **Known issues / next steps:** **GCP billing is not enabled** on the `OmniX` project
  (`gen-lang-client-0082139257`) — both linked Google billing accounts show closed/inactive, which
  only the user can fix (payment method entry is not a CLI-automatable step):
  https://console.cloud.google.com/billing/linkedaccount?project=gen-lang-client-0082139257. Once
  billing is active, deploy `stirlingtools/stirling-pdf:latest` to Cloud Run (scale-to-zero) and set
  `STIRLING_PDF_URL` in Vercel production env — that is the one remaining step before every PDF tool
  works live. `OMNIX_STORAGE_MODE=blob` and `BLOB_READ_WRITE_TOKEN` were already set in Vercel
  production (confirmed via `vercel env ls`), so today's storage-migration code takes effect
  immediately on next deploy, independent of the Stirling hosting gap. No live Stirling run performed
  this session (Docker Desktop wasn't running locally, and starting it risks the disk-pressure issue
  flagged in a previous session) — verification is `bunx tsc --noEmit` + `bun run build`, both clean,
  not a real conversion. Also excluded an unrelated, untracked `ditto.site/` directory (a separate
  open-source project, not part of OmniX) from `tsconfig.json` — it was breaking `next build`'s
  type-check; flagged to the user rather than deleted.

### 2026-07-25 — Dedicated tool pages, all-module gallery, drag-and-drop (all 4 modules)
- **Changed:** Restructured every module's tool surface from `?tool=` query-param branching in one
  big page (`app/pdf/page.tsx` alone was 772 lines for 27 tools) into 43 dedicated routes
  (`/pdf/merge`, `/video/trim`, `/image/generate`, `/face/swap-photo`, etc.), each a thin
  `ToolPageShell` + a section component pulled out of the old inline conditionals into
  `components/<module>/*.tsx`. Added a single `lib/tools/` registry (per-module tool lists + `ALL_TOOLS`)
  that now feeds the home grid (all 43 tools, was a hardcoded 10), each module's `ToolGallery` (now with
  category filter chips, using CSS classes that existed in `globals.css` but were never wired up), and
  a new nav dropdown (`NavDropdown`) per module. Added `Dropzone` (drag-and-drop upload, replacing every
  bare `<input type="file">`) and two drag-to-reorder components: `ReorderableFileList` (multi-file
  order — PDF Merge, PDF Image-to-PDF, Video Join Clips) and `PageThumbnailReorder` (drag pages within
  one PDF, pdf.js-rendered thumbnails, PDF Reorder Pages only). Full design in
  `refdocs/plans/2026-07-25-tool-pages-restructure.md` + its execution doc; ADR-026.
- **Decided:** See ADR-026 — one URL per tool (no redirect shim from the old `?tool=` scheme), plain
  HTML5 drag-and-drop with no new dependency, page-thumbnail reordering scoped to Reorder Pages only
  (not every tool that takes a page range), video clips get no drag thumbnail (no frame-capture built).
- **Deviations:** None from the approved plan.
- **Known issues / next steps:** `bunx tsc --noEmit` clean throughout and after the full migration; a
  production `bun run build` and a browser smoke pass (home grid, nav dropdowns, both drag-reorder
  flows, one tool per module) were still pending at write time — do these before treating the pass as
  fully verified. Video clip thumbnails and PDF-thumbnail drag-reorder for tools beyond Reorder Pages
  are explicit scoping cuts, not gaps to silently fill later without a decision to do so.

### 2026-07-22 — PDF feature-parity implementation (all 4 phases, unverified — user-directed one-shot build)
- **Changed:** Implemented every gap from `refdocs/plans/2026-07-22-pdf-feature-parity.md` in one pass,
  at the user's explicit request to build the whole plan without stopping for confirmation or writing
  tests (manual testing deferred to the user in production). `lib/stirling/client.ts`: added
  `addPassword`, `removePassword`, `repair`, `crop`, `addPageNumbers`, `convertToPdfA`, `imagesToPdf`,
  `convertToPresentation`, `convertToExcel`, `officeToPdf`, `convertToMarkdown`, `listFormFields`,
  `fillForm`, plus a `fileFieldName` param on the internal multipart builder (the `/api/v1/form/*`
  endpoints use `"file"`, not the `"fileInput"` convention every other endpoint uses — handled
  explicitly, not papered over). 13 new routes under `app/api/pdf/`: `protect`, `unlock`, `repair`,
  `crop`, `page-numbers`, `convert-to-pdfa`, `image-to-pdf`, `convert-to-powerpoint`,
  `convert-to-excel`, `office-to-pdf`, `convert-to-markdown`, `form-fields`, `form-fill` — all follow
  the existing local-FormData-to-Stirling pattern (`rotate`/`watermark`'s shape), not the newer
  Vercel-Blob merge path. `app/pdf/page.tsx`: gallery entries + `FileOpSection` panels for the above, a
  new "Translate" preset on the existing Ask-Claude panel (reuses `/api/pdf/analyze`, no new backend),
  a bespoke `FormFillSection` (list fields → fill by name → optional flatten), and a bespoke
  `ComparePdfSection` wrapping new `components/pdf/ComparePdf.tsx`. Added dependency `pdfjs-dist@6.1.200`
  for Compare PDF — a 100% client-side, dynamically-imported (`ssr:false`) page-render + pixel-diff
  viewer, since Compare PDF has no Stirling endpoint to wrap (confirmed against source in the plan).
- **Decided:** Every Stirling field default was taken from the actual Java request DTOs (fetched from
  GitHub source, not guessed) — `AddPageNumbersRequest`, `CropPdfForm`, `PdfToPdfARequest`,
  `AddPasswordRequest`, `ConvertToPdfRequest`, `PDFWithPageNums`, `GeneralFile`, `PdfToPresentationRequest`
  — continuing the ADR-019/020/025 practice of not repeating the watermark/cert-sign "no working
  default" bug class. Compare PDF's diff uses a plain per-channel pixel-threshold (32/255) rather than
  a perceptual/structural diff algorithm — simplest thing that produces a genuinely useful highlight,
  proportionate to a one-shot build with no live-verification loop.
- **Deviations:** The plan's execution doc assumed job `type` strings like `pdf/protect`; actual code
  follows the codebase's real convention (bare `protect`, no module-prefix duplication, since `module`
  is already a separate DB column) — caught by re-reading `rotate`/`watermark`/`sign` routes before
  writing new ones, not by following the execution doc literally. The execution doc was also written
  against `FileOpSection`'s flat-list shape from an older STATUS.md description; actual current
  `app/pdf/page.tsx` uses a `ToolGallery` + `?tool=` query-param pattern (from unfinished, uncommitted
  work already in the tree) — implementation followed the real current file, not the stale doc.
- **Known issues / next steps:** **No live verification was performed** — no Docker Stirling container
  was run, no browser test, no new unit tests, per explicit user instruction. `bunx tsc --noEmit` and
  `bun run build` are clean; that is the extent of what was checked. Specific risk areas flagged for
  the user's manual pass: (1) the ADR-025 version-drift risk — field names were confirmed against
  Stirling's GitHub `main`, which may not match whatever `stirlingtools/stirling-pdf:latest` resolves
  to; (2) `/api/v1/form/fill`'s `data` part is sent as a `Blob` with `type: 'application/json'` under
  Spring's `@RequestPart byte[]` binding — plausible but unverified; (3) Compare PDF's pdfjs worker is
  loaded from a pinned `unpkg.com` CDN URL, not bundled — untested in this environment's network/CSP
  conditions. None of this blocks the build; all three are exactly the kind of thing a real run surfaces
  fast and cheaply fixes (see STATUS.md's fast-follow entry for the full file list).

### 2026-07-22 — PDF feature-parity plan against iLovePDF (planning only, no code)
- **Changed:** Nothing in code. Added `refdocs/plans/2026-07-22-pdf-feature-parity.md` and its
  execution doc, plus ADR-025 in `DECISIONS.md`.
- **Decided:** A feature-by-feature comparison against iLovePDF (via `Design/OmniX Mockup.html`)
  found 11 real PDF capability gaps (protect/unlock, PDF/A, JPG→PDF, page numbers, crop, repair,
  PDF→PowerPoint/Excel, Office→PDF, Translate, PDF→Markdown, Forms fill, Compare PDF) never
  deliberately scoped. Endpoints were verified against the live Stirling-Tools/Stirling-PDF GitHub
  source before committing them to the plan (ADR-019/020 practice), rather than guessed. Scoped into
  four phases (A: password/hygiene, B: LibreOffice format round-trip, C: Claude-instruction variant +
  trivial convert, D: Forms/Compare as their own design passes) — see ADR-025 for full reasoning.
- **Deviations:** None — this is new scope, not a deviation from an existing plan.
- **Known issues / next steps:** `docker-compose.yml` pins `stirlingtools/stirling-pdf:latest`, a
  floating tag; the upstream repo has restructured significantly since the `v2.13.1` last
  live-verified (2026-06-20), so every endpoint in the plan needs a live re-check against the actual
  running container before implementation, not just against GitHub `main`. New endpoints also inherit
  the current hosted/Vercel-migration gap — Stirling-dependent PDF functions stay local-dev-only until
  the planned Cloud Run worker exists (see the two entries below). No implementation work has started.

### 2026-07-22 — Focused card-to-tool workflow
- **Changed:** Removed duplicate home-page category filters and converted each module landing page into a function-card gallery: PDF (14), Video (9), Image (3), and Face (3). Selecting a card now opens only that function's workspace via its module URL and provides an explicit back-to-gallery link. Home cards now point straight to their relevant focused tool.
- **Decided:** Retained the persistent global module bar as the sole cross-module navigation and made category pages tool galleries, matching the supplied reference's one-card-per-function flow without duplicating navigation controls.
- **Verified:** `bunx tsc --noEmit`, 103 automated tests, local production build, and Vercel production build pass. Browser-verified PDF's 14-card gallery → single Merge workspace, plus Video/Image/Face galleries with 9/3/3 cards after hydration.

### 2026-07-22 — Implemented OmniX brutalist design system
- **Changed:** Replaced the starter dark/minimal interface with the supplied OmniX design system: Archivo Black / Work Sans / Space Mono typography, light brutalist shell, border-only hierarchy, responsive navigation, module color rails, square controls, and redesigned login. Added the interactive home tool grid, filters, locality badges, and visible cost labels; styled PDF, Video, Image, Face, and Dashboard surfaces consistently without changing their underlying workflows.
- **Decided:** The home shell uses an honest personal-workspace indicator and links to Dashboard for spend rather than reading the local ledger dynamically in Vercel, because the local database is not a durable hosted service yet. This keeps the home page reliable in production.
- **Verified:** `bunx tsc --noEmit`, 103 automated tests, and Vercel production build pass. Browser-verified production sign-in, home rendering (white background + Archivo Black), all 10 cards, and client-side category filtering.

### 2026-07-22 — Configurable PDF merge order and output name
- **Changed:** The Merge PDFs panel now displays selected files in their exact merge order, with Up/Down controls. It also provides an optional output filename field; `.pdf` is supplied automatically when omitted.
- **Decided:** Output files use a unique private Blob folder while retaining the requested filename as the Blob basename, so a secure signed download retains the human-friendly name without collisions.
- **Verified:** 103 tests pass; TypeScript and production build pass. Production smoke test uploaded two PDFs in reverse order, verified the output page dimensions preserved that order, and confirmed `Quarterly report.pdf` in the download header.

### 2026-07-22 — Large hosted PDF merge via private Vercel Blob
- **Changed:** Added the constrained `/api/pdf/upload` client-upload handler and updated the PDF merge UI to send each input directly to private Vercel Blob. `/api/pdf/merge` now retrieves the staged files, merges them with `pdf-lib`, writes the result back to private Blob, and returns a five-minute signed download URL.
- **Decided:** Keep merge inputs ephemeral (delete them after a successful merge) and use a short-lived, pathname-scoped download grant for outputs. This removes the Vercel Function 4.5 MB request/response bottleneck without making personal PDFs public.
- **Verified:** `bun run test` — 103 pass / 0 fail; `bunx tsc --noEmit` and `bun run build` clean. Deployed production successfully and completed both direct-Blob and browser-client-equivalent authenticated upload → merge → signed-download smoke tests; each returned a valid two-page PDF.
- **Known issues / next steps:** Large PDF operations other than merge still depend on the planned Cloud Run PDF worker.

### 2026-07-22 — Branded owner login and Vercel-native PDF merge
- **Changed:** Replaced the browser Basic Auth prompt with `/login`, a password form, a signed HTTP-only owner-session cookie, and sign-out control. Converted `/api/pdf/merge` to a `pdf-lib` implementation that runs directly in a Vercel Function and returns an immediate PDF download; the PDF page now handles that download response.
- **Decided:** Merge is a safe small PDF operation to run serverlessly. The remaining Stirling-dependent PDF functions stay explicitly unavailable in the hosted app until the planned Cloud Run worker exists.
- **Verified:** `bun run test` — 103 pass / 0 fail; `bunx tsc --noEmit` and `bun run build` clean. New tests verify signed session tamper rejection and a real two-document PDF merge. Production smoke test signed in through `/api/auth/login`, merged two generated PDFs through `/api/pdf/merge`, received an `application/pdf` attachment, and validated the result contains two pages.
- **Known issues / next steps:** Do not represent other PDF/video local-service functions as Vercel-ready yet; they still need the planned Cloud Run workers.

### 2026-07-21 — First persistent Vercel deployment and owner access gate
- **Changed:** Created and linked the `azimlearnings-projects/omnix` Vercel project to `Azimlearning/OmniX`; deployed production at `https://omnix-phi.vercel.app`. Added Next.js 16 `proxy.ts`, an optional local / fail-closed hosted owner gate, and an environment template. Added Production-sensitive values for the owner password and the locally configured Anthropic, OpenAI, Gemini, fal, and Hugging Face provider keys; laptop-only Stirling and FFmpeg settings were deliberately not copied.
- **Decided:** ADR-024 uses Vercel deployment protection plus app-level Basic Auth as a simple defence-in-depth single-owner boundary. The app's code is also directly deployed from the current workspace; commit/push the changes before relying on Git-triggered deployments for later updates.
- **Verified:** local `bun run test` (101 pass), TypeScript, and production build all pass with the new Proxy route. Vercel reported both production deployments `READY`; external anonymous probes reach Vercel's own sign-in barrier before the application proxy, as intended.
- **Known issues / next steps:** Vercel Blob/Neon and Cloud Run workers are still required for durable files/history and PDF/FFmpeg workflows. Image/managed AI keys are available in Production, but local SQLite/workspace paths must not be treated as persistent hosted storage until the migration is provisioned and switched on.

### 2026-07-22 — Fix hosted owner-gate HTTP header compatibility
- **Changed:** Replaced the Unicode em dash in the `WWW-Authenticate` realm in `proxy.ts` with an ASCII-only value.
- **Why:** Vercel's Web Handler rejects non-Latin-1 HTTP header values, which caused protected hosted requests to fail with a 500 after deployment routing was corrected.
- **Verified:** Identified from the production runtime log (`ByteString` conversion error at character value 8212); redeployment follows this correction.

### 2026-07-21 — First implemented Vercel/Cloud Run production-migration slice
- **Changed:** Added local/Blob asset storage and SQLite/Neon job-repository adapters, Neon production schema, Cloud Tasks payload dispatch, signed worker callbacks, and a private FFmpeg Cloud Run worker scaffold. Image generate/edit/canvas plus dashboard, job polling, and safe downloads now use portable logical asset keys. `video/trim` switches to a durable Blob → Neon → Cloud Tasks → Cloud Run path only when production variables are explicitly enabled; its original local runner remains default.
- **Decided:** ADR-023 adopts adapter-first migration and video trim as the worker canary. `@google-cloud/tasks` is a Next.js server-external package because its dynamic gRPC dependencies cannot be bundled by Turbopack.
- **Deviations:** Direct browser-to-Blob uploads, owner authentication, data import, the PDF worker, and remaining route migrations are intentionally not claimed complete; they need the owner-provisioned staging resources and further implementation.
- **Verified:** `bun run test` — 101 pass / 0 fail; `bunx tsc --noEmit` clean; `node --check deploy/media-worker/server.mjs` clean; `bun run build` clean. The pre-existing non-fatal Turbopack NFT warning remains limited to the legacy workspace reader.
- **Known issues / next steps:** Provision Vercel Blob, Neon, Google Cloud Tasks/Run, the service account/IAM, and owner auth; run the `deploy/neon/001_omnix.sql` migration; deploy the media worker privately and perform the trim staging smoke test before moving additional binary workloads.

### 2026-07-21 — Vercel production-migration plan and execution sequence
- **Changed:** Added `refdocs/plans/2026-07-21-vercel-production-migration.md` and its execution companion. They map the actual current dependencies — local filesystem outputs, SQLite, in-process jobs, Stirling JAR, FFmpeg, and Playwright — to a staged Vercel-led production architecture without changing application code yet.
- **Decided:** ADR-022 records the proposed hybrid boundary: Vercel + Blob + Neon Postgres for the public app/data, Cloud Tasks for durable dispatch, and private scale-to-zero Cloud Run workers for binary workloads. Local adapters remain during migration and for developer fallback.
- **Deviations:** None; this is planning only. The existing completion/live-verification plan remains valid and should be completed before production cutover where practical.
- **Known issues / next steps:** Owner must create/budget the external accounts and choose deployment region/identity details during Phase A. No production code or infrastructure has been created by this planning session.

### 2026-07-21 — P4 Stage C + P5 completion implementation
- **Changed:** Added plan/execution records, async consent-gated video face swap, documented fal PixVerse Swap provider, optional RunPod FaceFusion worker provider, FFmpeg visible video watermark, generic job polling, and the video face-swap UI. Added `/dashboard` with ledger-derived spend/history, provider-chain visibility, and job-id-only workspace downloads. `bun run test` now intentionally scopes to OmniX `config/` and `lib/` tests instead of discovering vendored upstream suites.
- **Decided:** ADR-021 records the documented managed schema and the separate explicit FaceFusion worker contract. The safety boundary remains route-enforced and lane-independent.
- **Deviations:** The final interactive all-module click-through and paid/service live runs need the account-holder actions listed in the completion roadmap; they remain explicit gates rather than being claimed complete.
- **Verified:** `bun run test` — 97 pass / 0 fail; `bunx tsc --noEmit` clean; `bun run build` succeeds with `/dashboard`, `/api/jobs/[id]`, `/api/workspace/download`, and `/api/face/swap-video` registered. Turbopack retains a non-fatal NFT trace warning for the deliberately dynamic, validated workspace-output reader.
- **Known issues / next steps:** Fund fal, enable Gemini billing, deploy/configure RunPod image + FaceFusion endpoints, start Docker, then complete the batched live-verification checklist in `refdocs/execution/2026-07-21-p4-stage-c-p5-polish.md`.

### 2026-06-24 — P4 Stage B: face-swap backend with the consent/watermark safety boundary enforced in the route; fal-ai/face-swap schema flagged ASSUMED (its PRD-cited fallback is now deprecated)
- **Changed:** New `lib/face/watermark.ts` (`applyWatermark`) — composites a real, visible bottom-right text watermark (SVG, drawn via `sharp`) plus an EXIF `ImageDescription` tag onto a result image; fully unit-tested with zero network (`lib/face/watermark.test.ts` generates its own synthetic images via `sharp({create:...})`). New `lib/providers/fal-faceswap.ts` (`createFalSwapFace`) — same DI-factory shape as every other provider (`fal.ts`, `runpod.ts`): uploads both images via `fal.storage.upload`, calls `fal-ai/face-swap` with `{ base_image_url, swap_image_url }`, expects `{ image: { url } }`. New `swapFaceChain` in `config/providers.ts` (the Cloud-GPU FaceFusion entry is a `TODO` for Stage C). New `app/api/face/swap/route.ts` — same synchronous request/response pattern as `/api/image/generate`/`edit` (fal's swap is a single fast call, not a multi-minute encode, so no `startJob`/poll). New `FaceSwapSection` on `app/face/page.tsx` — two file inputs, a highlighted consent checkbox with real reminder text, a watermark toggle (defaulted **on**), submit disabled until consent is checked.
- **Found (a real, useful gap in the PRD's own plan):** researched `fal-ai/face-swap`'s current input schema and found **no live, primary-source documentation** — fal.ai's own `/api` pages 404'd without auth at research time. More importantly, the PRD's explicitly-cited fallback option, `easel-ai/advanced-face-swap`, is now confirmed **deprecated** ("This model is no longer supported," per fal's own page) — so one of the PRD's two named face-swap options is already gone. Implemented `fal-faceswap.ts` against the most consistent field-naming convention observed across fal's other still-active image models, and flagged the assumption explicitly in code comments and ADR-019 — same posture as RunPod's worker-output normaliser (ADR-017): build + unit-test now, reconfirm the exact schema at live-verification time.
- **The safety boundary is real code, not a UI nicety:** the consent + watermark logic lives in the **route**, not just the React component — so it can't be bypassed by a different client calling the API directly. A swap request is refused with a 400 *before any provider call* unless `consent:'true'`; the output is watermarked by **default** (must explicitly pass `watermark:'false'` to skip it — opt-out, not opt-in).
- **Verified:** `bunx tsc --noEmit` + `bun run build` clean (`/api/face/swap` + `/face` registered). `bun test lib config` → **89 pass, 0 fail** (9 new: 5 watermark cases — dimensions preserved, watermark region pixel-diffed as changed, a far corner visually unaffected within compositing rounding noise, EXIF tag present with default and custom text — and 4 fal-faceswap provider cases against a fake client). **Live-verified the consent gate against the real dev server**, generating synthetic test images via `sharp`: missing consent and `consent:'false'` both → clean 400 with the consent message, never reaching fal; `consent:'true'` → correctly reached the real, authenticated fal API and got `Forbidden` — the *same* known "exhausted balance" gate already tracked for `generateVideo` (see [[deferred-api-key-integrations]]), which actually proves two things at once: the consent gate discriminates correctly, and the fal client/auth wiring is correct. The exact swap *result* (and whether the assumed schema is right) remains unverified pending account funding.
- **Decided:** see **ADR-019** — consent/watermark enforced in the route (not just the UI), watermark-as-metadata-tag rather than full cryptographic C2PA Content Credentials (a separate, much larger spec — explicitly out of scope), and proceeding with an ASSUMED fal schema rather than blocking Stage B on an unconfirmable API surface.
- **Deviations:** None from the P4 plan's Stage B scope. The fal-schema uncertainty was discovered during implementation, not anticipated in the plan — now documented in ADR-019 and flagged in code.
- **Known issues / next steps:** Live face-swap verification needs (a) the fal account funded and (b) the `fal-ai/face-swap` schema reconfirmed against a real response — if wrong, only `fal-faceswap.ts`'s request/response mapping needs correction. Stage C (video swap + Cloud-GPU FaceFusion, layering onto the P3.5 `gpu` lane) is not started.

### 2026-06-24 — P4 Stage A: real-time browser AR (webcam → MediaPipe FaceLandmarker → face-mesh overlay), browser-verified
- **Changed:** Wrote the P4 plan (`refdocs/plans/2026-06-24-p4-face-ar.md`, grounded in PRD §5.4 / ADR-007 / D-10/D-15/D-16) and Stage A execution doc (`refdocs/execution/2026-06-24-p4-stage-a-browser-ar.md`). `bun add @mediapipe/tasks-vision`. New `components/face/ARStage.tsx` (`'use client'`): `getUserMedia` → `FaceLandmarker.createFromOptions` (CDN-hosted WASM + model) → a `requestAnimationFrame` loop calling `detectForVideo` and drawing either a face-mesh overlay (tesselation/oval/eyes/lips via `FaceLandmarker`'s static connection sets) or raw landmark dots onto a `<canvas>` over the `<video>`; clean teardown (cancel RAF, stop `MediaStream` tracks, `FaceLandmarker.close()`) on Stop and on unmount. Declared a local `LandmarkConnection` type since MediaPipe's own `Connection` type isn't exported (`tsc` caught it). Replaced the `app/face/page.tsx` placeholder with a real page (dynamic-imports `ARStage` with `ssr:false`, same guard as P2's Konva canvas) plus a privacy note that the video never leaves the machine — true, since this is 100% client-side WASM.
- **Verified (Playwright MCP, the same browser-automation path that closed P3):** granted a fake camera via `context.grantPermissions(['camera'])`; Start → "Running." + live face-count display; switched the filter dropdown (mesh ↔ dots) cleanly; Stop → "Camera off."; restarted successfully (start→stop→start without throwing). Confirmed the 1-2 console "errors" present throughout are MediaPipe/TFLite's own internal init logging (`Created TensorFlow Lite XNNPACK delegate for CPU`, GL-context/feedback-manager messages) at `console.error`/`console.warn` level, not real errors — read the literal message text to confirm. `bunx tsc --noEmit` + `bun run build` clean (`/face` registers). `bun test` unaffected (Stage A has zero server-side surface — no route/job/provider — by design, per PRD's browser-tier split).
- **Decided:** No new ADR — Stage A is a direct application of the PRD's already-settled browser-AR-ships-first decision (D-18) and the existing P2 dynamic-import-`ssr:false` pattern, not a new architectural fork.
- **Deviations:** None from the Stage A execution doc.
- **Known issues / next steps:** The headless test browser's camera is synthetic/no-signal, so "faces detected: 0" during verification is the *expected* result (proves the pipeline runs end-to-end; a real webcam+face would show non-zero counts via the identical code). **Stage B (`swapFace` provider + route + the consent/watermark safety boundary) and Stage C (video swap + Cloud-GPU FaceFusion) are not started** — Stage B's safety boundary work is explicitly load-bearing, not a nicety, per ADR-007/D-10/D-15/D-16.

### 2026-06-24 — Hugging Face Inference added as a managed image fallback provider (ADR-018)
- **Changed:** `bun add @huggingface/inference` (v4). New `lib/providers/huggingface.ts` (+ tests) — `createHfGenerateImage` DI factory calling `InferenceClient.textToImage({ model, inputs }, { outputType: 'blob' })` → `Buffer`, default model `black-forest-labs/FLUX.1-schnell` (overridable via `HF_IMAGE_MODEL`); text-to-image only (throws on a source-image edit so `runChain` falls through to Gemini/OpenAI); inert without `HF_TOKEN`. Wired into `generateImageChain` as a `managed` entry **after** Gemini/OpenAI, **before** the RunPod `gpu` last-resort. `config/env.ts` + `.env.local.example`: `HF_TOKEN`, `HF_IMAGE_MODEL`.
- **Decided (ADR-018):** HF Inference is a cheap, broad managed fallback that also reaches open-weight models (FLUX/SDXL) via HF's provider routing. Used the **TS** `@huggingface/inference` client (in-process in the route handler) rather than the Python `huggingface_hub` the docs linked — right runtime for this Next.js/TS app, no extra process; the `huggingface_hub` CLI remains a useful local tooling aid (auth/downloads) but isn't part of the app runtime, which only needs `HF_TOKEN`. Positioned as a fallback (not primary — D-04 keeps Gemini primary).
- **Verified:** `bunx tsc --noEmit` + `bun run build` clean; `bun test lib/providers` → 32 pass / 0 fail (4 new HF cases: prompt→`inputs` mapping + model-tagged provider name, default model, edit-request throws, empty-image throws). Added as a single-provider expansion under the existing router pattern (no full plan doc — proportionate to a one-file mechanical addition).
- **Known issues / next steps:** **HF live-verification is gated on an `HF_TOKEN`** (free tier → PAYG; fits pay-per-use). Model availability on HF's routed providers shifts, so the default model is env-overridable. To actually exercise HF in the chain you'd need Gemini+OpenAI to both fail (HF is a fallback) or temporarily reorder; that's a deliberate positioning choice, not a gap.

### 2026-06-24 — P3.5 Cloud-GPU lane MVP built (RunPod Serverless image provider + "use unrestricted" toggle); live GPU run gated on a RunPod account
- **Changed (per the P3.5 plan/execution docs + ADR-017):** (1) `lib/providers/router.ts` — added `filterChainByForce(chain, force?)`, a pure pre-filter that powers the "use unrestricted" toggle (`force:'gpu'` keeps only `kind:'gpu'` entries, `force:'local'` only local, `undefined` returns the chain *by identity* so the default path is provably unchanged); `runChain` itself untouched. (2) `lib/providers/runpod.ts` — new RunPod **Serverless** provider, a DI factory mirroring `fal.ts`: submit `POST /v2/{endpoint}/run` → poll `GET /v2/{endpoint}/status/{id}` until `COMPLETED`/`FAILED` → normalise the worker `output` (base64 or result-URL) to a `Buffer`; `costEstimate` = `executionTime × ratePerSecond`; real singleton throws a clear "not configured" error if `RUNPOD_API_KEY`/endpoint are unset. (3) `config/env.ts` — `runpodApiKey`/`runpodImageEndpointId`/`runpodRatePerSecond` accessors (+ `.env.local.example`). (4) `config/providers.ts` — appended `{ name:'runpod-comfyui-flux', kind:'gpu', run: runpodGenerateImage }` **last** in `generateImageChain` (managed stays default). (5) `app/api/image/generate/route.ts` — accepts optional `force:'gpu'|'local'`, applies `filterChainByForce` before `runChain`; validates the value (400 on garbage). (6) `app/image/page.tsx` — a "Use unrestricted (Cloud-GPU)" checkbox on the Generate section that sends `force:'gpu'`.
- **Tests:** `filterChainByForce` (4 cases incl. forced-but-empty → `AllProvidersFailedError`) and `runpod.ts` (6 cases: poll-to-COMPLETED with base64, bare-base64 output, URL download, FAILED→throws, poll-budget exhaustion, no-image-in-output) — all with a fake client + no-op sleep, no key/network. `bun test lib config` → **76 pass, 0 fail**. `bunx tsc --noEmit` + `bun run build` clean.
- **Live-verified against the dev server (everything except the actual GPU call, which needs an account):** default path (no `force`) still routes to managed — produced a real PNG via `openai-gpt-image-1` ($0.011), never touched RunPod; `force:'gpu'` with no RunPod config → clean `failed` job, error `All providers failed: runpod-comfyui-flux (RunPod GPU lane not configured…)` (proving the chain filtered to GPU-only and did *not* silently fall back to managed); invalid `force` → 400.
- **Decided:** see **ADR-017** (logged with the planning) — RunPod Serverless + async-poll (not `/runsync`); toggle as a pure filter, not new `runChain` logic; MVP proves the lane on image only. No new decisions beyond that ADR.
- **Deviations:** none from the execution doc (G1→G6 as written; G7's live GPU run is the one gated item).
- **Known issues / next steps:** **The live GPU image is unverified** — needs `RUNPOD_API_KEY` + a deployed/community Serverless Flux/SDXL endpoint id + funding (identical gate to fal `generate`). Worker `output` shape is worker-specific and may need a one-line tweak in `runpod.ts`'s normaliser once a concrete endpoint is pinned (ASSUMED in ADR-017). Deferred same-shape follow-ons: `generateVideo` GPU (Wan) entry, and `swapFace` GPU (FaceFusion) which belongs to **P4** behind the consent/watermark boundary.

### 2026-06-22 — P3-UI Stages A/B/C interactively browser-verified (Playwright MCP); Stage A browser test found+fixed a TooltipProvider crash + 2 missing-asset 404s
- **Context:** The Playwright MCP browser-automation server came online this session — the first time real in-browser UI verification was possible. Used it to close the "built but UI-unverified" caveat that Stages A/B/C had all carried in `STATUS.md` (every prior session only had HTTP/curl-level checks). Drove all three stages through an actual browser against the running dev server.
- **Found + fixed (Stage A — two bugs the HTTP smoke test structurally could not catch, because SSR returned 200 while the *client* render crashed):** (1) **`` `Tooltip` must be used within `TooltipProvider` `` runtime crash** in `components/video/opencut/components/editor/panels/assets/tabbar.tsx` — took down the whole editor to the Next.js error boundary the moment the AssetsPanel mounted. Root cause: OpenCut's upstream root layout (`vendor/opencut/apps/web/src/app/layout.tsx`) wrapped the entire app in a `<TooltipProvider>`, but OmniX mounts the editor under its *own* root layout, so the port never carried that provider over; the assets tab bar (and other panels) render bare Radix `Tooltip`s that require a provider ancestor. Fixed by wrapping the editor route (`app/video/editor/[project_id]/page.tsx`) in `<TooltipProvider>` — scoped to the editor, not global; the child panels that have their *own* nested `TooltipProvider` are unaffected (Radix allows nesting). (2) **Two missing-asset 404s** (`/effects/preview.jpg`, `/fonts/font-atlas.json`) — OpenCut's editor fetches these at runtime (the font atlas backs text rendering), but the port had stripped all of OpenCut's `public/`. Copied `vendor/opencut/apps/web/public/{effects,fonts}` (2.4M) into OmniX's `public/`. After both fixes the editor is fully functional with **zero console errors**.
- **Verified through the real browser (Playwright MCP):** **Stage A** — projects list → create project → editor mounts → switched assets-panel tabs (Media/Sounds/Text/Stickers/Effects/… — the exact `tabbar.tsx` buttons that had been crashing) → added a text element → it appeared as a clip on a new Text track → selected it → Properties panel populated with the full text control set (Content/Font/Size/Color/Align/Weight/…) → preview canvas rendered the text with transform handles. **Stage B** — with that text element on the timeline, clicked Export → export dialog (MP4/H.264, High quality, audio) → Export → "Saved to: …opencut-export-….mp4" shown in-dialog; `ffprobe` confirmed a real **1920×1080, 5.0s, H.264** MP4 on disk. **Stage C** — filled the `/video` MotionForge form (text + 12 frames) → Render → progress bar → "Done." + "Saved to: …motionforge-….mp4 · motionforge-playwright"; `ffprobe` confirmed a **1280×720, 30fps, 12-frame** MP4. All three with zero console errors.
- **Changed:** `app/video/editor/[project_id]/page.tsx` (added scoped `TooltipProvider`); added `public/effects/` + `public/fonts/` (copied from vendor). `bunx tsc --noEmit` clean. **Also (Track 2 — next-phase planning, no code):** wrote the P3.5 Cloud-GPU lane plan (`refdocs/plans/2026-06-23-p3.5-cloud-gpu-lane.md`) + execution doc (`refdocs/execution/2026-06-23-p3.5-cloud-gpu-lane.md`) and logged **ADR-017** (RunPod Serverless async-poll provider mirroring `fal.ts`; the "use unrestricted" toggle as a pure `filterChainByForce` pre-filter so `runChain` stays untouched; MVP proves the lane on image generation only; live-verification gated on a RunPod account, same posture as fal/Gemini). Grounded in the actual provider-router code (`runChain` already supports `kind:'gpu'`) and ADR-006/010.
- **Decided:** Scope the `TooltipProvider` to the editor route rather than OmniX's global root layout — the tooltips are an editor-only concern, and OmniX's other modules (PDF/Image/Face) have no need for a global Radix tooltip context. No new ADR (this is restoring a provider the port dropped, not a new architectural choice).
- **Result:** **P3 Video Editor is now fully done** — backend live-verified earlier, and all three P3-UI stages built AND interactively browser-verified. The only remaining unverified P3 item is `generate` (blocked on fal account balance, not code). Next phase: **P3.5 Cloud-GPU lane** (planning started this session).
- **Known issues / next steps:** Still outstanding from P1 (unchanged): sign/HTML/Markdown against a live Stirling container (needs Docker up). `generate` awaits a fal top-up.

### 2026-06-22 — P3-UI Stage C: MotionForge genuine server-render pipeline (Playwright + FFmpeg), two real bugs found and fixed
- **Changed:** Built a real headless server-render pipeline for MotionForge (a Remotion-style React video-composition library at `vendor/motionforge`) per the user's explicit choice to build the missing server-render path rather than embed it client-side only. Wrote a plan + execution doc (`refdocs/plans/2026-06-22-p3-ui-stage-c-motionforge-render.md`, `refdocs/execution/2026-06-22-p3-ui-stage-c-motionforge-render.md`) that supersedes the Stage C paragraph in the original P3-UI plan (its `mini-services/`-as-ready-engine assumption was wrong). Ported `core/context.tsx`, `core/types.ts`, `utils/animation.ts`, and `animations/KineticTypography.tsx` into `components/video/motionforge/` (one broken relative import fixed — vendor's `'../../core/context'` needed to become `'../core/context'` at the new, shallower path). New `app/video/motionforge-render/page.tsx`: a render-target route that mounts `KineticTypography` inside `FrameProvider`, frozen at a controllable frame, exposing `window.__omnixSetFrame`/`window.__omnixRenderReady` so one long-lived Playwright page can be driven frame-by-frame. New `scripts/motionforge-capture.mjs` (plain ESM, run via `node`) does the actual `chromium.launch()` + per-frame `page.evaluate(setFrame)` → `waitForFunction(ready)` → `page.locator('#motionforge-stage').screenshot()` loop, writing `frame-%06d.png` to a tmp dir and reporting progress via stdout lines. `lib/motionforge/renderer.ts` spawns that script as a child process and parses its progress output. New `framesToVideo()` on `lib/ffmpeg/client.ts` assembles the PNG sequence into an MP4 via `-framerate <fps>` input + `libx264`/`yuv420p` output (unit-tested: 9/9 `bun test lib/ffmpeg/client.test.ts` pass). New `app/api/video/motionforge-render/route.ts` validates input and wires through `lib/video/runner.ts`'s `startJob` (progress split 0–90% capture / 90–100% encode), exactly like the existing FFmpeg ops. New `MotionForgeSection` on `app/video/page.tsx` (text input, frame-count input, progress bar, poll loop — same shape as the page's other sections). Installed `playwright` as a **production** dependency (it runs at request time, not just in dev tooling) plus `bunx playwright install chromium`.
- **Found and fixed (three real bugs, none visible until the actual route was exercised — two at runtime, one only at `bun run build` time):** (1) **Bun/Playwright launch incompatibility** — `chromium.launch()` hung for its full default timeout (confirmed at both 30s and a raised 180s) whenever called from code running inside this project's Bun-hosted dev server process, while the identical call via a standalone `node` script resolved immediately. Root cause: Playwright's default browser launch uses a pipe-based (fd-based) CDP transport that Bun's `child_process` implementation doesn't handle correctly — a known class of Bun/Playwright incompatibility, not a bug in this code. Fixed by relocating the actual Playwright driving into a capture script (now `lib/motionforge/capture-script.mjs`), spawned as a literal `node` child process from `lib/motionforge/renderer.ts` — Bun keeps hosting the Next.js dev server and route handler; a real Node process does the one thing Bun can't. (2) **React state-equality bail-out** — once (1) was fixed, the capture loop still hung, this time specifically on frame 0: the render-target page kept the current frame in plain `useState(initialFrame)`, and the capture loop's first call sets the frame back to its already-current value (0), so React skips the re-render (`setState` no-op on an unchanged value), and the `useEffect` that flips `window.__omnixRenderReady` back to `true` never reruns — `waitForFunction` then waits forever for a flag that's stuck `false`. Fixed by tracking `{frame, gen}` instead of bare `frame`, keying the readiness effect on the monotonically increasing `gen` so it always reruns regardless of whether the frame value repeats. (3) **Turbopack production-build failure** — `bun run build` failed with "Module not found: Can't resolve <dynamic>" pointed at the `spawn('node', [scriptPath, config], ...)` call: Turbopack statically traces `child_process.spawn()`'s script-path argument (for serverless file-bundling, similar to how it handles `fork()`/`new Worker(url)`) and hard-errors when it can't fully resolve the path at build time — tried a `process.cwd()`-based path, a parent-traversing relative path, a same-directory join, and a `turbopackIgnore` magic comment; all hit the identical error (dev mode never hit it since Turbopack's dev server doesn't do this trace). Fixed by obtaining `spawn` via `eval('require')('child_process').spawn` instead of a static `import { spawn } from 'child_process'` — this removes the call from Turbopack's static binding analysis entirely, since it no longer resolves through a traceable import. A `--webpack` fallback build was tried first and rejected (OpenCut's `opencut-wasm` dependency needs WebAssembly experiments webpack doesn't enable by default — switching the whole project off Turbopack would have meant configuring WASM support project-wide for one unrelated module).
- **Verified:** `bunx tsc --noEmit` clean across the whole project. `bun run build` clean (all 30 routes including `/api/video/motionforge-render` and `/video/motionforge-render` registered). Live end-to-end against the real dev server (not just unit tests, and re-confirmed after the build fix): POST `/api/video/motionforge-render` with `durationInFrames:5` → polled to `done` → `ffprobe` confirmed a real 1280×720, 30fps, 0.167s MP4 with exactly 5 frames; `durationInFrames:45` → `ffprobe` confirmed 1.5s, 45/45 frames; `durationInFrames:8` (post-build-fix regression check) → `done` with a real output path. Confirmed the temp frame directories (`workspace/video/tmp/motionforge-<uuid>/`) were cleaned up after every job (`cleanupFrames`), with all final MP4s landing correctly in `~/OmniX/workspace/video/`. `bun test` for OmniX's own code (excluding the unrelated, pre-existing 18 failures inside the git-ignored `vendor/opencut` raw clone — same scope already excluded from `tsc` per ADR-015): 31/31 pass.
- **Decided:** Build a real Playwright headless-browser renderer rather than reuse MotionForge's own in-browser `VideoExportManager.exportVideo()` (a complete, working client-side exporter discovered while reading the vendor source) — that exporter's canvas-capture path is robust only for canvas/WebGL compositions; for DOM/CSS compositions like `KineticTypography` it falls back to a fragile SVG-`foreignObject` hack. A real headless browser screenshot is reliable for both. Scope deliberately narrow: `KineticTypography` only for this MVP; the other 8 MotionForge effects are deferred as a future data-driven registry entry, not a capability gap.
- **Deviations:** None from the Stage C plan doc's architecture. The two bugs above were discovered and fixed during implementation, not anticipated in the plan — both are now documented in the plan/execution docs' rationale and here.
- **Known issues / next steps:** Same browser-automation click-through gap as Stages A/B — no tool was available this session to drive the real `/video` UI through a browser, so the `MotionForgeSection` button itself is unverified at the UI-interaction level (the underlying API it calls is fully live-verified via curl/ffprobe, exercising the identical code path). A manual pass to close all three Stage A/B/C UI gaps together is the next open item before P3 is fully closed.

### 2026-06-22 — P3-UI Stage B: OpenCut export bridged to OmniX workspace + job ledger
- **Changed:** New `app/api/video/opencut-export/route.ts` — accepts a multipart `FormData` (`file`, `format`, `projectName`), writes to `~/OmniX/workspace/video/opencut-export-<uuid>.<format>`, and logs a `video / opencut-export` job (`provider: opencut-wasm-export`) **synchronously** via `createJob`/`updateJobStatus` directly (not `lib/video/runner.ts`'s async `startJob` — the WASM render already finished client-side by the time the buffer reaches the server, so there's nothing to poll; same shape as the existing `/api/image/save-canvas`). Edited `components/video/opencut/components/editor/export-button.tsx`'s `ExportPopover.handleExport`: after a successful render it now POSTs the buffer to the new route and shows "Saved to: {path}" in the popover instead of immediately triggering `downloadBuffer()`'s browser Save-As dialog; the old download call is kept only as a fallback if the POST fails, so a render the WASM exporter already completed is never silently lost.
- **Decided:** Drop the browser-download exit path on the success case rather than keep both — every other OmniX output (PDF, image, FFmpeg, fal.ai) lands silently in `~/OmniX/workspace/<module>/` with the path surfaced in-UI; a parallel Save-As dialog would have been the one inconsistent output mechanism in the app. No new ADR — this is a direct application of the existing workspace-output convention, not a new architectural fork.
- **Verified:** `bunx tsc --noEmit` clean, `bun run build` clean (`/api/video/opencut-export` registers). Curl smoke test against the running dev server: a dummy multipart POST returned a `done` job with a real `output_path`, and the file was confirmed on disk in `~/OmniX/workspace/video/` alongside the existing FFmpeg outputs; a request missing `file` correctly 400s.
- **Deviations:** None from the plan doc's Stage B paragraph (kept WASM export as-is per its stated default; added the bridge rather than a server-render path).
- **Known issues / next steps:** Same browser-automation gap as Stage A — no tool available this session to click Export in a real loaded project and watch "Saved to" appear. Flagged in `STATUS.md`. Once a manual pass closes both Stage A and B, next is Stage C (MotionForge) or P3.5 (Cloud-GPU).

### 2026-06-22 — P3-UI Stage A: OpenCut editor port de-coupled, type-clean, build-clean, HTTP-smoke-tested
- **Changed:** Finished de-coupling the OpenCut editor closure copied into `components/video/opencut/` so it type-checks and builds inside OmniX. `tsconfig.json`: added `vendor` and `**/__tests__/**` to `exclude` (vendor clones and OpenCut's own unit tests — no runner wired up for them — were drowning out real port errors). Installed 26 grep-verified dependencies via one `bun add` (skipped ~12 confirmed-unused, e.g. picked the `radix-ui` meta-package over the 14 individual `@radix-ui/react-*` packages once usage was checked) plus `@types/culori` as a dev dependency. Stripped OpenCut's marketing/feedback/changelog subsystem from the two files still reachable from the editor route (`editor-header.tsx`, `onboarding.tsx` — removed `FeedbackPopover`/`SOCIAL_LINKS`/`DEFAULT_LOGO_URL` imports, substituted OmniX copy and an existing public asset) and deleted outright the unreachable marketing files that only existed from bulk-copying whole directories (`header.tsx`, `footer.tsx`, `gitHub-contribute-section.tsx`, `landing/hero.tsx`, `landing/handlebars.tsx`); fixed two stray `router.push("/projects")` calls in `editor-header.tsx` missed by the original entry-route-only route sweep. New `app/api/sounds/search/route.ts` stubs OpenCut's Freesound-backed sound search (`{results: [], next: null, count: 0}`) since OmniX has no Freesound integration in scope. Added a link to `/video/editor` from the existing `/video` FFmpeg-tools page (`app/video/page.tsx`) so the new timeline editor is discoverable.
- **Found (real upstream bugs, not introduced by the port):** `components/video/opencut/services/storage/migrations/{runner.ts,v1-to-v2.ts}` called `IndexedDBAdapter`'s constructor and `.set()` with old positional arguments against the current destructured-object signature (confirmed via `indexeddb-adapter.ts` + the already-correct call sites in `service.ts`) — fixed all 4 call sites. `actions/keybindings/persistence.ts` imports `isShortcutKey`/`isActionWithOptionalArgs` from modules that don't export them **anywhere in OpenCut's own upstream source** (confirmed against `vendor/opencut` directly, not just our copy) — implemented both runtime guards from the underlying type definitions (`ShortcutKey` in `actions/keybinding.ts`, `TActionWithOptionalArgs`/`ACTIONS` in `actions/types.ts`/`definitions.ts`) rather than stubbing them out, since `persistence.ts` needs real validation for untrusted imported-keybindings JSON. `stickers/providers/index.ts` called `DefinitionRegistry.register()` positionally against its destructured-object signature — fixed the one call site.
- **Verified:** `bunx tsc --noEmit` clean (zero errors). `bun run build` clean — `/video/editor` and `/video/editor/[project_id]` both register as routes alongside `/api/sounds/search`. Started the dev server and confirmed `/video/editor` → HTTP 200, `/api/sounds/search` → the stub JSON, `/video` → HTTP 200, with **zero errors in the server log** for any of the three.
- **Deviations:** Task A4's planned browser smoke test (import a clip, scrub the timeline, trim, add a text overlay, confirm zero console errors) could **not** be done — no browser-automation tool (e.g. Playwright MCP) was available this session, unlike the P2 canvas session where one was. Only an HTTP/server-log-level check was possible. Flagged explicitly in `STATUS.md` rather than claimed as done.
- **Known issues / next steps:** **Interactive browser verification of `/video/editor` is the one open item for Stage A** — dev server was left running at `localhost:3000/video/editor` for a manual pass. Once that's done (or a browser tool becomes available), Stage A is fully closed. After that: Stage B (bridge OpenCut's export → OmniX's workspace/job ledger) or Stage C (MotionForge), per the Stage A plan.

### 2026-06-21 — P3 local lane LIVE-VERIFIED (5 FFmpeg ops + Whisper transcribe); fal generate blocked on account balance
- **Changed:** No code changes — this was live end-to-end verification of the P3 backend against a real dev server. Generated test media with ffmpeg (two `testsrc` clips + a manual `.srt`) and a real spoken WAV via Windows SAPI (so Whisper had actual speech, not a tone that would trip the empty-transcript guard). Ran all video endpoints, polling the `[id]` job endpoint to completion, and validated every output with `ffprobe`.
- **Verified (✅):** **trim** → 2.07s clip (start=1/dur=2, video+audio); **transcode** → 5.0s H.264/AAC; **extract-audio** → 5.0s audio-only MP3; **concat** → 9.02s (5s+4s joined); **burn-subtitles** → 5.0s with the .srt; **transcribe** → Whisper returned an **accurate SRT** matching the spoken words (`provider: openai-whisper`). Temp uploads under `workspace/video/tmp/` were auto-cleaned (0 left). The whole path — route → `startJob` async runner → fluent-ffmpeg (via `FFMPEG_PATH`, ffmpeg 8.1.1) → workspace file → SQLite ledger → poll endpoint — is proven. ADR-013's in-process async model works for real.
- **Decided / found:** **fal generate is integration-correct but the fal account is out of money.** `/api/video/generate` returned a clean `failed` job: `All providers failed: fal-ai (Forbidden)`. A direct fal REST call pinned the exact cause: `403 "User is locked. Reason: Exhausted balance. Top up your balance at fal.ai/dashboard/billing."` So the key is valid + correctly formatted (`id:secret`), the request authenticated, `runChain`→`AllProvidersFailedError`→job-failed all behaved correctly, and the error surfaced cleanly to the UI. The **only** blocker is account balance — top up at fal.ai/dashboard/billing, then re-run (exact P2-Gemini-billing parallel). Confirms our code needs no change.
- **Deviations:** None. (Used Windows SAPI to synthesize speech for a realistic transcribe test — a verification technique, not a code change.)
- **Known issues / next steps:** P3 local lane + transcribe are **done and proven**. `generate` awaits a fal top-up (no code work). Still outstanding from P1: sign/HTML/Markdown against a live Stirling container (needs Docker Desktop up — not started this session). Next build: **P3-UI Stage A** (OpenCut editor port). Disk still ~90% (watch it during Stage A's `bun install`).

### 2026-06-21 — P3 prereqs satisfied (ffmpeg + FAL_KEY); P3-UI (OpenCut/MotionForge) cloned, assessed, planned
- **Changed:** Installed **ffmpeg 8.1.1** (Gyan build via `winget install Gyan.FFmpeg`) and wired keys into `.env.local` (gitignored): `FAL_KEY` (user-provided) + `FFMPEG_PATH` fallback (winget modifies PATH but not the current shell — the explicit path makes the app work without a restart; removable once VSCode is restarted). Cloned the two carved-out P3-UI sources into `vendor/` (git-ignored): **`opencut-classic`** (corrected the source — `scripts/clone-sources.sh` was pointing at the rewrite repo `OpenCut-app/OpenCut`; classic is a *separate* repo `opencut-app/opencut-classic`, the stable one D-20 wants) and **`motionforge`**. Wrote a P3-UI plan (`refdocs/plans/2026-06-21-p3-ui-opencut-motionforge.md`) and a Stage A execution doc (`…/execution/2026-06-21-p3-ui-stage-a-opencut-editor.md`). Updated `STATUS.md` (P3-UI rows + prereqs-now-satisfied note) and `scripts/clone-sources.sh`.
- **Decided:** **"FaceHugger" is not a real product** — the user asked how to get a FaceHugger API key and opened a Hugging Face token page; confirmed against `omnix-sources.md` (already flagged it unverifiable, likely a Hugging-Face/FaceFusion mix-up). No such key exists; face swap is a **P4** concern routed through fal.ai (+ optional Cloud-GPU FaceFusion). Told the user not to create the HF token. **OpenCut integration approach** (grounded in inspecting the clone): port `apps/web`'s editor surface into OmniX as a `/video/editor` route per ADR-009 (NOT iframe/proxy), pruning auth/Drizzle/Postgres/marketing — the editor is client-heavy (canvas + WASM `@ffmpeg/ffmpeg` + IndexedDB) so it barely needs a server. Big win found: classic's `@opencut/web` is **Next 16 · React 19 · Zustand 5**, matching OmniX's stack — so the embed is viable and P3-UI is where Zustand finally gets wired (ADR-012). Staged: A = editor mounts client-only; B = bridge export → OmniX workspace/job ledger; C = MotionForge (more divergent, its own later plan).
- **Deviations:** None from code (no app code changed this session — env/keys, vendored sources, docs only). Corrected a pre-existing doc/script bug (wrong OpenCut repo in clone-sources.sh).
- **Known issues / next steps:** P3-UI **Stage A (the OpenCut editor port) is the biggest remaining piece of P3 and is planned but not built** — it starts with a dependency/import-closure mapping (Task A0) to copy exactly the editor subsystems and no auth/db/marketing code. Live-verify is now **unblocked** (ffmpeg + FAL_KEY present) but **not yet run** — the batch (P3 FFmpeg ops + fal generate, + P1 sign/HTML/Markdown which also needs Docker up) is ready on request. Watch disk (90% full, 25 GB free) once OpenCut's node_modules get installed in Stage A.

### 2026-06-21 — P3 Video Editor: full backend + native UI built (function-first), live-verify deferred
- **Changed:** Built P3 end-to-end at the code level, following CLAUDE.md "plan before build" — new plan (`refdocs/plans/2026-06-21-video-editor.md`) and execution doc (`refdocs/execution/2026-06-21-video-editor.md`) written first. Then the module: `lib/ffmpeg/client.ts` (DI'd fluent-ffmpeg wrapper — methods build a structured `FfmpegJob` for an injected `run`, so command construction is unit-tested without the binary; trim/transcode/extractAudio/concat/burnSubtitles, incl. Windows subtitles-path escaping) + test; `lib/video/runner.ts` (the async core — `startJob` returns a `jobId` immediately, runs work in-process, flips the `jobs` row on settle, tracks live progress in a module-level map) + test; `lib/video/workspace.ts` (stage uploads to `~/OmniX/workspace/video/tmp/`, cleanup); 8 routes — `/api/video/{trim,transcode,extract-audio,concat,burn-subtitles,transcribe,generate}` + the `[id]` poll endpoint; two new provider modules + chains in `config/providers.ts` — `transcribeChain` (OpenAI `whisper-1`, reuses existing key) and `generateVideoChain` (fal.ai via new `@fal-ai/client`), each DI'd + fake-client tested; `app/video/page.tsx` rebuilt from stub into a config-driven UI with multipart upload, job polling, and a progress bar. Deps: `fluent-ffmpeg` (+types), `@fal-ai/client`. `config/env.ts` gained `falKey()`/`ffmpegPath()`; `.env.local.example` documents `FAL_KEY`/`FFMPEG_PATH`/`OPENAI_API_KEY`/`GEMINI_API_KEY`.
- **Decided:** ADR-013 — async jobs run **in-process (child + poll)**, not via an external queue: required because CPU encodes take minutes (can't hold an HTTP request open), but a single-user local tool needs no Redis/BullMQ; progress is ephemeral so it lives in a `Map`, not a new SQLite column (no migration). ADR-014 — video provider chains (Whisper transcribe reuses `OPENAI_API_KEY`; fal.ai generate is the cheap default per D-12) and the fluent-ffmpeg-behind-an-injected-runner testing seam.
- **Deviations:** (1) Built trim through the async runner from the start rather than the doc's "synchronous thin slice then convert" — the runner was already green, so a sync version would have been throwaway code. (2) **Scope carved out, not skipped:** the OpenCut timeline-UI embed (plan item 9) and MotionForge programmatic gen (item 10) are deferred to a follow-on `P3-UI` — `vendor/opencut`/`vendor/motionforge` aren't cloned, they're whole-app embeds, and OpenCut is mid-rewrite (the plan flagged it for its own sub-plan). P3 here = the FFmpeg local lane + cloud chains + a native UI. (3) Per user direction, P1's deferred Stirling live-checks are batched with P3's live-verify into one later session instead of being closed first.
- **Known issues / next steps:** Offline gate green — `bun test` 65/0, `tsc` clean, `bun run build` succeeds (all 8 video routes registered). **Live-verify deferred** because prerequisites aren't on this machine: **ffmpeg/ffprobe not installed** (`winget install Gyan.FFmpeg`) and **`FAL_KEY` not acquired** (fal generate is build/test-clean but unrun — same posture as P2's Gemini-billing gap). One post-P3 session should: install ffmpeg → run trim/transcode/extract/concat/burn on a real clip; acquire `FAL_KEY` → verify generate; and re-run P1 sign/HTML/Markdown against a live Stirling container. Then: P3-UI (OpenCut embed) and/or P3.5 (Cloud-GPU). Disk still ~90% full (25 GB free) — watch it when staging large video files.

### 2026-06-20 — P2 manual canvas built & live-verified; recovered a 100%-full disk (root cause of the Docker crash)
- **Changed:** Built the P2 manual canvas editor — the last P2 function. New `components/image/ManualCanvas.tsx` (Konva via `react-konva`/`use-image`, dynamically imported into `app/image/page.tsx` with `ssr: false` since Konva touches `window` at import) covering layers (add image/text, reorder forward/backward, delete), drag + resize/rotate via a `Transformer` attached to the **Group** (not the inner image — keeps transform in sync with drag, with an `onTransformEnd` persisting scale/rotation back to state), crop (drag-rect → Apply resets canvas size and re-origins layers), per-image filters (brightness/contrast/blur/grayscale with `node.cache()`), a free-draw eraser **mask** (`destination-out` composited strokes in layer-local coords), and editable text. New `/api/image/save-canvas` route persists the stage's 2× PNG to `~/OmniX/workspace/image/` and logs a `local-canvas` job (no provider call — the pay-nothing local lane, but still job-tracked like every other output). Re-laid-out the image page: AI Generate/Edit in a narrow column, full-width Manual Editor below.
- **Decided:** Manual canvas is pure frontend + one trivial local save route — no "backend first" step, consistent with the prior session's note. The save route logs a job anyway so every workspace file is traceable to a job row, matching the AI routes rather than special-casing local work. Attached the `Transformer` to the `Group` rather than the `KonvaImage` so a single node carries position/scale/rotation and drag+transform can't desync (the alternative — transforming the image while the group holds position — was the first cut and was wrong).
- **Verified:** Live through the real browser (Playwright), not just unit-tested — component mounts with **zero console errors**, Add-Text wires selection state + the conditional text property panel + enables the selection-dependent buttons, Eraser correctly stays disabled for text layers (image-only), and Save produced a real **1600×1200** PNG on disk (800×600 canvas @ 2×) with a `done` job row and the right `local-canvas` provider. Full suite 46/46, `tsc` clean. **P2 is done.**
- **Deviations:** This session's real blocker wasn't code — the C: drive was at **100% (0 bytes free of 238 GB)**, which is what crashed Docker Desktop last session and made an earlier file-write fail with `ENOSPC`. With the user's explicit per-item approval, cleared Recycle Bin (3.44 GB) + user `%TEMP%` (1.81 GB) + `~/.cache` (5.43 GB) + `~/.bun/install/cache` (1.45 GB, keeping the Bun *binary* in `~/.bun/bin`) → **0 → 11 GB free**. Left `~/.claude` and `~/.gemini` untouched at the user's request (skills/config). Skipped `~/.vscode` (1 GB) — it's installed extensions, not a cache. Clearing `%TEMP%` also wiped the harness's own background-task output files (living under `%TEMP%\claude\...`), so a couple of in-flight scan commands reported spurious failures — collateral, not real errors.
- **Known issues / next steps:** Disk is still **95% full** (~11 GB free) — `C:\Users` holds ~125 GB but the `AppData` breakdown never finished scanning (degraded I/O on the full volume); a large consumer (likely Docker images / browser caches) is still hiding there and warrants a deeper look. Carried over from last session and still open: live-verify P1's 3 newest Stirling functions (sign, convert-from-HTML, convert-from-Markdown) once Docker is back up — now unblocked by the disk recovery but not yet re-attempted this session. Next module: P3 Video Editor.

### 2026-06-20 — P1 audit found 3 missing functions (sign, HTML/Markdown→PDF); fixed Turbopack OOM crash
- **Changed:** Re-audited P1 against PRD §5.1's actual feature list (the user asked to double-check P1 wasn't missing anything) and found 4 specified features were never built: sign, PDF↔HTML, Markdown↔PDF, and batch pipelines — `STATUS.md` had declared P1 "fully done" without ever listing them, so this was a silent gap, not a documented deferral. Researched the real Stirling endpoints against the live GitHub source (cert-sign, html/pdf, markdown/pdf, pipeline/handleData) before writing any code, same discipline as the original 9. Added `htmlToPdf`, `markdownToPdf`, `certSign` to `lib/stirling/client.ts` (generalized `postMultipart` to accept a per-file `mimeType` and an optional `namedFiles` map, needed for cert-sign's multiple credential-file fields), 14 new TDD tests (46/46 passing total), three new routes (`/api/pdf/sign`, `/api/pdf/convert-from-html`, `/api/pdf/convert-from-markdown`), a new `SignSection` UI component (cert-type-conditional file/password fields — doesn't fit the generic `FileOpSection`), and an `accept` prop on `FileOpSection` so HTML/Markdown uploads aren't restricted to `application/pdf`.
- **Decided:** Batch pipelines are explicitly deferred, not built — Stirling's pipeline controller silently swallows internal exceptions and returns an empty 200 instead of an error, and there's an unconfirmed JSON field-name mismatch risk (`operations` vs `pipeline`) between the documented schema and `PipelineConfig.java`'s actual getter. For a single-user tool where every operation already has its own working endpoint, chaining is a convenience, not a capability gap — not worth the reliability risk right now. `certSign` hardcodes `showSignature=false`/`showLogo=false` (real cert signature only, no visual stamp) — same "Stirling requires fields marked optional in its own schema" gotcha as watermark.
- **Deviations:** None from the existing route/client patterns — sign/HTML/Markdown followed the same job-lifecycle and TDD structure as every prior PDF route.
- **Known issues / next steps:** Docker Desktop crashed mid-session (`Error response from daemon: Docker Desktop is unable to start`) while the Stirling container was still booting, before these 3 new functions could be live-verified — they're unit-tested with fake clients and `tsc`-clean, but not proven against the real server. Next session: bring Docker back up, live-verify sign/HTML/Markdown the same way the original 9 were verified, then continue P2's manual canvas.
- **Also this session:** Fixed a `bun dev` crash (`FATAL ERROR: NewSpace::EnsureCurrentCapacity Allocation failed - JavaScript heap out of memory`) — Turbopack was auto-detecting the workspace root as `C:\Users\User` (the whole Windows home directory) instead of the OmniX project folder, because it found a stray, unrelated `package-lock.json` there before reaching this project's own `bun.lock`. Fixed by pinning `turbopack.root` explicitly in `next.config.ts`. Also fixed a follow-on stale-cache symptom (`Could not find the module "...page.tsx#default" in the React Client Manifest`) by clearing `.next` after the config change.

### 2026-06-20 — P2 Image Editor started: generate + edit functions, live-verified
- **Changed:** Added the two AI image functions from PRD §5.3 (generate + edit/inpaint/bg-removal/object-swap/style-transfer — all share one route, same reasoning as PDF's analyze presets). New: `lib/providers/gemini.ts` (`gemini-2.5-flash-image`, via `@google/genai`), `lib/providers/openai-image.ts` (`gpt-image-1`, via `openai`), `generateImageChain` in `config/providers.ts` (Gemini primary, OpenAI fallback per D-04), `/api/image/generate` and `/api/image/edit` routes, and a minimal `app/image/page.tsx` UI (prompt box + optional file upload + inline `<img>` preview — images need to be seen, unlike PDF outputs which just show a file path). TDD unit tests for both providers (fake clients) — 40/40 passing, `tsc` clean.
- **Decided:** Both routes return the result bytes as a `imageBase64` JSON field in addition to writing to `~/OmniX/workspace/image/` and the job ledger — a deliberate deviation from the PDF routes' path-only response, justified because an image result is useless in this tool if you can't see it inline. Inpainting/bg-removal/object-swap/style-transfer get no separate endpoints — they're all the same image+prompt call to Nano Banana with a different instruction, so one `/api/image/edit` route covers all of them (mirrors the PDF analyze-presets decision). Multi-image blend deferred — the provider functions only take a single `sourceImage` today; generalizing to an array is a known fast-follow, not done speculatively ahead of need.
- **Deviations:** OpenAI's SDK validates its API key eagerly in the constructor (unlike Anthropic's, which only fails on first use) — building `OpenAI(...)` at module scope crashed every `bun test` run, because `NODE_ENV=test` intentionally skips loading `.env.local`. Fixed by deferring construction to first call (`lib/providers/openai-image.ts`'s lazy `realClient()`), not by faking a key in the test env.
- **Known issues / next steps:** Both routes were live-verified against the real dev server, but only through the fallback path. A `GEMINI_API_KEY` was added to `.env.local` mid-session, but the primary path is still blocked — direct invocation surfaced a real `429 RESOURCE_EXHAUSTED` from Google: the free-tier quota for `gemini-2.5-flash-preview-image` is a hard `limit: 0`, i.e. this model isn't available on the free tier at all, not a transient rate limit. Billing needs to be enabled on the Google AI Studio project before Nano Banana can actually run (pay-per-use, not a subscription — fine per CLAUDE.md's hard constraints). This did prove the fallback chain itself works correctly end-to-end. Next: enable billing, re-verify the primary path actually reports `gemini-2.5-flash-image` as the provider, then multi-image blend (fast-follow), then the manual canvas (Konva) — manual editing is pure frontend, so unlike the AI functions there's no "backend first" step for it.

### 2026-06-20 — Live end-to-end verification of P1 (Docker up, real keys) + 3 bug fixes
- **Changed:** Brought up the real Stirling PDF container (fixed WSL via `wsl --update`, restarted Docker engine) and wrote real API keys into `.env.local` (gitignored). Ran all 11 PDF functions end-to-end against the live stack with real multi-page PDFs — all produced **valid** outputs (verified with `file`: 7-page merged PDF, 2-file split `.zip`, real `.docx`/`.png`), persisted to the SQLite ledger; Claude `analyze` logged a real `$0.0009` cost. Fixed three bugs that only live testing could surface (commit `760924c`): (1) `docker-compose.yml` — `DOCKER_ENABLE_SECURITY=false` is ineffective on Stirling 2.13.1 (API returned 401 + auto-created an admin user); correct vars are `SECURITY_ENABLELOGIN=false` + `DISABLE_ADDITIONAL_FEATURES=false`. (2) `lib/stirling/client.ts` — the upload Blob needs an explicit `type: 'application/pdf'` or convert-to-word 400s. (3) `addWatermark` — Stirling doesn't apply its own OpenAPI-documented field defaults, so `alphabet`/`customColor`/`convertPDFToImage` must be sent explicitly (each omission = a raw server NPE), and `opacity` is a 0.0–1.0 float, not 0–100.
- **Decided:** Confirmed the Docker route over forking Stirling's source — the user offered to fork/vendor Stirling's components if the connection kept failing, but the issues were all small client-side/config bugs (auth env var, blob content-type, missing form fields), not a fundamental integration problem, so the clean Docker-service boundary (per PRD D-09) stays intact. Root-caused the watermark NPEs by binary-searching the multipart fields against the live server's distinct error messages (`String.hashCode()` → missing `alphabet`; `String.startsWith()` → missing `customColor`) and by reading the container's own `/v1/api-docs` OpenAPI schema rather than guessing.
- **Deviations:** None from the plan — this was verification of already-built P1 code, which surfaced and fixed real bugs.
- **Known issues / next steps:** **P1 is fully done and proven** — no verification gaps remain. `refdocs/STATUS.md` now documents the local run steps. Next: P2 (Image Editor — Konva canvas + Nano Banana/gpt-image).

### 2026-06-19 — PDF Manager UI pass — P1 now fully done
- **Changed:** Rewrote `app/pdf/page.tsx` to expose all 11 PDF Manager functions, replacing the 2-section placeholder. Built a config-driven `FileOpSection` component (title/endpoint/fileFieldName/fields[]/outputHint) used once per file-based operation (merge, split, reorder, rotate, compress, watermark, redact, ocr, convert-to-word, convert-to-image) instead of 10 near-duplicated sections; extended `AnalyzeSection` with 4 instruction presets (Summarize/Q&A/Extract-as-JSON/Rewrite) on the existing `/api/pdf/analyze` route. Every field name in the UI was cross-checked against the real route handlers before writing the page (no mismatches found). Sanitized section titles into valid HTML ids for form labels (one section title had spaces/parens).
- **Decided:** The UI-layer abstraction (shared component + config) was deliberately different from the backend routes' choice (separate files, no shared factory, from the foundation plan's Task 17 review) — code review confirmed this is the right call: the routes are independently deployable files where duplication is the safer default, while the UI is one component tree where config-over-duplication is idiomatic and actually reduces real risk.
- **Deviations:** None. Two of code review's four flagged "issues" turned out not to be real bugs on inspection (a hypothetical future ID collision with no actual present-day collision, and a "key prop" concern where the existing `key={f.name}` was already correct) — verified directly against the code rather than acted on reflexively; only the one real, cheap fix (HTML id sanitization) was applied.
- **Known issues / next steps:** **P1 (PDF Manager) is now fully done** — functions and UI both. The only remaining gaps are the same two external dependencies as before (Docker Desktop not installed, no real `ANTHROPIC_API_KEY`), which block live-testing the success path, not the code. Next: P2 (Image Editor), per `refdocs/STATUS.md`.

### 2026-06-19 — Completed P1 PDF Manager backend (all 9 remaining Stirling operations)
- **Changed:** Researched and source-cited the exact Stirling-PDF API for 9 operations against the live GitHub source (`refdocs/execution/2026-06-19-pdf-manager-functions.md` has the full table). Refactored `lib/stirling/client.ts`'s `mergePdfs` onto a shared `postMultipart` helper and added `splitPages`, `compress`, `rotate`, `rearrangePages`, `ocr`, `convertPdfToWord`, `convertPdfToImage`, `addWatermark`, `autoRedact` (18 new TDD tests). Added 9 new routes (`/api/pdf/{rotate,compress,watermark,redact,split,reorder,ocr,convert-to-word,convert-to-image}`), each following the established job-lifecycle pattern. Fixed a pre-existing gap found by code review: `/api/pdf/merge` was missing the malformed-form-data try/catch that every other route already had. Updated `refdocs/STATUS.md` (new doc this session — a living phase/function checklist, now also referenced first in `CLAUDE.md`'s order of authority) to reflect P1's backend as fully done.
- **Decided:** The 3 remaining Claude operations from the PRD (Q&A, Extract-as-JSON, Rewrite/condense) need **no new backend code** — all three are just different `instruction` strings to the already-existing `/api/pdf/analyze` route. "Extract as JSON" asks Claude to return JSON as plain text, no schema validation (personal tool, human reads the result) — avoids pulling in Anthropic's structured-outputs API for marginal benefit at this scale.
- **Deviations:** None from the new plan as written. (Plan prose said "8 Stirling operations" in a couple of places but the actual table/code always specified 9 — Convert splits into PDF→Word and PDF→Image as two distinct endpoints; the implementer correctly treated the table as authoritative.)
- **Known issues / next steps:** Same external-dependency gaps as before — Docker Desktop still not installed, no real `ANTHROPIC_API_KEY` — so all 10 Stirling/merge routes were independently re-verified live against `bun dev` to reach a clean `failed` job state with a real error (not a crash), but the actual success path remains unverified pending those two externals. Next: the PDF Manager UI pass (last remaining P1 item, exposing all 11 functions), or move to P2 (Image Editor).

### 2026-06-19 — Executed P0 Foundation + P1 PDF Manager (all 15 tasks)
- **Changed:** Executed the full `refdocs/execution/2026-06-19-foundation-pdf-manager.md` plan, subagent-driven with two-stage (spec + quality) review per task. Scaffolded the Next.js 16 app (bun, TypeScript, Tailwind v4, App Router). Built the SQLite job/cost ledger (`lib/db/schema.sql`, `jobs.ts`, `client.ts`, `types.ts`) and a generic provider-router fallback executor (`lib/providers/types.ts`, `router.ts`). Wired a Stirling PDF client (`lib/stirling/client.ts`) and an Anthropic `analyzeDocument` provider (`lib/providers/anthropic.ts`) into a configured chain (`config/providers.ts`). Added `/api/pdf/merge` and `/api/pdf/analyze` route handlers, a `docker-compose.yml` for Stirling PDF, an env-var helper (`config/env.ts`), and the PDF Manager UI (module nav + merge/analyze sections in `app/pdf/page.tsx`). Initialized OmniX's own git repo and remote (`Azimlearning/OmniX`), resolving the long-standing "bad config" error (it was a stray, corrupted `git init` at the Windows user-home directory, never OmniX's own — left untouched, out of scope).
- **Decided:** See `DECISIONS.md` ADR-011/012. Headline: the SQLite driver took three iterations (`better-sqlite3` → `bun:sqlite` → both, split by consumer behind a shared structural interface) because Next.js route handlers execute under genuine Node regardless of `bun dev`, while `bun test` executes under Bun's own engine — full account in ADR-011, **read it before touching `lib/db/` again**. Zustand stays deferred (ADR-012) — the PDF Manager UI confirmed no cross-component state was actually needed yet. Provider router is a sequential `for`-loop with `try/catch`, short-circuits on first success, aggregates `{name, error}` per failed attempt into `AllProvidersFailedError.attempts` (PRD §4.3).
- **Deviations:** PDF Manager scope stayed to the planned thin slice (merge + summarize only). Two route-handler robustness gaps found by code review during execution and fixed same-session: malformed-JSON body on `/api/pdf/analyze` (now 400, not an unhandled exception) and missing fetch-error/double-submit handling in the UI. The DB-driver saga (above) was the only real architectural deviation from the plan as written; everything else matched.
- **Known issues / next steps:** **End-to-end verification is partial, by necessity, not oversight.** Proven for real: full automated test suite (16/16), clean `tsc --noEmit`, all 5 pages reachable, and — critically — both `/api/pdf/merge` and `/api/pdf/analyze` now correctly run the full job lifecycle (`pending`→`running`→`failed`) and persist real rows with populated `error` columns to `~/OmniX/omnix.db`, independently reproduced via curl against a live `bun dev` server. **Not yet proven:** an actual successful Stirling merge (Docker Desktop is still not installed on this machine) or an actual successful Claude summary (no real `ANTHROPIC_API_KEY` was available in this session). To close those: install Docker Desktop + `docker compose up -d`, and add a real `ANTHROPIC_API_KEY` to `.env.local` (copy from `.env.local.example`). Next: either repeat the Stirling-client + route pattern for more PDF operations (split/compress/OCR), or move to P2 (Image Editor).

### 2026-06-19 — Implementation plan for P0 + P1, git repo fixed
- **Changed:** Wrote `refdocs/execution/2026-06-19-foundation-pdf-manager.md` — a full task-by-task TDD implementation plan (15 tasks) covering P0 Foundation and a P1 PDF Manager thin slice (merge + summarize). Added ADR-011/012 to `DECISIONS.md`. Initialized OmniX's own `git init` and added remote `origin` → https://github.com/Azimlearning/OmniX (empty repo, description "all in one super editor").
- **Decided:** DB layer is plain `better-sqlite3` (no Drizzle) — ADR-011. Zustand wiring deferred until a module has real cross-component state — ADR-012. PDF Manager P1 scope is deliberately thin (merge + summarize only; PDF text auto-extraction and the other 58 Stirling tools are fast-follows).
- **Deviations:** None yet — plan not executed in this session.
- **Known issues / next steps:** Diagnosed the long-standing "bad config line 1" git error — it was never OmniX's own config; a stray, corrupted `git init` at `C:\Users\User\.git` (the Windows user-home directory) was being inherited by any project without its own `.git`, including OmniX. Left that stray repo untouched (out of scope, may affect other projects under `C:\Users\User\Documents\...`) and instead gave OmniX its own repo, which resolves it locally. **Docker Desktop is not installed** on this machine — required before executing Task 13/15 of the new plan. Next: execute the plan (subagent-driven or new session, per `executing-plans`).

### 2026-06-19 — Brainstorming → PRD for OmniX
- **Changed:** Created `refdocs/OmniX-PRD.md` (full PRD, all 4 modules). Moved `omnix-sources.md` into `refdocs/`. Added `scripts/clone-sources.sh`. Created `CLAUDE.md`, `README.md`, and this changelog + `DECISIONS.md`. Set up `refdocs/{plans,execution}/` for the planning skill.
- **Decided:** 20 logged decisions (see `DECISIONS.md` / PRD §10). Headline calls: (1) reframed from "100% local" to **local-first + cloud-assisted** because the dev laptop is **CPU-only**; (2) generative AI via **pay-per-use APIs** with a **provider-router fallback chain** per function (fal.ai as the video/face/audio gateway; OpenRouter is text/image-only, *not* a universal fallback); (3) added a rented **Cloud-GPU "unrestricted" lane** + **optional local engines** so there are three generation lanes (managed API / Cloud-GPU / local); (4) stack: Next.js + **bun** + Konva + SQLite, OpenCut **classic** embedded as a route, **RunPod** for Cloud-GPU; (5) face-swap retains consent/watermark guardrails — no illegal-content support.
- **Deviations:** None — pre-implementation.
- **Known issues / next steps:** No blocking open questions. Next: run the **planning skill** to turn PRD Phase 0 (Foundation) + Phase 1 (PDF Manager) into `refdocs/plans/` + `refdocs/execution/` docs. No app code scaffolded yet. Note: repo `.git/config` is currently malformed ("bad config line 1") — fix before relying on git.
