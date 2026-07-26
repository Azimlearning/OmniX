# Identity and concept

## Core idea

OmniX is not a SaaS dashboard; it's a small four-counter cafe run by one
operator. You don't "select a module" — you walk up to a counter. You don't
"invoke a function" — you order a product. The PDF counter is the flagship,
because in this concept **PDF is the matcha**: one raw material (a document)
taken through different grades and preparations. The other three counters
extend the same material logic without pretending they're also matcha —
Video is pressed, Image is developed, Face is masked. Four different crafts,
one operator, one house.

The voice is **operational and matter-of-fact, not playful-quirky**. A menu
item's description is a spec, not a joke. The metaphor does the charm; the
copy stays plain — this is the same discipline matcha-cartel uses (operational
nouns, compact labels, no marketing claims) applied to a cafe instead of a
commodity archive.

## Why this metaphor, specifically

OmniX's real hard constraints (CLAUDE.md) map onto cafe operations almost
without forcing it:

| Real constraint | Cafe device |
|---|---|
| Local-first PDF (Stirling, no network call) | A **house pour** — made behind this counter, never leaves it |
| Pay-per-use cloud AI, cheapest-first | **The Tab** — every order shows its price before you commit |
| Three generation lanes (managed / cloud-GPU / local) | Three **counter lanes**: House Blend, Guest Roaster, Private Reserve |
| Ordered provider fallback chain | **The Route Slip** — which station actually poured your order |
| Consent + watermark on face-swap | The **Mask Counter** is a back room — you sign a slip before anyone goes in |
| Spend ledger (`api_calls` table) | **The Ledger** — every batch, logged, whether it cost anything or not |

Because the metaphor is load-bearing rather than cosmetic, it can survive
contact with real UI states (a failed job, a queued job, an over-budget
warning) without breaking character.

## The four counters

### 01 — The Matcha Bar (PDF)
**Accent: acid.** The flagship. PDF operations are matcha products — see
`03-components.md` for the full menu. Everything on this counter runs local
(Stirling PDF, in a container, on this machine), so every product on the
menu is tagged `HOUSE POUR` and costs nothing. This counter proves the
concept, and should be the first one rebuilt (see `05-implementation.md`).

### 02 — The Steam Press (Video)
**Accent: ember.** Motion work: trim, transcode, overlay, subtitle-burn.
Framed as pressing/steaming a batch to order. Mostly `GUEST ROASTER`
(metered cloud APIs — fal.ai, Whisper) with local FFmpeg ops tagged
`HOUSE POUR` where they apply.

### 03 — The Darkroom (Image)
**Accent: steel.** Image edits: retouch, background lift, upscale, canvas
edit. Framed as developing a print. The manual canvas editor **inverts to
ink** (dark workbench) — this is a direct, deliberate carry-over from the old
brutalist system's "editors invert to black" rule, and it happens to fit the
metaphor even better here: a darkroom is supposed to be dark.

### 04 — The Mask Counter (Face)
**Accent: plum.** Face-swap and identity work. This is the heaviest safety
surface in the whole system — entering it always requires signing a
**Consent Slip** first (see `03-components.md`), and every output carries a
watermark. The plum accent is deliberately the coolest, quietest of the four
— this counter should never look celebratory or fun. `METERED · CONSENT
REQUIRED` on everything.

## Tone of voice

- Short, declarative fragments. "Same leaf, less volume." not "Compress your
  file while keeping quality high!"
- Name the mechanism, not the marketing outcome: *grade, batch, pour, lane,
  ticket, route* — not *powerful, seamless, effortless*.
- Prices and states are always literal: `$0.00`, `~3¢`, `[QUEUED]` — never
  "Free!" or a spinner with no number.
- The Mask Counter's copy is the plainest of the four on purpose — this is
  the one place where charm would read as minimizing consent.

## What makes it recognisable

1. A menu-and-ticket vocabulary instead of a dashboard-and-card vocabulary —
   "order," "tab," "counter," "house pour" replace "run," "cost," "module,"
   "local."
2. One counter (Matcha Bar) is visually the loudest — full acid fields — the
   other three are deliberately quieter (steel, ember, plum are all more
   muted than acid), so the flagship reads as the flagship.
3. Hard edges, hairline rules, no shadows or rounded cards — inherited from
   the matcha-cartel study, and consistent with the old system's "no
   softness" rule, so the *texture* of OmniX doesn't change even though the
   *vocabulary* does.
4. The safety surface (Consent Slip) is the single most serious-looking
   screen in the app — quieter, colder, and impossible to miss.
