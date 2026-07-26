# Components

## Narrative components (editorial chapters)

These come directly from the validated mockup and mirror matcha-cartel's
chapter vocabulary, renamed to fit the cafe:

| Component | Purpose | Build notes |
|---|---|---|
| `LedgerMasthead` | Opens the site; carries the real, existing "live spend" strip | Keep the actual copy ("PRIVATE WORKSPACE · LIVE SPEND IN DASHBOARD") and the budget bar literally — only the skin changes |
| `CounterTile` | One of the four counters, in the hero board | Fixed aspect, hairline border, icon + name + code + hover/focus-revealed caption. Never hover-only — must reveal on `:focus-within` too |
| `ChapterBanner` | Resets attention, introduces a counter or the thesis | Full-bleed background in the counter's accent (or ink for the thesis), display headline |
| `MenuTable` | The Matcha Bar's product list (and any counter's menu) | CSS Grid, one row per product: code / product name / function / spec / lane tag |
| `ThesisPanel` | The one rhetorical pause | Ink background, accent-colored headline (large only — see contrast guardrail), short mono support line |
| `LedgerAppendix` | Full job history / spend view | Table, mono, tabular-nums, status via bracket+strike not color |

## Signature functional components (reskinned from the old system)

These carry real product meaning (CLAUDE.md hard constraints) and must not
lose that meaning in translation — only the visual language changes.

### Pour Slip *(was: Locality Badge)*
Says where the work actually happened, before the click.

| State | Reads as |
|---|---|
| Local | `HOUSE POUR` — solid ink-on-paper tag, hairline border |
| Cloud | `SENT OUT · <provider>` — e.g. `SENT OUT · NANO BANANA`, provider name in mono directly beneath |

Fixed position: top-right of a menu row / order ticket, same placement
discipline as the old Locality Badge ("never tucked into a tooltip").

### The Tab *(was: Cost Tag)*
Mono, tabular-nums.

| State | Format |
|---|---|
| Estimate | `~3¢` |
| Settled | `3.4¢` with a hairline underline (underline = settled) |
| Free / local | `HOUSE` in plain ink text — no celebration styling, it's the default state |
| Over budget | `--crema` fill behind the number, ink text, hairline border (crema reused here as an "attention" surface, distinct from its ticket-paper role — acceptable because it's the only dual-use in the system and both uses are warm/attention-adjacent) |

### Counter Lane *(was: Lane Badge)*
Three lanes, cafe-named:

| Old lane | New name | Meaning |
|---|---|---|
| Local engine | **House Blend** | Runs on this machine (Stirling, FFmpeg) |
| Managed API | **Guest Roaster** | An outside vendor, pay-per-use (Nano Banana, gpt-image, Whisper, fal.ai) |
| Cloud-GPU (rented) | **Private Reserve** | A rented back-room still (RunPod/ComfyUI), used when the Guest Roaster refuses or "use unrestricted" is toggled |

Rendered as small mono tags, hairline border, ink text — never filled with a
bright accent (that's reserved for module identity, not lane identity).

### The Route Slip *(was: Provider Chain Indicator)*
The ordered fallback chain, as a receipt:

```
STIRLING (HOUSE) ──▶ NANO BANANA ──▶ RUNPOD (RESERVE)
   [POURED]              ·                  ·
```

- Succeeded station: ink fill, paper text
- Failed station: paper fill, ink text, hairline strike through the name
- Not reached: `--ink-muted` text, no fill
- Connector: 1px hairline rule with a small triangular mark — no curves, no
  animation

### Consent Slip *(was: Consent Gate)*
The single heaviest surface in the system — gates entry to the Mask Counter.

- Full-screen `--ink` overlay, no transparency
- Panel: `--paper`, hairline border, generous padding, no radius
- States plainly what will be generated, where it goes, that output is
  watermarked — plain body copy, no euphemism
- Two required initials (checkboxes), unchecked by default
- Primary action (`Seal`) disabled until both are checked
- Cancel sits to the **left** — the escape route is the closer target
- Never dismissible by backdrop click or Esc
- Watermark notice rendered in `--plum-deep` text, hairline border — the one
  place plum is used as text, because this is the Mask Counter's own gate

### The Ledger *(was: Spend Ledger)*
Unchanged in concept from the current live app — compact strip in the
masthead, full table on `/dashboard`. Columns: date, counter, operation,
product, provider, cost, status. All figures mono, tabular-nums,
right-aligned where numeric.

### The Counter *(was: Drop Zone)*
Dashed hairline border (the one dashed border in the system — matches the
old rule that a drop target is the sole legitimate use of a dashed edge).
Drag-over: border goes solid, `--paper-dim` fill. Rejected file: border
switches to the relevant `-deep` accent, plain-language error beneath.

### Order Button *(was: primary CTA)*
Same visual spec everywhere (ink fill, accent text matching the counter,
hairline border, uppercase mono-adjacent label) — only the verb changes per
counter, because the verb *is* the counter's personality:

| Counter | Verb |
|---|---|
| Matcha Bar | **Brew** |
| Steam Press | **Press** |
| Darkroom | **Develop** |
| Mask Counter | **Seal** (stays disabled until the Consent Slip is signed) |

## Composition heuristics

- Each chapter is a different layout event — don't repeat one hero/card/CTA
  template down the page (matcha-cartel's own rule, unchanged).
- The Matcha Bar menu is the densest, most catalogued chapter in the app —
  it's allowed to feel like a real spec sheet. The other three counters stay
  lighter (teaser cards, not full menus) until they're rebuilt in earnest.
- Never fill more than one chapter in a row with the same background token.

## Avoid

- Generic SaaS card grids, drop shadows, gradients, rounded corners.
- Using a module accent for anything other than that module's identity —
  it must never double as a status color.
- Softening the Consent Slip. It should read as the most serious screen in
  the app, every time.
