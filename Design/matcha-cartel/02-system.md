# System and tokens

## Observed layout rules

| Rule | Reading |
| --- | --- |
| Canvas | Full-bleed, long vertical editorial document; 16,400 px captured desktop height. |
| Grid | Multi-column editorial grid with thin dividers; sections switch between dense modules and near-empty canvas. |
| Responsive bands | Framer breakpoints: desktop `≥1280px`, tablet `810–1279.98px`, mobile `<810px`. |
| Edges | Square / almost-square; use rules and cropping, not pills or elevated cards. |
| Rhythm | Alternation between high-density collage blocks and large pauses. |

## Reusable token proposal

These are *implementation tokens inspired by the observed system*, not values
extracted from source styles.

```css
:root {
  --mc-paper: #f5f7f7;
  --mc-ink: #050505;
  --mc-acid: #a7e900;       /* choose a distinct brand-specific variant */
  --mc-steel: #aebdc4;
  --mc-rule: color-mix(in srgb, var(--mc-ink) 28%, transparent);

  --font-display: "Hubot Sans Condensed Bold", "Arial Narrow", sans-serif;
  --font-meta: "Fragment Mono", ui-monospace, monospace;
  --font-body: Inter, Arial, sans-serif;

  --space-1: 0.25rem;
  --space-2: 0.5rem;
  --space-3: 0.75rem;
  --space-4: 1rem;
  --space-6: 1.5rem;
  --space-8: 2rem;
  --space-12: 3rem;
  --space-16: 4rem;
}
```

## Type roles

| Role | Family | Treatment |
| --- | --- | --- |
| Manifesto / section title | Condensed display | Heavy, tight tracking, sometimes large enough to behave as a graphic object. |
| Module title | Condensed display | Uppercase or title case, compact line height. |
| Metadata / folio | Fragment Mono | Tiny, uppercase/technical, generous whitespace around it. |
| Reading copy | Inter | Small but legible, restrained line length. |

## Colour allocation

- Use paper as the default reading ground.
- Reserve acid green for a chapter, proposition, or action—not every component.
- Use black as a full visual reset after bright or white passages.
- Use blue-grey for product/protocol/catalogue material where a cooler, factual
  tone is useful.

## Accessibility guardrails

- Test acid green + white and acid green + black independently; do not assume
  neon colour has adequate contrast.
- Do not use condensed display type for paragraph copy.
- Preserve text alternatives for imagery that carries documentary meaning.
- Keep divider-only grouping supplemented with headings/landmarks for screen
  readers.
