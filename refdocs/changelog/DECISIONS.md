# Architectural Decisions — OmniX

> Record decisions here so they aren't re-debated in future sessions.
> Format: **Decision** → **Why** → **Trade-offs / what was rejected**.
> Canonical list lives in `refdocs/OmniX-PRD.md` §10; this file expands the load-bearing ones.

---

## Design

### ADR-028 — Adopt "OmniX Cafe" as the visual identity; retire the brutalist iLovePDF×RawBlock system
**Decision:** Replace the `Design/omnix-DESIGN.md` brutalist system (thick black
borders, per-module fill colors, Archivo Black/Work Sans/Space Mono) with a new
editorial system at `Design/omnix-cafe/` (paper/ink/acid ground, hairline rules,
condensed-display + mono type). The new system frames OmniX as a four-counter
cafe: PDF is "The Matcha Bar" (every PDF tool becomes a matcha product/grade),
Video is "The Steam Press," Image is "The Darkroom," Face is "The Mask
Counter." Each counter keeps a persistent accent color (acid/ember/steel/plum)
for wayfinding, same role the old system's module colors played. The old
system's load-bearing functional components (Locality Badge, Cost Tag, Lane
Badge, Provider Chain Indicator, Consent Gate, Spend Ledger) are not dropped —
they're reskinned 1:1 as Pour Slip, The Tab, Counter Lane, The Route Slip,
Consent Slip, and The Ledger, keeping the same underlying behavior (disclose
locality/cost before the click, never in a tooltip; consent gate is never
dismissible by backdrop/Esc). The old system is archived, not deleted, at
`Design/archives/omnix-DESIGN.md` and `Design/archives/OmniX Mockup.html`.
**Why:** The user wanted a redesign that felt distinctive rather than a generic
SaaS/brutalist grid, and specifically wanted to draw on the editorial language
studied in `Design/matcha-cartel/` (an original system inspired by that
study's transferable principles, not a reuse of its brand/palette/copy — see
that folder's own README for the ethical boundary). The user's creative
brief was to reframe the four modules as different counters/products of a
cafe, with PDF mapped directly to matcha. A full-flythrough HTML mockup was
built and published as a Claude artifact to validate the concept (masthead,
four-counter hero board, the Matcha Bar menu, a working order-ticket
interaction, a thesis panel, and a ledger appendix) before this folder was
written — the user confirmed the concept ("looks like a good concept") before
this ADR and the `Design/omnix-cafe/` docs were created.
**Rejected:** Designing the reskinned components from scratch instead of
carrying over the old system's behavior — rejected because the old
components encode real product constraints (CLAUDE.md's local/cloud
disclosure, pay-per-use cost transparency, consent-gate rules), not just
visual style; the user explicitly chose to reskin rather than redesign these
when asked. Archiving `Design/matcha-cartel/` alongside the old system —
rejected; it remains an active reference the new system's rationale points
back to, distinct from the superseded brutalist spec. Giving all four
counters equal visual weight — rejected; the concept requires the Matcha Bar
to read as the flagship, so it alone gets the full-acid treatment while the
other three stay in quieter accents.

---

## Product & Scope

### ADR-039 — Photo face swap uses general photo editors (2026-12-30)
- **Decision:** `swapFaceChain` sends both photos and one fixed instruction (`lib/face/swap-prompt.ts`) to Gemini, then fal Seedream edit, then OpenAI. The consent check and AI label stay in the route.
- **Why:** fal removed `fal-ai/face-swap` and lists no other photo swap model. The editors take several photos, cost about 3 cents, and two of the three keys were already in use.
- **Trade-off:** an editor redraws the picture, so small details outside the face can change, and a provider may refuse some photos. `ASSUMED:` likeness is good enough. No live swap has been judged yet.
- **Also:** the label is now drawn as an outline, because a hosted server has no fonts and could have left it blank.

### ADR-038 — The hosted site is open to everyone, with a separate owner (2026-12-30)
- **Decision:** `OMNIX_PUBLIC=1` lets anyone use the free tools without an account. The owner still signs in and keeps their own files, Ledger and AI services. The owner asked for this directly.
- **Replaces:** ADR-001 (single user) for the hosted site only, and ADR-036 (`OMNIX_DEMO`). A local copy is still single-user.
- **How:** an allowlist in `proxy.ts`, visitor files under `visitor/`, a daily clean-up, video tools in the browser (Mediabunny), AI jobs that finish inside the request, and history kept in the visitor's own browser.
- **Money:** visitors' AI use is closed unless `OMNIX_VISITOR_AI_DAILY_USD` is set. Each run reserves its highest likely price in the database first, so a day stays within the budget.
- **Rejected:** FFmpeg on the server (upload limit, running cost), FFmpeg in the browser (30 MB download, slower, GPL), accounts (not needed for this), visitors' own API keys (another secret to protect).
- **Trade-off:** run limits per visitor are counted in memory, so each server instance counts for itself. Video face swap stays local, because its label needs FFmpeg.

### ADR-037 — The first visit gets a tour, the next visits get a shelf (2026-12-30)
**Decision:** A guided tour (`public/onboarding/`, configured in `components/onboarding/tourConfig.ts`) runs once on the home page and can be replayed. Under it, `HomeShelf` shows a four-step "Getting started" list whose last step is "come back tomorrow". Once there is history, the same shelf shows the owner's most used tools and latest files. Everything comes from the existing jobs table through `lib/home/shelf.ts`; there is no new table and no tracking.
**Why:** With more than 50 tools, a newcomer needs one first thing to do, and a returning owner wants the two or three tools they always use. That second part is the real reason to come back.
**Rejected:** Streaks, badges and reminder emails. They reward opening the app, not finishing work, and the app has no account to email.

### ADR-036 — Optional public demo mode, off by default (2026-12-30) — replaced by ADR-038
**Decision:** `OMNIX_DEMO=1` opens the app without a password and allows only the free PDF tools, with 40 runs in 15 minutes per caller. Everything that costs money, needs FFmpeg or reads job history answers 403. The rule sits in one place (`lib/demo.ts`, called from `proxy.ts`) and is an allowlist, so a new route is closed until someone opens it.
**Why:** A portfolio link that stops at a password screen shows nothing, and the owner's own deployment must never spend money for a stranger.
**Trade-offs:** The run limit is kept in memory, so on Vercel it is per server instance. Demo storage on Vercel would sit in `/tmp`, where a result can disappear between two instances. It needs its own project and its own empty storage, never the owner's.
**Rejected:** A demo account inside the owner's deployment. One mistake would expose real files.

### ADR-035 — Packages that open files by path use `packageDir()`, never `require.resolve` (2026-12-30)
**Decision:** Fonts, PDF.js character maps and OCR language data are located through `lib/boas-pdf/packages.ts`. `bun run smoke [url]` runs 12 PDF tools against a running production build and is part of the release check.
**Why:** In a production build, Turbopack replaces the answer of `require.resolve` with a module number. Every tool that reads a page failed with "path must be of type string", while unit tests and `next dev` stayed green. Only the built app could show it.
**Rejected:** Copying the assets into `public/`. It would make a second copy that goes stale and serve it to the internet for no reason.

### ADR-034 — Password guesses are limited and compared in constant time (2026-12-30)
**Decision:** `lib/auth/throttle.ts` blocks a caller after repeated wrong passwords and also has a limit across all callers, so changing address does not help. The comparison takes the same time for any guess. After sign-in the owner returns to the page they asked for, and only to a page inside the app.
**Why:** One password protects the files and the paid keys (ADR-024), and the site is on the public internet.
**Trade-offs:** The counters are in memory, so each Vercel instance counts by itself. Someone who sends many wrong guesses can also lock the owner out for a while. A long random password remains the real protection.

### ADR-033 — One upload path for every file tool (2026-12-30)
**Decision:** All file tools send their input through the same client code. Hosted, the browser uploads straight to private Blob storage and sends only the key. Locally, it posts the file. Results larger than 4 MB are sent from storage by a short-lived signed link instead of passing through the function.
**Why:** Vercel refuses request and response bodies over 4.5 MB. The Markdown tool had been fixed for this in August while every other tool still failed on a large file.
**ASSUMED:** The signed download link is covered by unit tests only. It has not been run against the live Blob store.

### ADR-032 — Redaction removes the content by redrawing the page (2026-12-30)
**Decision:** A page with a match is rendered to an image, the matches are painted over, and that image replaces the page. Pages without a match keep their text. Notes and links are removed from the whole file, because they can hold the same words.
**Why:** The old tool drew a black box over text that was still in the file. Anyone could select it and copy the "redacted" name out.
**Trade-offs:** A redacted page is a picture, so its text can no longer be selected or searched. On a page that has real text, words that only appear inside a photo are not found; pages that are only pictures are read with OCR.
**Rejected:** Editing the text operators in place. Fonts with custom encodings, split words and text inside images make it easy to miss something, and a missed word is the one failure this tool may not have.

### ADR-031 — Boas-PDF runs on `@cantoo/pdf-lib`, and all planned capabilities are built (2026-12-30)
**Decision:** The engine moves from `pdf-lib` to its maintained fork `@cantoo/pdf-lib`, with `@napi-rs/canvas` for rendering, `tesseract.js` with bundled English data for OCR, and `@signpdf` for certificate signing. This closes the gap list of ADR-030. The "fail loudly" rule stays for bad input: tools say what is wrong instead of returning the file unchanged.
**Why:** `pdf-lib` cannot encrypt or decrypt and is no longer maintained. One engine for everything is simpler than using the fork only for passwords, which was the plan.
**Trade-offs:** Text can be stamped in Latin, Greek and Cyrillic only. Chinese, Japanese, Korean and Arabic get a clear message, because a font that covers them would add tens of megabytes. OCR reads English. The PDF/A tool does not promise certified conformance.

### ADR-030 — Unimplemented Boas-PDF capabilities fail loudly (`BoasCapabilityError`), never silently no-op
**Decision:** Every Boas-PDF operation not yet implemented throws `BoasCapabilityError` via a shared
`unavailable(operation: string)` helper (`lib/boas-pdf/index.ts`) instead of returning the input
unchanged, a best-effort degraded result, or falling back to an external service. `lib/boas-pdf/
capabilities.ts` tracks every operation's real status (`available` / `in_progress` / `planned`) as
a single source of truth, independent of whether a gallery entry or route file happens to exist yet.
**Why:** A personal tool with no support team has exactly one chance to tell the user "this doesn't
work yet" — a silent no-op (e.g. "protect" returning an unprotected file) or a garbled partial result
(e.g. "unlock" on a genuinely encrypted PDF via `ignoreEncryption`, which parses without decrypting)
is strictly worse than a clear error, because it looks like success until the user notices the file
is wrong, possibly much later. This is the same "surface it, don't guess" posture ADR-019/020/025
already established for unverified schemas, applied to unimplemented capabilities instead of
uncertain ones.
**Rejected:** Hiding unimplemented tools from the gallery entirely until built — rejected because the
user explicitly wants the full menu visible (matches the "OmniX Cafe" menu framing, ADR-028) with
honest status, not a moving list of what happens to exist; a visible tool that clearly fails beats an
invisible one. A generic fallback (e.g. routing `protect`/`unlock` back to a hypothetical external
service) — rejected because the whole point of the Boas-PDF migration (ADR-029) was removing every
external-service dependency; a stub is honest, a network fallback would quietly reintroduce the
exact fragility being removed.

### ADR-029 — Stirling PDF (Docker/Cloud Run) fully replaced by Boas-PDF, an in-process `pdf-lib`/`pdfjs-dist`/`jszip` engine
**Decision:** Every PDF operation Stirling PDF used to back is reimplemented in-process as
`lib/boas-pdf/` — pure `pdf-lib` (page/document manipulation), `pdfjs-dist` (text/structure
extraction), and `jszip` (multi-file output packaging), with zero network calls and zero external
service dependency. `docker-compose.yml` and `lib/stirling/client.ts` are deleted outright, not
archived-in-place. All 24+ Stirling-backed routes under `app/api/pdf/` now call Boas-PDF functions
instead of `createStirlingClient(...).*`. Where a capability isn't implemented yet, the route throws
`BoasCapabilityError` (ADR-030) rather than pretending Stirling still exists behind it.
**Why:** ADR-027 (2026-07-26) moved Stirling PDF's hosting target to a Cloud Run container, but that
was blocked on GCP billing being disabled on the project — a payment-method entry only the user can
do, not something CLI-automatable — and had already sat blocked once before. Every day it stayed
blocked, all 24 Stirling-backed PDF tools were dead in production. An in-process engine eliminates
the entire class of problem this ADR chain (ADR-022/023/025/027) kept hitting: no Docker image to
version-drift against (ADR-025's `:latest`-vs-`main` risk), no container to deploy/keep warm, no
`STIRLING_PDF_URL` to misconfigure, no billing gate to wait on. It also directly satisfies CLAUDE.md's
hard constraint that only Stirling PDF and FFmpeg were meant to need local execution (D-09) — Boas-PDF
retires the "Stirling" half of that constraint entirely, leaving only FFmpeg (video) as a
local-process dependency.
**Trade-offs accepted:** Some operations are simplified relative to what Stirling's Java/LibreOffice/
Ghostscript stack could do. `compress` currently re-serializes with object streams rather than
performing true content recompression. `pdf-to-word`/`pdf-to-excel` extract plain text into a minimal
`.docx`/`.xlsx` shell rather than LibreOffice-fidelity conversion (layout, formatting, and images are
not preserved). `pdf-to-pdfa` (`archive()`) rewrites metadata but does not perform true PDF/A
conformance validation (ICC profiles, XMP). These are flagged, not hidden — `capabilities.ts` and
`refdocs/plans/2026-07-27-boas-pdf-full-parity.md` track what's genuinely equivalent vs. simplified.
**Rejected:** Waiting on GCP billing to unblock ADR-027's Cloud Run path — rejected because it had
already blocked shipped functionality for days with no committed timeline, and the underlying
problem (an external service Vercel can't reach without extra hosting) doesn't exist at all for an
in-process engine. Keeping Stirling for the operations Boas-PDF can't yet match at full fidelity
(compress, Word/Excel conversion) via a hybrid — rejected as premature complexity; the honest-stub
pattern (ADR-030) means a user hitting a real gap gets a clear error today, and each gap has its own
closure plan (`2026-07-27-boas-pdf-full-parity.md`) rather than permanently keeping two PDF engines
alive for a handful of operations.

### ADR-027 — All Stirling-backed PDF routes write through assetStore(); Stirling PDF moves to a Cloud Run container
**Decision:** Every PDF route that calls Stirling PDF (24 of 27 tools) now writes its output through
`assetStore()` (`lib/storage`) instead of `fs/promises.writeFile` to `homedir()/OmniX/workspace` — the
same Blob-vs-local abstraction "Merge PDF" already used, picked automatically by
`OMNIX_STORAGE_MODE`. 19 single-file-in/single-file-out routes (compress, html/markdown-to-pdf,
convert-to-excel/image/markdown/pdfa/word/powerpoint, crop, ocr, office-to-pdf, page-numbers, protect,
redact, repair, rotate, unlock, watermark) were additionally consolidated onto one shared helper
(`lib/pdf/route-helpers.ts`), which also adds multi-file batch support (N files in → 1 file per input,
zipped with `jszip` when N>1). The other 5 (split, reorder, image-to-pdf, sign, form-fill) keep their
existing single-call shapes — batching many *different* PDFs through, say, one shared page-reorder
order doesn't make sense — but got the same storage-migration treatment. Separately: the local Stirling
PDF instance (`docker-compose.yml`, `stirlingtools/stirling-pdf:latest` on `localhost:8080`) is being
redeployed to Cloud Run in the existing `OmniX` GCP project (`gen-lang-client-0082139257`) as a
scale-to-zero service, with `STIRLING_PDF_URL` set in Vercel production env to point at it.
**Why:** A live production test (2026-07-26, user report: "PDF to PowerPoint doesn't work", error
`Unexpected token '<'`) surfaced that literally no Stirling-backed PDF tool has ever worked on Vercel —
`STIRLING_PDF_URL` defaults to `localhost:8080`, which is nothing inside a Vercel serverless function,
and even a successful Stirling call would have written its result somewhere the browser could never
retrieve it. This had gone unnoticed because live verification for P1's newer functions (2026-07-22/25
sessions) was explicitly deferred to the user testing in production, and nobody had yet tried a
Stirling-backed tool live before this session. Cloud Run (not a bare VM or a subscription PaaS) matches
CLAUDE.md's pay-per-use constraint (D-hard-constraint-2) via scale-to-zero — the container costs
nothing when idle, only while actively converting a file — and was already the production target named
for "the Stirling-PDF JAR" in the pre-existing Vercel-migration decision (`DECISIONS.md` L222,
2026-07-25 session).
**Rejected:** A one-off fix scoped to just PDF-to-Word/PowerPoint/Office-to-PDF (the 3 tools the user
actually hit) — the user explicitly chose the full 24-route fix over a narrower one when asked, and
the root cause (no reachable Stirling, no Blob-storage write) is identical across every Stirling route,
so a narrow fix would have left 21 other tools silently broken in production with the exact same
symptom. A subscription/always-on VM for Stirling — rejected on the same pay-per-use grounds; accepted
trade-off is cold-start latency (LibreOffice-backed conversions add real startup time) on the first
request after idle. Deploying Stirling immediately without confirming a hosting decision — asked first
via `AskUserQuestion` since standing up billed cloud infrastructure is a real, hard-to-reverse cost
commitment, not a reversible local code change.
**Blocked / open:** GCP billing is not enabled on `gen-lang-client-0082139257` — both linked billing
accounts on the owner's Google account show closed/inactive
(`gcloud beta billing projects describe` → `billingEnabled: False`), and enabling billing requires
entering a payment method in the Cloud Console, which is not CLI-automatable. The Cloud Run deploy and
`STIRLING_PDF_URL` env var are on hold until the user does this:
https://console.cloud.google.com/billing/linkedaccount?project=gen-lang-client-0082139257. Everything
else in this ADR (the storage migration, batch support, download links) is already merged and takes
effect on next deploy — `OMNIX_STORAGE_MODE=blob` and `BLOB_READ_WRITE_TOKEN` were already set in
Vercel production before this session.

### ADR-026 — Every tool gets its own URL; drag-and-drop uses plain HTML5 DnD, no new dependency
**Decision:** All 43 tools across the 4 modules (27 PDF + 10 video + 3 image + 3 face) moved from
`?tool=` query-param branching inside one big client page per module to a real dedicated route per
tool (`/pdf/merge`, `/video/trim`, etc.), following iLovePDF's one-URL-per-tool pattern the user
supplied as inspiration. `refdocs/plans/2026-07-25-tool-pages-restructure.md` +
its execution doc have the full design: a shared `lib/tools/` registry feeds the home grid, each
module's gallery, and the new nav dropdowns from one place; drag-and-drop upload (`Dropzone`) and
drag-to-reorder (`ReorderableFileList` for multi-file order, `PageThumbnailReorder` for pages within
one PDF) are both built on plain HTML5 Drag-and-Drop with Up/Down buttons as the accessible fallback
— no dnd-kit/react-dnd or similar added.
**Why:** The old `?tool=` scheme put 27 tools' worth of inline section components in a single
772-line file (`app/pdf/page.tsx`) and made the home page's tool list a hand-maintained 10-item
subset of the real 43-tool surface. Per-tool routes make each page small and mechanical, and a single
tool registry (instead of 4 duplicated `XXX_TOOLS` arrays) is what makes the home grid, module
galleries, and nav dropdowns stay in sync for free. Native HTML5 DnD covers everything actually
needed (drop-to-upload, drag-to-reorder a short list/thumbnail grid) without adding a dependency —
consistent with the project's default-to-cheapest/least-coupled posture (CLAUDE.md's "when blocked"
guidance) applied to a build-time dependency, not just a runtime cost.
**Rejected:** Preserving `?tool=` links via a redirect shim — nothing external depends on the old
URLs (single-user local app) and the routes were unverified from the prior session anyway, so a
compat shim would be pure overhead. A `dnd-kit`/`react-dnd` dependency for list reordering — the
interaction is simple enough (short lists, single-list reordering, no cross-list drag) that the extra
dependency and API surface wouldn't earn its cost. Extending page-thumbnail drag-reorder (pdf.js
renders) to every PDF tool that takes a page range (Split, Crop) — only genuine reordering operations
(Reorder Pages) get it; range/number fields stay simple text/number inputs. Video clip thumbnails in
the multi-file reorder list — no frame-capture was built, so Join Clips shows draggable rows with a
generic icon instead of a real thumbnail; flagged as a scoping cut, not an oversight.

