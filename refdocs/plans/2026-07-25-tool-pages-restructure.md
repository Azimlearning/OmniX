# Plan — Dedicated tool pages, all-module gallery, drag-and-drop

## Why this exists

Every module (`app/pdf`, `app/video`, `app/image`, `app/face`) was one client page branching on a
`?tool=` query param to render an inline section component — PDF alone carried 27 tools this way in a
772-line file. The home page's `ToolGrid` hardcoded a curated 10-tool list, not the full 43-tool
surface. The top nav was flat links only. File selection was a bare `<input type="file">` everywhere.

Triggered by the user supplying iLovePDF screenshots as UX inspiration (categorized tool tabs, a
dropdown sub-nav, one URL per tool, drag-and-drop upload with draggable thumbnail reordering) and
asking for the same interaction patterns applied to OmniX's own brutalist visual identity — not a
reskin. Scope explicitly confirmed with the user: all four modules, not just PDF.

## What changed

1. **Shared tool registry** (`lib/tools/{pdf,video,image,face,index,types}.ts`) — single source of
   truth for each module's tool list (id, title, description, icon, `leaves`/`cost`, optional
   `category`), replacing four copies of `XXX_TOOLS` that used to live inline in each module's page
   file. `ALL_TOOLS` / `TOOLS_BY_MODULE` feed the home grid, the nav dropdowns, and each module's
   gallery from one place.
2. **Dedicated per-tool routes** — every one of the 43 tools now has a real URL
   (`/pdf/merge`, `/video/trim`, `/image/generate`, `/face/swap-photo`, …) instead of `?tool=`. Each
   route file is small: `ToolPageShell` (shared chrome: back-link, kicker, `<h1>`) + the module's
   existing section component, configured with that tool's props. Section components moved out of
   the old monolithic page files into `components/<module>/*.tsx`. `app/<module>/page.tsx` collapsed
   to just `<ToolGallery module="…" tools={…} />`.
3. **`ToolGallery` category filter chips** — reuses CSS classes (`.tool-filters`/`.filter-chip`) that
   were already defined in `globals.css` but never wired to anything. Renders only when a module's
   tools carry 2+ distinct categories (PDF: 7 groups, Video: 3 groups; Image/Face stay uncategorized
   and show no filter row).
4. **Home page — all 43 tools**, with the same module-filter-chip pattern.
5. **Nav dropdown** (`components/shell/NavDropdown.tsx`) — each module's nav link gained a caret that
   opens a bordered panel listing that module's tools, grouped by category where present.
6. **Drag-and-drop upload** (`components/tools/Dropzone.tsx`) — replaces every bare
   `<input type="file">` across all extracted section components.
7. **Drag-to-reorder**, two components for two distinct cases:
   - `components/tools/ReorderableFileList.tsx` — reordering multiple *selected files* (PDF Merge,
     PDF Image-to-PDF/JPG-to-PDF, Video Join Clips). Injectable `getThumbnail` keeps pdf.js out of
     the generic component; falls back to an object-URL thumbnail for images, a generic icon
     otherwise (video clips get no thumbnail — explicit scoping cut, noted below).
   - `components/pdf/PageThumbnailReorder.tsx` — reordering *pages within one PDF* (Reorder Pages
     only), rendering real page thumbnails via pdf.js (same lazy-import pattern as `ComparePdf.tsx`)
     and emitting the page order as the `pageNumbers` string `/api/pdf/reorder` already expects.
   Both use plain HTML5 drag-and-drop — no new dependency — with Up/Down buttons kept as the
   accessible/keyboard fallback (dragging alone isn't operable without a pointer).

## Explicit scoping cuts (not silent gaps)

- Old `?tool=` query links are not preserved/redirected. Single-user local app, nothing external
  depended on them, and these routes were unverified from the prior session anyway — clean cutover.
- Page-thumbnail drag reordering is PDF Reorder Pages only. Split/Crop/Page-numbers keep simple
  range/number fields — those aren't reordering operations.
- Video clip thumbnails in `ReorderableFileList` are not implemented (no frame-capture) — Join Clips
  shows draggable rows with a generic file icon instead of a real thumbnail.

## Verification

- `bunx tsc --noEmit` after each module's migration and once at the end — clean throughout.
- `bun run build` — production build.
- Browser smoke test: home grid (all 43 cards + module filter), nav dropdown open/close + links, PDF
  Merge drag-reorder + thumbnails, PDF Reorder Pages drag-reorder, one Video/Image/Face tool each.
- `grep -r '?tool=' app components` — confirmed no remaining references to the old scheme.

See `refdocs/execution/2026-07-25-tool-pages-restructure.md` for the file-by-file build order and
`DECISIONS.md` ADR-026 for the URL-scheme cutover and "no new drag-and-drop dependency" calls.
