# Execution — OmniX Cafe ripple

Companion to `refdocs/plans/2026-07-26-omnix-cafe-redesign.md`. File-by-file
steps, in the order executed.

1. **`app/globals.css`** — replace brutalist tokens/rules with cafe tokens
   (`--paper/--ink/--acid/--ember/--steel/--plum/--crema` + `-deep` variants,
   `--rule`), reusing the three already-loaded fonts (Archivo Black → display,
   Work Sans → body, Space Mono → meta) instead of adding new font loads.
   Keep every existing class name; change only the rules inside them
   (hairline 1px borders instead of 3/5px, hover eases instead of instant
   flips, `--module-color` now resolves to acid/ember/steel/plum).
2. **`lib/tools/types.ts`** — add `productName?: string` to `GalleryTool`;
   export `MODULE_ACCENT` and `MODULE_COUNTER` (number + counter name) keyed
   by `ModuleId`.
3. **`lib/tools/pdf.ts`** — add `productName` to all 27 entries (full matcha
   product menu, not just the 12 shown in the concept mockup).
4. **`lib/tools/video.ts`**, **`lib/tools/image.ts`**, **`lib/tools/face.ts`**
   — add a lighter `productName` per tool matching that counter's own
   vocabulary (press/steam for Video, print/develop for Image, mask/seal for
   Face) — distinct from PDF's matcha vocabulary, per
   `Design/omnix-cafe/01-identity.md` ("four different crafts, one house").
5. **`components/home/ToolGrid.tsx`** — use `MODULE_ACCENT`; render
   `productName` as a small mono tag above the tool title; Pour Slip copy
   (`HOUSE POUR` / `SENT OUT`) instead of "Stays local" / "Leaves machine".
6. **`components/tools/ToolGallery.tsx`** — same accent/productName/Pour-Slip
   treatment; kicker becomes `MODULE_COUNTER` framing (`01 — THE MATCHA BAR`).
7. **`components/tools/ToolPageShell.tsx`** — kicker includes the counter
   name; back-link copy unchanged (still needs to say what module you're
   returning to).
8. **`components/tools/Dropzone.tsx`** — default hint copy → cafe voice.
9. **`components/pdf/FileOpSection.tsx`**, **`SignSection.tsx`**,
   **`FormFillSection.tsx`**, **`ReorderPagesSection.tsx`** — submit button
   label → `Brew`; loading/status copy → `Brewing…` / `Batch ready.`;
   `outputPath`/error copy untouched (still needs to be literal for
   debugging a real failed job).
10. **`app/page.tsx`** — add the four-counter masthead framing above the
    existing `ToolGrid`; keep the real ledger strip copy as-is.
11. **`app/pdf/page.tsx`**, **`app/video/page.tsx`**, **`app/image/page.tsx`**,
    **`app/face/page.tsx`** — gallery `title`/`description` reworded to name
    the counter.
12. **`app/dashboard/page.tsx`** — heading/section copy → Ledger voice; table/
    query logic untouched.
13. **`app/login/page.tsx`** — light copy pass.
14. Run `npx tsc --noEmit` (or `bun run build`) — fix any type errors from
    the new `productName` field or accent constants before calling this done.
15. Update `refdocs/STATUS.md` and `refdocs/changelog/CHANGELOG.md`.