### ADR-025 — PDF feature-parity gaps closed as thin Stirling wrappers; Compare PDF and Forms deferred as real UI work
**Decision:** A direct feature audit against iLovePDF's toolset (triggered by `Design/OmniX Mockup.html`)
surfaced 11 real PDF capability gaps never deliberately scoped or deferred (unlike batch pipelines).
`refdocs/plans/2026-07-22-pdf-feature-parity.md` + its execution doc scope these as four phases: A —
password/hygiene (protect, unlock, repair, crop, page numbers, PDF/A), B — LibreOffice-backed format
round-trip (JPG→PDF, PDF→PowerPoint/Excel, Office→PDF), C — a new Claude instruction preset (Translate)
plus one trivial new Stirling wrapper (PDF→Markdown), D — Forms fill and Compare PDF, held back as
their own design passes rather than bundled into the mechanical A-C wiring work.
**Why:** `lib/stirling/client.ts`'s `postMultipart` pattern already covers this shape of work — every
gap except Compare PDF maps to an existing Stirling PDF REST endpoint, so this is additive wrapper
work identical to the 14 functions P1 already built, not a new integration. Endpoints were confirmed
against the live `Stirling-Tools/Stirling-PDF` GitHub source (`main`, 2026-07-22) rather than guessed,
continuing the ADR-019/020 practice — P1's watermark/cert-sign live-verification pass already proved
Stirling ships required fields with no working default, so guessing here would repeat that bug class.
**Rejected:** bundling Compare PDF (client-side-only in Stirling's own newer frontend — no REST
endpoint to wrap) and Forms fill into the mechanical phase-A/B/C wiring pass — both need their own UI
design (a field-name/value editor; a pdf.js-based diff view) closer in shape to P2's Konva canvas work
than to a single-file-in/file-out route. Also rejected: building Scan-to-PDF (needs a mobile capture
companion OmniX doesn't have) and a "create a workflow" builder (already covered by the deliberately
deferred batch-pipelines decision in STATUS.md's P1 table, same reliability concerns apply).
**ASSUMED:** the endpoint paths/field names verified against `main` match whatever `stirlingtools/stirling-pdf:latest`
resolves to when actually run — the upstream repo has restructured significantly (controller packages
moved, proprietary/SaaS modules added) since the `v2.13.1` OmniX last live-verified against
(2026-06-20). Must be reconfirmed live per-endpoint at implementation time, same posture as every
other "ASSUMED" entry in this file.

### ADR-024 — Hosted single-owner gate uses a signed app session
**Decision:** The hosted personal deployment presents a branded owner login page and protects pages
and APIs with an HTTP-only, 30-day, HMAC-signed session cookie. The password is a Production-only
sensitive Vercel environment variable; hosted requests fail closed if it is absent.
**Why:** It works cleanly on any device without requiring a Vercel account or browser-native Basic
Auth prompt, while leaving local development friction-free.
**Rejected:** leaving a publicly discoverable app with paid-provider routes, or blocking deployment
on a full multi-user account system. GitHub OAuth remains the preferred future upgrade if needed.

### ADR-023 — Adapter-first hybrid migration with trim as the durable-worker canary
**Decision:** Keep the existing local SQLite/filesystem/in-process behavior as the default, but route
newly migrated features through portable `AssetStore` and `JobRepository` interfaces. Use video trim
as the first Cloud Tasks/Cloud Run operation; it has one input, deterministic FFmpeg work, and no
paid-provider ambiguity.
**Why:** This makes the Vercel migration deployable in increments without breaking local development
or requiring Docker on the laptop. A narrow worker can be smoke-tested for queue identity, Blob
access, signed callbacks, cleanup, and job visibility before moving costly/generative operations.
**Rejected:** a big-bang replacement of all routes, or putting FFmpeg/Cloud Tasks inside Vercel
Functions. Both would make failure isolation and rollback substantially worse.

### ADR-001 — Single-user personal tool (no auth, no multi-tenancy)
**Decision:** OmniX serves exactly one user (the owner). No accounts, no sharing, no per-user isolation.
**Why:** Confirmed scope. Removes the single largest source of complexity.
**Rejected:** Multi-user / self-host-for-others — out of scope (PRD §12).

### ADR-002 — Local-first + cloud-assisted (NOT "100% local")
**Decision:** Deterministic file work (PDF, FFmpeg) runs locally; generative AI runs through cloud APIs by default.
**Why:** The dev laptop is **CPU-only** — local Stable Diffusion, FaceFusion, and local Whisper need a GPU to be usable. The source doc's "nothing leaves your machine" promise is not honestly achievable on this hardware.
**Rejected:** Fully local (source doc vision) — not viable CPU-only. **Trade-off:** AI actions send data to a provider; mitigated by clear 🟢/☁️ labelling and the optional local/Cloud-GPU lanes.

---

## AI Provider Architecture

### ADR-003 — Pay-per-use APIs only, cheapest-default
**Decision:** All cloud AI is per-call/per-token; default to the cheapest model that works, escalate on failure.
**Why:** User has pay-per-use credits and explicitly wants no monthly subscriptions; cheapest-default controls spend.
**Rejected:** Subscriptions; quality-first defaults.

### ADR-004 — Provider Abstraction Layer with per-function fallback chains
**Decision:** Capability functions (`generateImage`, `generateVideo`, `swapFace`, `transcribe`, `analyzeDocument`) each have an ordered, config-driven provider chain that auto-falls-through on error/refusal. **fal.ai** is the multi-model gateway for video/face/audio.
**Why:** "Always have backups" requirement. Resilience against rate-limits, refusals, and provider outages.
**Rejected:** One hard-coded provider per function. **Trade-off:** more integration surface; mitigated by a uniform internal interface.

### ADR-005 — OpenRouter is a text/image fallback only — NOT universal
**Decision:** OpenRouter sits at the tail of the **text** and **image** chains only.
**Why:** OpenRouter does not serve video generation, face swap, or audio transcription — it physically cannot be "the final fallback for everything." Those route through fal.ai / Replicate.
**Rejected:** OpenRouter as universal last-resort (original assumption) — technically impossible.

### ADR-006 — Three generation lanes: managed API / rented Cloud-GPU / local engine
**Decision:** Each generative function can run on (a) a managed cloud API (cheap default), (b) a **rented Cloud-GPU** running open-weight models (RunPod; unrestricted; pay-per-hour), or (c) an **optional local engine** on the user's machine (private/free; GPU-recommended).
**Why:** User wants both local generation **and** API, and wants fewer content-filter false-positives. Managed-API guardrails run on the provider's servers and **cannot be removed app-side** — the only genuinely permissive paths are open-weight models on a rented or local GPU. Same engines serve both the Cloud-GPU and local lanes (one integration, two deploys).
**Rejected:** Pretending the app can strip provider guardrails; consumer-API-only. **Trade-off:** local lane is impractically slow on the current CPU-only laptop, so it's off by default but first-class in config.

### ADR-007 — Face-swap safety boundary retained
**Decision:** Real-person face swap keeps a consent reminder + optional watermark/C2PA metadata. No support for illegal content (CSAM, non-consensual intimate imagery, fraud/impersonation).
**Why:** Deepfake-misuse and legal exposure exist regardless of which lane generates the output. This is a product boundary, not a guardrail that the unrestricted lane removes.

---

## Stack & Tooling (user-confirmed)

### ADR-008 — Next.js + bun + Konva + SQLite
**Decision:** Next.js 14+ App Router (TypeScript, Tailwind, Framer Motion, Zustand); **bun** package manager; **Konva** for manual image-canvas editing; **SQLite** (`better-sqlite3`/Drizzle) for the local job/cost ledger.
**Why:** Matches source-doc stack; bun aligns with OpenCut's toolchain (easier fork merge); Konva is React-friendly with layers/masks; SQLite needs no server for a single user and doubles as the spend/audit log.
**Rejected:** pnpm; Fabric.js; server DB.

### ADR-009 — OpenCut "classic" embedded as a route
**Decision:** Fork OpenCut **classic** (stable branch) and embed it as a route inside the OmniX app (not iframe/proxy, not the in-progress rewrite).
**Why:** Stability now; deeper integration than an iframe; rewrite is moving and not yet feature-stable.
**Trade-off:** miss the rewrite's upcoming MCP/agent features; revisit later.

### ADR-010 — RunPod Cloud-GPU, cold-start per job
**Decision:** RunPod is the default Cloud-GPU provider; GPU workers cold-start per job and tear down after.
**Why:** Simplest serverless-GPU setup with ready ComfyUI templates; cold-start-per-job is cheapest and the lane is a last-resort anyway.
**Rejected:** Vast.ai / fal.ai-GPU as default; warm keep-alive window (idle cost).

### ADR-011 — Two SQLite drivers behind one structural interface (not Drizzle)
**Decision:** The job/asset/cost store (PRD §6/§8) uses hand-written SQL, not Drizzle ORM. `lib/db/jobs.ts` (the CRUD logic) is typed against a minimal structural interface (`SqliteDatabase`/`SqliteStatement` in `lib/db/types.ts`) instead of importing a concrete driver's type. `lib/db/client.ts` (the real singleton, loaded by Next.js route handlers) instantiates `better-sqlite3`. `lib/db/jobs.test.ts` (unit tests, run via `bun test`) instantiates Bun's built-in `bun:sqlite`. Both satisfy the same structural shape, so `jobs.ts`'s logic is identical and fully tested regardless of which driver is behind it.
**Why — the long way round to get here:** PRD §6 left the ORM question open ("better-sqlite3 or Drizzle"); Drizzle's query-builder/migration tooling costs more setup than it saves for 3 small tables, so plain SQL stays. The driver choice took three iterations because of a genuine, non-obvious runtime split, confirmed empirically at each step — **don't re-litigate this without re-reading the evidence below:**
  1. `better-sqlite3` (original PRD wording) → its native N-API binding throws `ERR_DLOPEN_FAILED` under Bun's own JS engine ([oven-sh/bun#4290](https://github.com/oven-sh/bun/issues/4290)). `bun test` runs under that engine, so tests broke.
  2. Switched everything to `bun:sqlite` (Bun's built-in, zero dependency, "inspired by better-sqlite3") → fixed tests, but broke the live app: **Next.js route handlers load compiled bundles via genuine Node's CJS `require()` even when the dev server is launched with `bun dev`** (confirmed via stack trace showing `node:internal/modules/cjs/loader`) — `bun:sqlite` is a Bun-only built-in, unresolvable there. Every request to `/api/pdf/merge`/`/api/pdf/analyze` crashed with HTTP 500, `Cannot find module 'bun:sqlite'`, discovered during P1 Task 15's end-to-end pass (the unit tests never caught this, since `bun test` itself runs under Bun's engine and masked the gap).
  3. Final fix: split by consumer instead of picking one driver — `better-sqlite3` for the Node-loaded app, `bun:sqlite` for the Bun-run tests — unified behind the structural interface so `jobs.ts` never imports either concretely.
**Rejected:** Drizzle ORM (more than this scale needs, and would need adapters for both drivers anyway, not avoiding the problem). One driver everywhere (empirically impossible — each half of the stack runs under a different JS engine). Forcing Next.js itself to run under Bun's engine instead of Node to keep a single driver (would require fighting Next.js's own server architecture, far more invasive than a 9-line interface). **Trade-off:** no compile-time query-shape checking (`.get()`/`.all()` return `unknown`, cast at the call site) — same trade-off plain SQL always had; both drivers have the identical limitation, so the structural-interface fix doesn't add new risk. Revisit if the schema grows past a handful of tables.

