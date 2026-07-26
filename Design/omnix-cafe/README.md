# OmniX Cafe — design system

This is the active visual identity for OmniX, replacing the brutalist
iLovePDF×RawBlock system archived at `Design/archives/omnix-DESIGN.md`. It is
an original system built by applying the *transferable principles* studied in
`Design/matcha-cartel/` (editorial voice, acid/paper/ink contrast, hard edges,
scale-contrast typography) to OmniX's own subject matter — it does not reuse
matcha-cartel's brand, copy, or exact palette.

## The concept

OmniX becomes a small, serious, four-counter cafe. Each of the four modules is
a counter you walk up to; each function inside a module is a product on that
counter's menu. **PDF is the flagship counter — it *is* the matcha** — every
PDF operation (compress, merge, sign, OCR…) is reframed as a matcha product
or grade. The other three modules get their own material metaphor so the
concept covers the whole app, not just PDF:

| # | Module | Counter | Metaphor |
|---|---|---|---|
| 01 | PDF | **The Matcha Bar** | Document ops as matcha products/grades |
| 02 | Video | **The Steam Press** | Motion work as pressing/steaming a batch |
| 03 | Image | **The Darkroom** | Image edits as developing a print |
| 04 | Face | **The Mask Counter** | Face-swap/identity as a back-room, consent-gated |

The real product truths (local-first PDF, pay-per-use cloud AI, provider
fallback chains, consent-gated face-swap, a running spend ledger) are not
decoration on top of this concept — they're what the concept is built to
carry. See `01-identity.md` for how each hard constraint maps to a cafe
device.

## Reading order

1. [Identity and concept](./01-identity.md) — the metaphor, per-counter
   identity, voice.
2. [System and tokens](./02-system.md) — palette, type, spacing, contrast
   guardrails.
3. [Components](./03-components.md) — every reusable piece, including the
   reskinned signature components carried over from the old system.
4. [Motion and interaction](./04-motion.md) — scroll/hover/reveal behaviour.
5. [Implementation notes](./05-implementation.md) — file structure, ripple
   order, responsive rules.

`tokens.css` in this folder is a ready-to-drop custom-properties file. It is
not yet wired into `app/globals.css` — this folder is the design spec for the
eventual build, not the build itself.

## What's proven already

`Design/OmniX Cartel — Redesign Mockup` (published as a Claude artifact
during the design session that produced this folder) validated the full
narrative flythrough — masthead, four-counter hero board, the Matcha Bar
menu, a working order-ticket mockup, the thesis panel, and a ledger appendix
— including real hover/scroll/click interaction. This folder formalizes that
mockup into a system other pages and modules can be built from consistently.

## Before building

CLAUDE.md requires a plan doc (`refdocs/plans/`) and execution doc
(`refdocs/execution/`) before any non-trivial implementation. This folder is
the design spec; a plan/execution doc pair for *ripple-ing this into
`app/`* still needs to exist before touching real pages. See
`05-implementation.md` → "Before the real build."
