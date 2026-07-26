# System and tokens

## Palette

| Token | Hex | Role |
|---|---|---|
| `--paper` | `#F3F4EC` | Default reading ground |
| `--paper-dim` | `#E8EADC` | Zebra fill, disabled fill, track backgrounds |
| `--ink` | `#0C0F0A` | Text on paper, default background for chapter resets |
| `--ink-muted` | `#3B4137` | Secondary text on paper (never rely on opacity — see guardrails) |
| `--acid` | `#C3E62E` | **PDF / Matcha Bar** accent + fill. The loudest color in the system — reserve it for that counter and for one rhetorical pause (the thesis panel). |
| `--acid-deep` | `#7E9A17` | Acid as text/border on paper |
| `--ember` | `#C2603A` | **Video / Steam Press** accent + fill |
| `--ember-deep` | `#8A4326` | Ember as text/border on paper |
| `--steel` | `#7E9B8E` | **Image / Darkroom** accent + fill |
| `--steel-deep` | `#4C6259` | Steel as text/border on paper |
| `--plum` | `#9B7392` | **Face / Mask Counter** accent + fill. Deliberately the coolest, quietest accent. |
| `--plum-deep` | `#6B4C66` | Plum as text/border on paper |
| `--crema` | `#E8CB84` | Order-ticket / receipt paper — a cross-module material, not a module accent |
| `--crema-deep` | `#96793A` | Crema as text/border on paper |
| `--rule` | `rgba(12,15,10,0.24)` | Hairline dividers on paper |
| `--rule-dark` | `rgba(243,244,236,0.24)` | Hairline dividers on ink/steel/plum/ember backgrounds |

Seven named hues (plus paper/ink) is more than matcha-cartel's three because
OmniX genuinely has four counters that each need their own identity — resist
adding an eighth. If a fifth module is ever added, that's a real design
conversation, not a token to slot in quietly.

## Fixed background/text pairings

Contrast is enforced by *pairing rule*, not by picking colors ad hoc per
component. These pairings are load-bearing — don't improvise a new one
without checking contrast in a browser first (matcha-cartel's own guardrail:
"do not assume neon/bright color has adequate contrast").

| Background | Always paired with | Never paired with |
|---|---|---|
| `--paper` | `--ink` (body), `--ink-muted` (secondary) | any bright accent as text — acid/ember/steel/plum/crema all fail as small text on paper; use the `-deep` variant instead, and only for labels/borders, not paragraph copy |
| `--ink` | `--paper` (body), the *module's own accent* (large display only) | — |
| `--acid` / `--ember` / `--steel` / `--plum` / `--crema` as a **fill** | `--ink` text, always | `--paper` text — every one of these fills is light enough that white/paper text fails |

## Type roles

| Role | Treatment | Used for |
|---|---|---|
| Display | Heavy weight (900), uppercase, tight tracking, condensed proportions (`font-stretch: condensed` where supported, otherwise tight letter-spacing carries it) | Chapter titles, counter names, the thesis line |
| Meta / mono | `ui-monospace` stack, small, uppercase or literal case, generous surrounding whitespace | Eyebrows, codes (`PDF-01`), tags (`HOUSE POUR`), all prices, all job/ledger data |
| Body | System sans stack, comfortable line-height (1.6–1.7), capped at ~62ch | Menu specs, ticket asides, paragraph copy |

Do not set body copy in the display face — matcha-cartel's own guardrail
against condensed-display paragraph text applies here unchanged.

**Every verifiable number is mono.** Prices, job IDs, timecodes, file sizes,
dates in the ledger — carried over directly from the old brutalist system's
Space Mono rule, because the reasoning (numbers a user might need to verify
deserve a fixed-width, unambiguous face) has nothing to do with which visual
skin is on top of it.

## Spacing

A single rem-based scale, used for gaps (grid/flex `gap`), not margins:

```css
--space-1: 0.25rem;  --space-2: 0.5rem;   --space-3: 0.75rem;
--space-4: 1rem;     --space-6: 1.5rem;   --space-8: 2rem;
--space-12: 3rem;    --space-16: 4rem;
```

## Status is structural, not colored

Job/order status (`done`, `queued`, `failed`) is shown as bracketed mono
text (`[DONE]`, `[QUEUED]`, `[FAILED]`) plus a hairline strike-through for
failed rows — never a dedicated status hue. This is a deliberate carry-over
of the old system's "color means one thing at a time": module accents
already mean "which counter," so status can't also borrow a hue without
colliding (e.g. ember reads as "Steam Press," not "needs attention"). A
failed Steam Press job is still ember-tagged as *Video*; its *failure* is
carried entirely by `[FAILED]` + strike, not by a second color.

## Layout rules

| Rule | Reading |
|---|---|
| Canvas | Full-bleed, long vertical editorial document, same as matcha-cartel — chapters, not a fixed-height dashboard |
| Grid | CSS Grid for editorial regions (chapters, menus, ledger); flexbox only for local alignment inside a component |
| Edges | Square. No `border-radius` anywhere except a radio input's circle (carried over from the old system's one radius exception) |
| Rhythm | Dense chapters (menu, ledger) alternate with quiet ones (thesis, chapter transitions) — silence is pacing, not unfinished space |
| Breakpoints | Desktop ≥1280px · tablet 810–1279px · mobile <810px, matching the matcha-cartel capture's own bands |

## Accessibility guardrails

1. Verify every bright-accent-as-fill / ink-text pairing directly in a
   browser before shipping — don't trust the hex math alone.
2. Never put a bright accent (acid/ember/steel/plum/crema) as text color on
   `--paper` — use the `-deep` variant, and only at label/border scale.
3. Display type never carries paragraph copy.
4. Status is conveyed by text + structure (bracket, strike), never by color
   alone — carried over from the old system's rule #5 ("color is never the
   sole signal").
5. Minimum touch target 44×44px regardless of visual button size — carried
   over unchanged.
6. `prefers-reduced-motion: reduce` disables all reveal/parallax/transition
   timing (see `04-motion.md`).
