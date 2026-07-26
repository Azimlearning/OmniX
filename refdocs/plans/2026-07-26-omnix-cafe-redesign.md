# Plan — Ripple the OmniX Cafe design system into the app

## Goal

Replace the brutalist iLovePDF×RawBlock visual system (archived at
`Design/archives/omnix-DESIGN.md`) with the OmniX Cafe editorial system
(`Design/omnix-cafe/`) across the live app, in one pass, using the existing
shared-component architecture rather than touching ~50 page files
individually.

## Why one pass instead of the staged ripple order in `05-implementation.md`

That doc's counter-by-counter order (Matcha Bar → shell → Darkroom → Steam
Press → Mask Counter → Ledger) assumed each module would need its own
bespoke component work. In practice the app already centralizes styling and
tool chrome:

- `app/globals.css` — one stylesheet drives nearly every page via semantic
  classes (`.tool-card`, `.tool-panel`, `.locality-badge`, `.dropzone`, …)
- `components/tools/{ToolGallery,ToolPageShell,Dropzone,ReorderableFileList}.tsx`
  — shared shells used by all four modules
- `lib/tools/{pdf,video,image,face}.ts` — data-driven tool catalogs

Rewriting the stylesheet + shared components + catalog data therefore
reskins all four counters simultaneously. The bespoke, per-module component
work the staged order was hedging against (Consent Slip on Face, editor
inversion on Image/Video) is comparatively small and is handled in the same
pass below.

## Scope

1. `app/globals.css` — full token/class rewrite to the cafe system (paper/
   ink/acid/ember/steel/plum/crema), replacing the brutalist thick-border
   black/white/module-hue system. Class names stay stable so no page.tsx
   needs to change just to pick up the new look.
2. `lib/tools/types.ts` — add `MODULE_ACCENT` / `MODULE_COUNTER` constants
   and an optional `productName` field on `GalleryTool`.
3. `lib/tools/{pdf,video,image,face}.ts` — add a `productName` (the matcha/
   cafe product name) to every tool, alongside its existing literal
   title/description, which stay unchanged for real usability (a user
   searching for "compress" must still find "Compress PDF").
4. `components/home/ToolGrid.tsx`, `components/tools/ToolGallery.tsx`,
   `components/tools/ToolPageShell.tsx`, `components/tools/Dropzone.tsx` —
   render the product name/counter framing, use `MODULE_ACCENT`, reword the
   locality badge to Pour Slip copy (`HOUSE POUR` / `SENT OUT`).
5. `components/pdf/{FileOpSection,SignSection,FormFillSection,ReorderPagesSection}.tsx`
   — button verb → `Brew` (the Matcha Bar's Order Button verb), status copy
   → cafe voice (`Brewing…`, `Batch ready.`).
6. `app/page.tsx` — home masthead: keep the real ledger strip, add the
   four-counter framing above the existing `ToolGrid`.
7. `app/{pdf,video,image,face}/page.tsx` — gallery title/description updated
   to name each counter.
8. `app/dashboard/page.tsx` — reword to "The Ledger" in the cafe voice;
   underlying data/table structure unchanged.
9. `app/login/page.tsx` — light copy pass only.

## Explicitly out of scope for this pass

- `components/video/opencut/**` — a vendored, embedded third-party editor;
  not reskinned (per `Design/omnix-cafe/05-implementation.md`, the editorial
  motion system applies to the shell, not an embedded working canvas).
- Any change to API routes (`app/api/**`) or job/provider logic — this is a
  visual/copy ripple only.
- A dedicated Consent Slip visual rebuild beyond copy — Face's consent-gate
  *logic* is unchanged; if a dedicated `ConsentSlip` component doesn't
  already exist as such, that's a follow-up, not blocking this pass.

## Verification

`tsc --noEmit` (or the project's build script) after the edits, since this
touches TypeScript data files and shared components used across every route.