### ADR-012 — Zustand wiring deferred until a module needs shared state
**Decision:** Zustand is a confirmed dependency (ADR-008) but is not added to `package.json` or wired into any component during P0/P1.
**Why:** YAGNI — P1's PDF Manager UI has no state that crosses components; local `useState` is sufficient. An empty store with nothing in it is dead code.
**Rejected:** Scaffolding an unused store "for later." **Trade-off:** none — add it the moment P2 (Konva canvas) needs cross-component state; no migration cost since nothing depends on its absence.

---

## P3 — Video Editor

### ADR-013 — Async jobs run in-process (child + poll), not via an external queue
**Decision:** P3's long-running work (FFmpeg encodes, fal.ai generation) runs through `lib/video/runner.ts`: a route calls `startJob`, which creates the `jobs` row, marks it `running`, kicks off the work **without awaiting**, and returns a `jobId` immediately. The work updates the row to `done`/`failed` when it settles. Live progress lives in a **module-level `Map<jobId, number>`** (ephemeral), exposed via `GET /api/video/jobs/[id]`; the UI polls every ~1s.
**Why:** CLAUDE.md #7 / PRD §6 require heavy work to be submit-then-poll, and a CPU encode takes minutes — holding an HTTP request open that long times out. For a single-user local tool the dev-server's own Node process is a perfectly good place to run the child; an external queue (Redis/BullMQ) is infrastructure with nothing to do here. No schema change: progress is ephemeral so it doesn't belong in SQLite, and terminal state already fits the existing `jobs` columns.
**Rejected:** (a) synchronous-in-route like P1/P2 — fine for fast Stirling/Claude calls, breaks on minute-long encodes; (b) external job queue — over-built for one user; (c) adding a `progress` column — needless migration for an ephemeral value. **Trade-off:** progress and the running child are lost if the dev server restarts mid-job (the row is left at `running`). Acceptable for a personal tool; revisit (a real worker + heartbeat) only if crash-recovery or multi-job concurrency becomes a real need.
**ASSUMED:** in-process is sufficient — surfaced in the P3 plan §3.

