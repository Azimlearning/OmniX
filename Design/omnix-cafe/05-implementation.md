# Implementation notes

## Suggested project structure

```text
components/cafe/
  LedgerMasthead.tsx
  CounterTile.tsx
  ChapterBanner.tsx
  MenuTable.tsx
  ThesisPanel.tsx
  LedgerAppendix.tsx
  PourSlip.tsx        # locality
  TheTab.tsx          # cost
  CounterLane.tsx      # House Blend / Guest Roaster / Private Reserve
  RouteSlip.tsx        # provider chain
  ConsentSlip.tsx      # Mask Counter gate only
  TheCounter.tsx       # drop zone
  OrderButton.tsx      # per-counter verb CTA
content/
  menu.ts              # PDF-01..PDF-24 style product data, keyed by real route/tool
```

Keep menu/product data as data (`content/menu.ts`), not hard-coded JSX, so
each counter's menu can grow (OmniX has ~24 PDF operations; the mockup only
showed a curated 12) without turning `MenuTable` into a monolith.

## Ripple order (once a plan/execution doc exists — see below)

Rebuild one counter at a time, never all four at once:

1. **The Matcha Bar (PDF)** first — it's the flagship, it's already
   functionally complete (P1 done per `refdocs/STATUS.md`), and it's the
   counter the whole concept was designed around. Proves the system against
   real content (the actual ~24 PDF tools) before touching anything else.
2. **Home shell + masthead** — the ledger strip and four-counter hero board
   are the front door; get them right once the Matcha Bar proves the token
   system works against real data.
3. **The Darkroom (Image)** — reuses the old system's "editor inverts to
   ink" convention almost unchanged, so it's the next-lowest-risk rebuild.
4. **The Steam Press (Video)** — same shape as Image, mostly metered lanes.
5. **The Mask Counter (Face)** last, and with the most care — the Consent
   Slip is the highest-stakes component in the system and deserves its own
   focused pass, not a rushed reskin at the end of a sprint.
6. **The Ledger / `/dashboard`** — rebuild last, since it aggregates data
   from all four counters and is easiest to get right once their individual
   Pour Slip / Tab / Route Slip components already exist.

## CSS architecture

- CSS Grid for editorial/chapter regions; flexbox only for local alignment.
- `clamp()` for all display type; body copy stays at a stable, non-fluid
  size for reading comfort.
- Build every chapter from the small primitive set in `03-components.md` —
  rule, label, tile, headline, menu row — rather than one-off layouts.
- No external font loading — the display "condensed grotesk" effect is
  achieved with weight (900) + tight tracking + uppercase on a system sans
  stack (see `tokens.css`), not a licensed font file. If a licensed
  condensed grotesk is added later, swap `--font-display` in one place.

## Responsive checklist

- Desktop (≥1280px): full editorial tension — four-column tile grids,
  five-column menu rows, side-by-side ticket layout.
- Tablet (810–1279px): menu rows may drop to 3 columns; ticket layout can
  stay side-by-side or stack, judge per counter.
- Mobile (<810px): menu rows stack (code/name/tag on one line, spec and
  function below — already implemented this way in the validated mockup);
  ticket becomes single-column; wide tables (the Ledger) scroll horizontally
  inside their own container, never the page body.
- Test at the 809/810px and 1279/1280px boundaries specifically, matching
  the matcha-cartel capture's own breakpoints.

## Before the real build

CLAUDE.md's mandatory rule #2 ("Plan before you build") applies here: this
`Design/omnix-cafe/` folder is the *design* spec, not a plan/execution doc.
Before any counter above gets rebuilt in `app/`, create:

- `refdocs/plans/<date>-omnix-cafe-redesign.md` — what's changing per
  counter, in what order, and why (this file's "Ripple order" section is a
  starting point, not a substitute).
- `refdocs/execution/<date>-omnix-cafe-redesign.md` — the concrete
  file-by-file steps for whichever counter is being rebuilt first.

Also log the redesign itself as an ADR in `refdocs/changelog/DECISIONS.md`
(done as part of this session — see ADR-028) so the old brutalist system
isn't silently forgotten as "why did we have module colors like this."

## Study source

The palette/type/spacing choices in `02-system.md` are an *original* system
inspired by the transferable principles in `Design/matcha-cartel/` — they do
not reuse its exact colors, fonts, or copy. That folder remains useful for
understanding *why* certain choices (hard edges, scale-contrast type, chapter
pacing) were made here, but should not be treated as source material to copy
directly.
