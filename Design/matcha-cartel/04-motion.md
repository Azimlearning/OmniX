# Motion and interaction

## Verified technical evidence

- The captured page loads Framer and the Lenis smooth-scroll stylesheet
  (`lenis@1.3.17-framer`).
- The capture includes no page-specific CSS keyframes beyond Framer's loading
  spinner. Therefore individual reveal, hover, and scroll-animation timings
  cannot be stated as verified facts from this capture.

## Observed motion posture

The visual system is editorial rather than playful. Even where motion exists,
it should support the feeling of moving through an archive: measured,
directional, and subordinate to content.

## Recommended original implementation (inferred)

| Moment | Motion | Constraint |
| --- | --- | --- |
| Page entry | Fade/translate the masthead by 12–20 px. | 250–450 ms; one sequence only. |
| Chapter arrival | Reveal rule, title, then body with a short stagger. | Do not animate every individual paragraph. |
| Evidence tile hover | 1–2% image scale or a caption/rule emphasis. | No bounce, no elastic easing. |
| Full-bleed chapter | Slight parallax only if it clarifies layer depth. | Keep it subtle; never move body copy out of reading position. |
| Smooth scroll | Lenis or native scrolling. | Respect `prefers-reduced-motion`; avoid scroll-jacking. |

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    scroll-behavior: auto !important;
    transition-duration: 0.01ms !important;
  }
}
```

## Interaction principles

- Use hover to expose provenance, a caption, or a second layer of information.
- Ensure every hover-only detail is available by keyboard/focus and on touch.
- Keep navigation quiet; the scroll narrative, not a menu, is the primary
  interaction model.