### ADR-014 — Video provider chains (Whisper transcribe, fal.ai generate); fluent-ffmpeg via an injected runner
**Decision:** Two new Provider-Router chains: `transcribeChain` = OpenAI **Whisper** (`whisper-1`, reuses the existing `OPENAI_API_KEY`) → fal wizper (deferred); `generateVideoChain` = **fal.ai** (cheap default, needs `FAL_KEY`) → Higgsfield (deferred) → Cloud-GPU Wan (P3.5). FFmpeg is wrapped in `lib/ffmpeg/client.ts` as a DI factory: methods build a structured `FfmpegJob` handed to an injected `run`, whose default implementation uses **fluent-ffmpeg** (honouring D-09/§5.2) — so command construction is unit-tested with a fake `run` and no binary is needed for `bun test`.
**Why:** Consistency with the established provider pattern (`anthropic`/`gemini`/`openai-image`: DI factory + fake-client tests, no live key in CI) and with the cheapest-default fallback strategy (ADR-003/004). Whisper reuses an existing key (zero new credentials); fal.ai is the confirmed video/face/audio gateway (D-12).
**Rejected:** Calling SDKs directly from routes (violates the router rule); raw `child_process` instead of fluent-ffmpeg (would deviate from §5.2 for no test-ability gain, since the injected-runner seam already gives full testability).
**Live-verification deferred (prerequisites not yet present):** the **ffmpeg binary is not installed** (`winget install Gyan.FFmpeg`) and **`FAL_KEY` is not acquired** — same posture as P2's Gemini-billing gap. All P3 code is unit-tested + `tsc`/`build`-clean; live runs are batched into one post-P3 session alongside P1's deferred Stirling checks (sign/HTML/Markdown).

