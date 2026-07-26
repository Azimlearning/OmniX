# Page architecture and components

## Narrative sequence (observed)

1. **Archive masthead** — small thumbnail/evidence matrix, then an oversized
   `Matcha Cartel` wordmark-like title.
2. **Hero evidence board** — a lime-green modular collage mixing labels,
   image crop, graphic illustration, and small explanatory text.
3. **Chapter marker** — `Matcha Production Chain.` is treated as a large
   editorial heading, followed by a restrained data/annotation passage.
4. **Impact chapter** — bright-green `Effects of Matcha.` panel with multiple
   columns of small explanatory text.
5. **Thesis interruption** — black full-width field with a lime-green
   `Hyperfixation.` statement.
6. **Catalogue/protocol chapter** — black field, blue-grey product layout,
   then a small close-out module.
7. **Archive card / appendix** — lime panel with a grid, body copy, portraits,
   and metadata-like columns.

## Component inventory

| Component | Purpose | Build notes |
| --- | --- | --- |
| `ArchiveMasthead` | Establishes topic and index-like character. | Thumbnail grid + oversized display heading; no conventional nav needed. |
| `EvidenceTile` | Makes imagery feel collected and classified. | Fixed/aspect-ratio crop, hairline border, concise mono caption. |
| `ChapterBanner` | Resets attention and introduces a subject. | Full-bleed background; high contrast; display headline. |
| `EditorialGrid` | Carries report-like text and imagery. | CSS grid with explicit named areas; collapse deliberately on mobile. |
| `ThesisPanel` | A high-contrast rhetorical pause. | Black field, acid headline, short supporting metadata only. |
| `ProductProtocol` | Recasts products as technical objects. | Cool background, product cut-outs, spec-like labels and rules. |
| `ArchiveAppendix` | Gives the ending a research-document feeling. | Multi-column grid; portraits/images subordinate to text system. |

## Composition heuristics

- Make each chapter a different *layout event*. Do not repeat a hero/card/CTA
  template down the page.
- Pair one large visual claim with tiny factual text; the scale contrast is a
  core part of the system.
- Let image crops touch or cross grid boundaries only when the chapter needs
  tension; elsewhere maintain strict rules.
- Use the empty sections as pacing, not as unfinished space.

## Avoid

- Generic SaaS navigation, rounded-card grids, gradients, and stock lifestyle
  photography.
- Acid green buttons everywhere; the colour loses narrative force.
- Making every section equally dense. The silence between chapters is part of
  the composition.
