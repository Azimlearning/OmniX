# Execution — Dedicated tool pages, all-module gallery, drag-and-drop

Companion to `refdocs/plans/2026-07-25-tool-pages-restructure.md`. Build order as executed:

## 1. Shared infra
- `lib/tools/types.ts` — `GalleryTool`/`ModuleTool`/`ModuleId` types (category-aware).
- `lib/tools/{pdf,video,image,face}.ts` — tool lists moved verbatim out of the old page files, each
  entry tagged with a `category` where the module benefits from grouping (PDF: Organize / Optimize /
  Convert to PDF / Convert from PDF / Edit / Security / Forms & Analysis; Video: Edit / AI / Editor;
  Image/Face: none).
- `lib/tools/index.ts` — `ALL_TOOLS`, `TOOLS_BY_MODULE`, `toolHref()`.
- `components/tools/ToolPageShell.tsx` — shared per-tool page chrome.
- `components/tools/Dropzone.tsx` — generic drag-and-drop file input.
- `components/tools/ReorderableFileList.tsx` — generic drag-to-reorder file cards.
- `components/tools/ToolGallery.tsx` — updated to read `GalleryTool` from `lib/tools/types`, link to
  `${basePath}/${id}` instead of `${basePath}?tool=${id}`, and render category filter chips when 2+
  categories are present.
- `components/home/ToolGrid.tsx` — renders `ALL_TOOLS` with a module filter-chip row.
- `components/shell/NavDropdown.tsx` + `components/shell/ShellNav.tsx` — per-module dropdown fed by
  `TOOLS_BY_MODULE`.
- `app/globals.css` — new `.dropzone`, `.reorder-*`, `.nav-dropdown-*` rules (brutalist idiom: thick
  borders, no rounding, Archivo Black uppercase labels).

## 2. PDF module (27 tools)
- Extracted `components/pdf/{FileOpSection,SignSection,AnalyzeSection,FormFillSection}.tsx` out of
  the old `app/pdf/page.tsx`; `ComparePdf.tsx` already lived on its own.
- `FileOpSection` gained a `reorderable` prop (drives `ReorderableFileList`) and swapped its bare
  `<input type="file">` for `Dropzone`. Its PDF-page thumbnail generator (`renderPdfPageThumbnail`)
  imports `pdfjs-dist` *inside the async function*, not at module scope — keeps the component
  SSR-safe without needing a `next/dynamic(ssr:false)` wrapper (only `ComparePdf.tsx` and the new
  `compare/page.tsx` need that, since they import pdfjs-dist at module scope).
- New `components/pdf/PageThumbnailReorder.tsx` (drag pages of one PDF) +
  `components/pdf/ReorderPagesSection.tsx` (bespoke composition: file Dropzone → thumbnails → submit
  to `/api/pdf/reorder` with the computed `pageNumbers` string) — replaces the old bare "type 3,1,2"
  text field for Reorder Pages only.
- 27 route files under `app/pdf/<id>/page.tsx` (`merge, split, reorder, rotate, crop, compress,
  repair, pdfa, html, markdown, image-to-pdf, office-to-pdf, word, image, powerpoint, excel,
  pdf-markdown, watermark, redact, page-numbers, ocr, protect, unlock, sign, form-fill, analyze,
  compare`) — each a thin `ToolPageShell` + section component with that tool's props (lifted directly
  from the old `?tool===` conditional branch). `compare/page.tsx` keeps the `'use client'` +
  `next/dynamic(ssr:false)` wrapper the old page used for `ComparePdf`.
- `app/pdf/page.tsx` collapsed to `<ToolGallery module="pdf" tools={PDF_TOOLS} .../>`.
- `merge` and `image-to-pdf` pass `reorderable`; merge's thumbnail generator is pdf.js (files are
  PDFs), image-to-pdf's isn't (files are images — `ReorderableFileList`'s built-in
  `file.type.startsWith('image/')` fallback handles it).

## 3. Video module (10 tools)
- Extracted `components/video/{FileOpSection,MotionForgeSection,GenerateSection,SeedanceSection}.tsx`.
- Video's `FileOpSection` (job-polling shape, distinct from PDF's) gained a per-`FileFieldConfig`
  `reorderable` flag, used only by Join Clips (`concat`) — no thumbnail generator passed (explicit
  scoping cut: no video-frame thumbnailing), so clips show as plain draggable rows.
- 9 new routes (`trim, transcode, audio, concat, subtitles, transcribe, generate, seedance, motion`).
  `editor` already had its own route (`/video/editor`) predating this pass — untouched.
  `/video/motionforge-render` is a separate, pre-existing internal Playwright capture target, not a
  user-facing tool — also untouched.
- `app/video/page.tsx` collapsed to the gallery.

## 4. Image module (3 tools)
- Extracted `components/image/{EditSection,GenerateSection}.tsx`; `ManualCanvas` already its own file.
- 3 routes: `canvas` (keeps the `next/dynamic(ssr:false)` Konva wrapper), `generate`, `edit`.
- `app/image/page.tsx` collapsed to the gallery.

## 5. Face module (3 tools)
- Extracted `components/face/{FaceSwapSection,FaceSwapVideoSection}.tsx`; `ARStage` already its own
  file.
- 3 routes: `ar` (keeps the `next/dynamic(ssr:false)` MediaPipe wrapper), `swap-photo`, `swap-video`.
- `app/face/page.tsx` collapsed to the gallery.

## Verification performed
- `bunx tsc --noEmit` — clean after each module and at the end.
- `grep -r '\?tool=' app components` — no hits.
- Pending at write time: `bun run build` and a browser smoke pass (tracked in the plan doc's
  Verification section — do this before calling the session done).