### ADR-015 — OpenCut port: exclude vendor + its own tests from `tsc`; stub Freesound search empty; fix upstream API drift instead of stubbing it out
**Decision:** Three calls made while de-coupling the OpenCut editor closure (`components/video/opencut/`) for P3-UI Stage A. (1) `tsconfig.json`'s `exclude` gained `vendor` and `**/__tests__/**` — `vendor/` is git-ignored raw clones never meant to be type-checked by the app, and OpenCut's own `__tests__` dirs (37 files) have no test runner wired up in OmniX, so excluding both from `tsc` scope is a scoping fix, not a coverage loss. (2) `app/api/sounds/search/route.ts` is a stub returning `{results: [], next: null, count: 0}` — OpenCut's sound panel calls out to Freesound, which is out of scope for OmniX (no key, no PRD line item); an empty terminal page keeps the panel from erroring instead of wiring a real integration. (3) Found two genuine bugs in OpenCut's **own upstream source** (not from the port): `IndexedDBAdapter` callers in two legacy migration files using a stale positional-args convention against the current destructured-object signature, and `actions/keybindings/persistence.ts` importing `isShortcutKey`/`isActionWithOptionalArgs` guards that don't exist anywhere in `vendor/opencut` either. Both were **fixed at the source** (corrected the 4 stale call sites; implemented the two missing guards from the real type definitions) rather than papering over with casts or stubs, since `persistence.ts`'s guards do real work — validating untrusted imported-keybindings JSON.
**Why:** (1)/(2) are the same "don't build what's out of scope" principle as the marketing-chrome deletion already in the Stage A execution doc. (3) matters because these are runtime correctness bugs, not type-level noise — `as any`-ing past them would leave real validation logic silently broken (migrations could throw, imported keybindings could bypass validation).
**Rejected:** wiring a real Freesound integration (no key, no PRD scope); leaving `__tests__` in scope and fixing/deleting 37 files of OpenCut-internal tests OmniX can't run anyway; casting around the `IndexedDBAdapter`/`isShortcutKey` errors instead of fixing them (would have shipped broken migrations and broken keybinding-import validation into production).
**Trade-off:** if OmniX ever adds a test runner for ported code, the `__tests__` exclude will need revisiting (it's a scope cut, not a permanent stance).

### ADR-016 — MotionForge server-render: Playwright headless capture (spawned via a real Node child process, not Bun) + FFmpeg image-sequence encode
**Decision:** For P3-UI Stage C, build a genuine server-side renderer for MotionForge compositions rather than embed its in-browser preview only. A render-target route (`app/video/motionforge-render/page.tsx`) mounts a composition frozen at a controllable frame via MotionForge's own `FrameProvider`; a Playwright page is driven frame-by-frame against it (`page.evaluate` to set the frame, `waitForFunction` for a ready flag, `locator(...).screenshot()` to capture), and FFmpeg assembles the resulting PNG sequence into an MP4 (new `framesToVideo()` on `lib/ffmpeg/client.ts`). Critically, the actual Playwright driving runs in a **separate `node` child process** (`lib/motionforge/capture-script.mjs`, spawned by `lib/motionforge/renderer.ts`), not inline in the Bun-hosted Next.js dev server — `chromium.launch()` hangs indefinitely when invoked from code running inside Bun (confirmed by direct A/B testing: identical call hangs 180s under `bun run`, resolves immediately under `node`), a known category of Bun/Playwright incompatibility around Playwright's pipe-based (fd-based) CDP launch transport. A second, separate fix was needed to make this spawn survive a **production build**: Turbopack statically traces `child_process.spawn()`'s script-path argument for serverless file-bundling and hard-errors when it can't fully resolve the path — `lib/motionforge/renderer.ts` obtains `spawn` via `eval('require')('child_process').spawn` rather than a static `import`, which removes the call from Turbopack's static analysis entirely (dev mode never hit this, since Turbopack's dev server doesn't perform this trace — it only surfaced under `bun run build`).
**Why:** MotionForge's own in-browser `VideoExportManager.exportVideo()` exists and works, but its frame-capture path is reliable only for canvas/WebGL compositions — DOM/CSS compositions like `KineticTypography` fall back to a fragile SVG-`foreignObject` hack in that exporter. A real headless-browser screenshot captures actual rendered DOM through a real browser engine regardless of canvas vs. DOM/CSS, so it's the more general, more reliable choice. The Bun/Node split is the minimum-footprint fix for the launch incompatibility: it keeps the rest of the app on Bun (D-09/ADR-008's confirmed stack) and isolates the one operation that needs vanilla Node to a single child-process boundary, rather than running the whole dev server under Node.
**Rejected:** (a) reusing `VideoExportManager.exportVideo()` directly — unreliable for the DOM/CSS case that is this MVP's actual composition; (b) switching the project's runtime/dev-server to Node to work around the Bun incompatibility — far larger blast radius than necessary, and contradicts the confirmed bun stack choice; (c) trying to force Playwright onto a TCP-based CDP transport instead of pipes from within Bun — not cleanly exposed by Playwright's public launch API, and unproven to actually fix the underlying incompatibility; (d) for the build-time issue, switching the whole project's bundler to webpack via `next build --webpack` — rejected because OpenCut's `opencut-wasm` dependency needs WebAssembly experiments webpack doesn't enable by default, so this would have required configuring WASM support project-wide just to work around an issue isolated to one unrelated module.
**Trade-off:** adds `playwright` as a **production** dependency (it runs at request time) plus a second runtime (`node`) must be present on the host alongside `bun` — acceptable for a single-user local-first tool where both are already normal to have installed, but worth remembering if this ever needs to run somewhere `node` isn't guaranteed (note for a future deploy/Docker decision, not relevant for local dev now).
**ASSUMED:** the Bun/Playwright incompatibility is specific to the pipe-based launch transport and not something a future Playwright/Bun version fixes — if it's later fixed upstream, the child-process spawn could be removed, but there's no harm in keeping it (it costs one extra process per render job, negligible for this workload).

## P3.5 — Cloud-GPU lane

### ADR-017 — Cloud-GPU lane = RunPod Serverless async-poll provider + a pure chain-filter for the "use unrestricted" toggle (router itself unchanged)
**Decision:** Implement the rented Cloud-GPU lane (ADR-006/ADR-010, D-14) as (a) a normal provider in the existing router — `lib/providers/runpod.ts`, a `createRunpodGenerateImage(client, fetchFn)` DI factory identical in shape to `fal.ts`, talking to **RunPod Serverless** (`POST /v2/{endpoint}/run` → poll `GET /v2/{endpoint}/status/{id}` → normalise `output` to a `Buffer`), reporting `costEstimate` from the status payload's `executionTime` × a configured per-second GPU-tier rate — and (b) appended as a `kind: 'gpu'` entry **last** in `generateImageChain` so managed APIs stay the default and the GPU lane is the last resort. The "use unrestricted" toggle (PRD §4.3) is **not** a change to `runChain`; it's a pure pre-filter `filterChainByForce(chain, force?)` applied before `runChain`: `force: 'gpu'` keeps only gpu entries (skipping the cheap managed APIs that would refuse), `undefined` leaves the managed-first chain untouched. MVP proves the lane on **image generation only** (one function end-to-end, per the build philosophy); video (Wan) and face-swap (FaceFusion, P4) are deferred same-shape follow-ons.
**Why:** The router already models three lanes via `ProviderChainEntry.kind` ('managed' | 'gpu' | 'local') and `runChain` already does ordered fallback — so the lane is *additive*, not a rebuild. RunPod Serverless (vs. manual Pods) is the literal mechanism behind ADR-010's "cold-start per job, tear down after" — scale-from-zero workers, REST-driven, no VM management. Async `/run` + poll (not `/runsync`) matches both RunPod's cold-start reality (can exceed runsync's ~90s window) and OmniX's existing submit→jobId→poll job model (ADR-013), so a GPU job needs zero new job infrastructure. Keeping `runChain` untouched and expressing the toggle as a pure, separately-tested filter means the default managed path is provably unchanged and the new logic is trivially unit-testable with no I/O.
**Rejected:** (a) `/runsync` blocking calls — break on minute-long cold starts and don't fit the poll-based job model; (b) adding `force`/lane logic *inside* `runChain` — needlessly complicates a tested, simple function and risks regressing the default path, when a pure pre-filter is cleaner and isolated; (c) a generic shared RunPod multi-endpoint abstraction up front — premature until ≥2 GPU functions exist (image now, video/face later); (d) building the GPU lane for video or face-swap first — face-swap is P4 and carries the consent/watermark boundary (ADR-007), and the build philosophy says prove one function (image, simplest payload, and P2 already has the route+UI to bolt the toggle onto) before scaling out; (e) an app-side "bypass" of managed-API guardrails — forbidden (PRD §4.4); the lane removes *false-positive* friction by running open-weight models, it does not weaken the illegal-content boundary.
**Trade-off / gate:** like fal `generate` and Gemini billing, the code is buildable + unit-testable + `tsc`/build-clean without any account, but **live-verification is blocked on acquiring a RunPod account** (API key + a deployed/community Serverless Flux/SDXL endpoint id + funding). Until then the lane is "built, not live-verified" in STATUS.md. The configured per-second cost rate is an estimate (ledger heads-up, not billing), consistent with how every other provider reports cost.
**ASSUMED:** the RunPod worker `output` shape (base64 image vs. result URL) is worker-image-specific; the provider normalises it in one place and it may need a one-line adjustment once a concrete endpoint is chosen — surfaced at the P3.5 live-verification checkpoint (execution Task G7).

### ADR-018 — Hugging Face Inference as a managed image fallback, via the TS `@huggingface/inference` client (not the Python `huggingface_hub`)
**Decision:** Add Hugging Face Inference Providers as another **managed** image-generation provider (`lib/providers/huggingface.ts`, `createHfGenerateImage` DI factory), positioned in `generateImageChain` **after** the Gemini/OpenAI managed pair and **before** the RunPod `gpu` last-resort. It calls `@huggingface/inference`'s `InferenceClient.textToImage({ model, inputs }, { outputType: 'blob' })` → `Blob` → `Buffer`, defaulting to `black-forest-labs/FLUX.1-schnell` (overridable via `HF_IMAGE_MODEL`). It is **text-to-image only**: an edit request (source image present) throws so `runChain` falls through to the edit-capable providers. Inert without `HF_TOKEN`.
**Why:** HF Inference Providers is a cheap, broad managed path that *also* reaches open-weight models (FLUX/SDXL) through HF's provider routing — a useful fallback that overlaps the "unrestricted" goal without standing up a GPU. It slots into the existing provider-router pattern (ADR-004) as a one-file additive change, exactly like fal/RunPod. **TS over Python:** OmniX is a Next.js/TS app with server-side providers; `@huggingface/inference` (the JS client, `InferenceClient`) runs in-process in the route handler with zero extra runtime. The Python `huggingface_hub` the user linked would mean a separate Python service/subprocess for no benefit — its CLI (`hf auth login` / model downloads) is a useful local *tooling* aid but not part of the app runtime; the app only needs `HF_TOKEN`.
**Rejected:** (a) the Python `huggingface_hub` client — wrong runtime for this stack, adds a process boundary; (b) making HF the *primary* image path — D-04 fixes Gemini primary; HF is positioned as a cheaper fallback (escalate-on-failure per ADR-003); (c) wiring HF into the edit chain — its `textToImage` has no source-image input, so it correctly throws and defers to Gemini/OpenAI for edits; (d) per-call cost derived from usage — HF doesn't return a simple per-image price (varies by routed provider), so a flat heads-up estimate is used, consistent with fal/gemini.
**Trade-off / gate:** live-verification needs an `HF_TOKEN` (free tier gives monthly credits, then PAYG — fits the pay-per-use rule); until set, the entry is inert and unverified, same posture as fal/RunPod. Model availability on HF's routed providers shifts over time, so the default model is env-overridable. Process note: this was added as a single-provider expansion under the existing router pattern (ADR + tests + changelog) rather than a full plan/execution doc, proportionate to a one-file mechanical addition — flag if a fuller plan is wanted.
**ASSUMED:** `FLUX.1-schnell` stays available on HF's free/routed inference; if a chosen model 404s or requires a specific `provider`, set `HF_IMAGE_MODEL` (and, later, optionally a provider override) — surfaced at the HF live-verification checkpoint.

## P4 — Face / AR

### ADR-019 — Face swap (Stage B): consent + watermark enforced in the route (not the UI); fal-ai/face-swap schema is ASSUMED (easel-ai's fallback is confirmed deprecated)
**Decision:** `app/api/face/swap/route.ts` refuses a swap outright — before calling any provider — unless the request includes `consent: 'true'`; the output is watermarked by **default** (`watermark` must be explicitly `'false'` to skip it, opt-out not opt-in). This is the concrete implementation of the non-negotiable safety boundary (ADR-007/D-10/D-15/D-16): a consent reminder + a watermark/metadata option for face-swap of real, identifiable people. `lib/face/watermark.ts` (`applyWatermark`) draws a real, visible bottom-right text overlay (via an SVG composite, sharp) plus an EXIF `ImageDescription` tag noting AI-generated content — a practical **metadata tag**, not full cryptographic C2PA Content Credentials signing (manifest signing + trust lists is a separate, much larger spec; out of scope here). The provider (`lib/providers/fal-faceswap.ts`, `createFalSwapFace`) follows the established DI-factory pattern (mirrors `fal.ts`/`runpod.ts`): uploads both images via `fal.storage.upload`, calls `fal-ai/face-swap` with `{ base_image_url, swap_image_url }`, expects `{ image: { url } }` back. **That exact schema is ASSUMED, not verified**: research at build time found no live, primary-source documentation for `fal-ai/face-swap`'s current input schema (fal.ai's own `/api` pages 404'd without auth), and the PRD's originally-cited fallback, `easel-ai/advanced-face-swap`, is now confirmed **deprecated** ("This model is no longer supported") — so the PRD's two-option face-swap plan has one option already gone. The chosen field names follow the most consistent naming convention observed across fal's other still-active image models.
**Why:** Mirroring the existing DI-factory/router pattern (ADR-004) keeps Stage B's provider code identical in shape to every other provider, so the only genuinely new code is the safety gate and the watermark module — both small, pure, and independently testable. Putting the consent/watermark logic in the **route**, not the UI, means it can't be bypassed by a different client (a future mobile app, a script, a different UI) — the boundary travels with the capability, not with one screen. Defaulting watermark to **on** matches "safe path is the path of least resistance" rather than relying on a caller remembering to opt in.
**Rejected:** (a) trusting the UI's consent checkbox alone — a UI-only gate is bypassable by anyone calling the route directly; (b) implementing full C2PA Content Credentials (cryptographic manifest signing against a trust list) — a legitimate future upgrade, but a separate, large spec disproportionate to this stage; a metadata tag + visible watermark delivers the PRD's stated intent ("watermark/C2PA-metadata **option**") without that scope; (c) blocking Stage B entirely until fal's exact schema could be confirmed — instead built + unit-tested against the best-evidenced schema, flagged ASSUMED, consistent with how RunPod's worker-output shape was handled (ADR-017); (d) silently picking a different fal model without flagging the uncertainty — would hide a real risk that the live call may need correction.
**Trade-off / gate:** live-verification needs the fal account funded (it's currently "Exhausted balance," the same gate as `generateVideo` — see [[deferred-api-key-integrations]]) **and** the field-name assumption confirmed against a real response; a live test that currently returns "Forbidden" (account balance) at least proves the request reaches fal correctly-authenticated, but does not yet prove the schema is right. The metadata tag is informational, not cryptographically verifiable — a viewer can strip it; the visible watermark is the load-bearing part of "can't quietly use this for impersonation."
**ASSUMED:** `fal-ai/face-swap` accepts `{ base_image_url, swap_image_url }` and returns `{ image: { url } }` — must be reconfirmed at the live-verification checkpoint (when the fal account is funded); if wrong, only `lib/providers/fal-faceswap.ts`'s request/response mapping needs correction, not the route, watermark, or safety-gate code.

### ADR-020 — RunPod worker pinned to the official `runpod/worker-comfyui:5.8.6-flux1-schnell` image; ADR-017's "ASSUMED" worker schema is now CONFIRMED
**Decision:** When the user set up a real RunPod account, the worker-output ambiguity ADR-017 flagged was resolved by researching the **official** `runpod-workers/worker-comfyui` repo (github.com/runpod-workers/worker-comfyui) directly — its README and its own test fixture (`test_resources/workflows/workflow_flux1_schnell.json`) give the **confirmed, primary-source** request/response schema, not a guess. Request: `{ input: { workflow: <ComfyUI API-format graph JSON> } }` — a full node graph, not a bare prompt. Response on `COMPLETED`: `{ output: { images: [{ filename, type: 'base64'|'s3_url', data }] }, executionTime, delayTime }` — `data` is base64 image bytes by default (no S3 configured) or a downloadable URL when `type:'s3_url'`. `lib/providers/runpod.ts` now embeds the exact FLUX.1-schnell text-to-image graph from that fixture (`buildFluxSchnellWorkflow`), injecting the prompt into node `"6"` (`CLIPTextEncode`) and a fresh random seed into node `"25"` (`RandomNoise`) per call, and `outputToBuffer` checks `type` explicitly instead of guessing across several possible field names. The endpoint should be deployed from the **official tagged image** `runpod/worker-comfyui:5.8.6-flux1-schnell` (ships with the FLUX.1-schnell checkpoint baked in — no separate model upload/storage needed), not the bare `base` image (which has no models).
**Why:** ADR-017 explicitly flagged the worker output shape as worker-specific and likely to need a tweak once a concrete endpoint existed — this is that tweak, done properly by going to the primary source rather than guessing again. Embedding a known-good workflow graph (rather than asking the user to hand-author ComfyUI JSON) keeps the integration a one-line `RUNPOD_API_KEY`/`RUNPOD_IMAGE_ENDPOINT_ID` config away from working, consistent with every other provider's "set the keys, it just works" posture.
**Rejected:** (a) a generic/bring-your-own-workflow input (e.g. accepting arbitrary workflow JSON from the caller) — unnecessary generality for a single fixed text-to-image function; (b) the `base` Docker image + manually uploading the FLUX.1-schnell checkpoint to network storage — the `flux1-schnell`-tagged image already bundles it, simpler and reproducible; (c) silently treating `s3_url`'s `data` field as if it were base64 (the old normaliser's generic fallback would have done this, producing a corrupted image with no error) — now explicitly branches on `type`.
**Trade-off:** the `flux1-schnell` image is ~32GB, so the **first** cold start after deploying the endpoint will be slow while RunPod pulls it; subsequent cold starts should be faster only if the same physical worker is reused (not guaranteed on serverless). `numFaces`/image size are fixed at 1024×1024 in the embedded graph for now — a future enhancement could parameterise width/height from `GenerateImageInput` if needed, not done here since the existing managed providers don't expose that either.
**Verified:** `bun test lib/providers/runpod.test.ts` — 7/7 pass against a fake client (workflow construction, base64 decode, s3_url download, FAILED/timeout/no-image error paths, source-image-edit fast-fail). `tsc`/`build` clean. The actual GPU call remains live-gated on deploying this exact image + funding the endpoint (tracked in [[deferred-api-key-integrations]]).

### ADR-021 — P4 video swap uses documented PixVerse Swap; FaceFusion is a separate explicit RunPod worker contract
**Decision:** Video face swap's managed provider is `fal-ai/pixverse/swap`, researched against fal's current official documentation: OmniX uploads the target video and reference image, calls `{ video_url, image_url, mode:'person', resolution:'720p', original_sound_switch:true }`, then downloads `video.url`. The GPU fallback is a separate `RUNPOD_FACE_ENDPOINT_ID`, not the ComfyUI image endpoint. Its minimal worker contract is fixed in `lib/providers/runpod-face.ts`: OmniX submits base64 image/video + MIME fields and accepts either `video_url` or `video_base64` in a completed job. The route-level consent gate and default visible FFmpeg video watermark apply regardless of lane.
**Why:** The managed schema is current and primary-source documented. FaceFusion is not a ComfyUI image workflow, so reusing the image endpoint would be undocumented and brittle. The narrow worker contract isolates the user-deployed piece while retaining normal router fallback and cost accounting.
**Rejected:** client-side fal keys/uploads; sharing the ComfyUI image endpoint; a UI-only consent marker; unwatermarked default output. **Trade-off:** live verification requires fal funding and a purpose-built FaceFusion worker, so its output normalisation is unit-tested but an external gate.

### ADR-022 — Production hosting is Vercel-led hybrid: Blob + Postgres + Cloud Tasks + private Cloud Run workers
**Decision:** OmniX production will host the Next.js UI, authenticated browser-facing routes, and provider router on Vercel; use Vercel Blob for durable files, Neon Postgres for the ledger, Google Cloud Tasks for durable dispatch, and private Cloud Run workers for the Stirling-PDF JAR and FFmpeg/Playwright/MotionForge jobs. Local development keeps its SQLite/filesystem/in-process adapters. Browser AR, Konva, and client-side OpenCut remain browser work.
**Why:** Vercel does not provide persistent local filesystem storage for SQLite/workspace files, and a function lifecycle is unsuitable for the current un-awaited job runner or bundled JVM/FFmpeg/Chromium workloads. This preserves Vercel as the personal app's only public surface while giving the binary-heavy workloads a scale-to-zero, bounded worker runtime. The adapter split permits local development without Docker and avoids a one-way big-bang migration.
**Rejected:** Vercel-only deployment (cannot safely retain SQLite/local outputs or worker processes); a permanently running VM (idle cost for personal use); moving cloud API keys to the browser; continuing to expose filesystem paths as asset identifiers. **Trade-off:** adds managed-service accounts and a durable queue, but each is pay-for-use/scale-to-zero and makes production jobs restart-safe.
**ASSUMED:** Google Cloud Run + Tasks is the lowest-complexity personal-use worker pairing for this project. The exact region, database plan, owner login provider, size limits, and worker images must be confirmed during Phase A before code migration begins.
