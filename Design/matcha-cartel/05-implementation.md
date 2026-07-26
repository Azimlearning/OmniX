# Implementation notes

## Suggested project structure

```text
app/
  page.tsx
  globals.css
components/matcha-study/
  ArchiveMasthead.tsx
  EvidenceTile.tsx
  ChapterBanner.tsx
  EditorialGrid.tsx
  ProductProtocol.tsx
  ArchiveAppendix.tsx
content/
  chapters.ts
```

Keep chapter content as data. It allows each chapter to use its own composition
without hard-coding a single monolithic page component.

## CSS architecture

- Use CSS Grid for editorial regions; reserve flexbox for local alignment.
- Define desktop first only for art direction; explicitly design tablet and
  mobile rather than merely stacking the desktop composition.
- Use `clamp()` for display type. Give body copy a stable reading size.
- Model every visual chapter with a small set of reusable primitives: rule,
  label, crop, headline, metadata, and grid.
- Load only licensed/replacement fonts. The captured font names identify the
  visual roles; they do not grant reuse rights.

## Responsive checklist

- Desktop: preserve asymmetric grid tension and full-bleed chapter bands.
- Tablet: simplify column count but retain chapter-to-chapter contrast.
- Mobile: prioritise document order; keep captions adjacent to their images;
  reduce huge display type before it becomes illegible.
- Test at the observed breakpoints: 809/810 px and 1279/1280 px.

## Study source

Captured evidence lives outside this design folder:

- `ditto.site/compiler/output/matcha-cartel/.clone/source/screenshots/`
- `ditto.site/compiler/output/matcha-cartel/.clone/source/capture/dom-*.json`
- `ditto.site/compiler/output/matcha-cartel/.clone/source/capture/css/`

Those files are useful for visual study. Do not treat them as a license to reuse
the site's brand, artwork, or content.
