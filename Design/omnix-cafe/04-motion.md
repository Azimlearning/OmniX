# Motion and interaction

## Posture

Editorial and measured, same posture as matcha-cartel — motion supports
moving through a menu/archive, it never performs for its own sake. This is
also consistent with the old brutalist system's "motion is minimal and
functional" rule; only the *texture* of the motion changes (soft easing
instead of instant hard-cuts), not the restraint.

## Verified in the mockup

The published mockup (`Design/OmniX Cartel — Redesign Mockup` artifact)
implements and validates all of the below directly — treat these as proven,
not speculative:

| Moment | Motion | Constraint |
|---|---|---|
| Scroll progress | A 3px hairline rail at the very top, filled in `--acid-deep`, tracks scroll position | Always on, no easing needed — it's a direct value, not an animation |
| Chapter arrival | Fade + translate-up (~18px), one-shot, via `IntersectionObserver` | 0.5s ease, fires once per chapter, never replays on scroll-up |
| Counter tile hover/focus | Icon scales ~1.06, caption reveals via max-height/opacity | No bounce/elastic easing; must also fire on `:focus-within` for keyboard users |
| Order ticket interaction | Segmented "grade" control (real toggle state), drag-over border swap, click-to-fill file mock, `Order Button` → progress-fill → status text | Progress bar is a linear width transition timed to a plausible duration, never an indeterminate/looping animation |

## Additional rules for the real build

| Moment | Motion | Constraint |
|---|---|---|
| Consent Slip open | Instant appearance, no scale/fade | This is a safety surface — treat it like the old system's modal rule ("appears instantly"), not like an editorial reveal |
| Route Slip station resolving | Station snaps from "not reached" to "poured"/"failed" the instant the real network response lands | No optimistic/fake progress — the Route Slip reports truth, never a guess |
| Editor workbench (Darkroom/Steam Press) | Background/border color transition only, 120ms linear, when the canvas inverts to ink | No fade, no scale — matches the old system's panel-open timing |
| Full-bleed chapter background | Optional parallax at ~0.05× scroll delta, only where it clarifies depth | Never move body copy out of reading position |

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

- Hover exposes a caption or a second layer of detail — never information
  required to make a safe/costed decision. Cost, locality, and consent must
  always be visible without hovering (carried over from the old system's
  "never in a tooltip" rule).
- Every hover-only detail must also be reachable by keyboard focus and by
  touch (tap-to-reveal, or always-visible on touch viewports).
- Keep navigation quiet. The scroll narrative is the primary way through the
  marketing/landing surfaces; inside a counter's actual tool page, normal
  direct interaction (click, drag, type) takes over — the editorial motion
  system applies to the *shell*, not to the working canvas.
