# OmniX Design System

## Overview

OmniX is a local-first AI creative super-tool: four heavy modules (PDF, Video, Image, Face/AR) behind one shell, running on your own machine, billing you cents instead of subscriptions. The design system has to carry three things that normal tool-grid apps do not:

1. **Where does this file go?** Every action is either fully local or leaves the machine for a cloud API. The interface must say which, before the click, without being asked.
2. **What does this cost?** Every AI action has a price in cents. Price is not buried in a settings page; it sits on the button.
3. **Which lane ran it?** Managed API, rented cloud GPU, or local engine. The provider chain has fallbacks, so the result needs a receipt.

Visually the system is a hybrid: **iLovePDF's layout logic** — a flat grid of labelled tool cards, each color-coded, launched from a single home screen — wearing **RawBlock's brutalist skin**: 0px radius, thick black borders, no shadows, Archivo Black at display sizes, full-inversion hover states. Structure is friendly and scannable. Surface is raw and loud.

Light mode only, with one deliberate exception: editor canvases invert to black.

---

## Design Principles

**1. Disclosure over trust.** The user runs this locally because they don't want to hand files to a vendor. Every surface that touches the network says so, in advance, in a fixed position. Never make someone hunt for whether an upload happened.

**2. Price is a label, not a surprise.** Cost appears next to the action that incurs it, at the moment of decision. A running spend total is always visible in the shell.

**3. Borders carry hierarchy.** No shadows, no elevation, no blur. Importance is expressed by border weight (1px → 3px → 5px) and scale contrast only.

**4. Color means one thing at a time.** Module colors are fills. Semantic colors are outlines. They never occupy the same role in the same component.

**5. The workbench is dark; the chrome is light.** Editors invert because color judgement and timeline legibility demand it. Everything wrapping them stays white.

**6. Nothing is decorative.** No illustrations, no gradients, no icon flourishes. If an element isn't a label, a control, a boundary, or content, delete it.

---

## Colors

### Core

| Token | Hex | Use |
|---|---|---|
| `black` | `#000000` | Text, borders, fills, inverted surfaces |
| `white` | `#FFFFFF` | Background, inverse text |
| `link` | `#0000FF` | Hyperlinks only — reserved, never repurposed |
| `surface-base` | `#FFFFFF` | App background |
| `surface-sunken` | `#F0F0F0` | Input fills, table zebra, disabled fills |
| `surface-inverted` | `#000000` | Editor canvas, tooltips, active list rows |
| `surface-workbench` | `#1A1A1A` | Video timeline gutter, panel backing inside editors |
| `border-muted` | `#CCCCCC` | Disabled borders only |

### Module Colors

Each module owns one signature hue. Used as solid fills on icon tiles, sidebar rails, and module header bands. **Never used as text color on white.**

| Module | Token | Hex | Text on fill |
|---|---|---|---|
| 📄 PDF Manager | `module-pdf` | `#FF0000` | Black |
| 🎬 Video Editor | `module-video` | `#8000FF` | White |
| 🖼️ Image Editor | `module-image` | `#00C853` | Black |
| 🙂 Face / AR | `module-face` | `#FF00FF` | Black |

Contrast check (WCAG AA, normal text): PDF/black 5.25:1 ✓ · Video/white 6.26:1 ✓ · Image/black 9.4:1 ✓ · Face/black 6.7:1 ✓.

### Semantic Colors

Semantic color appears **only as a 2px outline with black or dark text on white**, never as a large fill. This is what keeps `module-pdf` red readable as "PDF" rather than "error."

| Token | Hex | Use |
|---|---|---|
| `success` | `#008000` | Job complete, provider healthy. Safe as text on white (5.17:1). |
| `warning` | `#FFA500` | Budget threshold, provider degraded. **Border/fill only — fails contrast as text.** Pair with black text. |
| `error` | `#FF0000` | Job failed, consent blocked. Border only. |
| `error-text` | `#CC0000` | Error copy on white (5.9:1). Use this, not `#FF0000`, for any error sentence. |

### Lane Colors

The three generation lanes are monochrome and distinguished by fill pattern, not hue — they must not compete with module color.

| Lane | Treatment |
|---|---|
| `LOCAL` | White fill, 3px black border, black text |
| `MANAGED` | Black fill, white text |
| `CLOUD-GPU` | Black fill, white text, 3px black border + 4px white inner offset (double-stroke) |

---

## Typography

| Role | Family | Purpose |
|---|---|---|
| Display | **Archivo Black** | Headings, module names, buttons, labels |
| Body | **Work Sans** | Paragraphs, descriptions, helper text |
| Data | **Space Mono** | Prices, file sizes, durations, job IDs, paths, logs, inputs |

Anything that is a **number the user might verify** — cost, byte size, timecode, resolution, job ID — is Space Mono. This is non-negotiable and is the main reason the mono face exists in the system.

### Scale

| Token | Spec |
|---|---|
| `h1` | Archivo Black 64px / 1.0 / -1px tracking |
| `h2` | Archivo Black 48px / 1.05 |
| `h3` | Archivo Black 32px / 1.1 |
| `h4` | Archivo Black 20px / 1.2 / uppercase / 1px tracking |
| `body` | Work Sans 16px / 1.6 |
| `small` | Work Sans 14px / 1.5 |
| `tiny` | Work Sans 12px / 1.4 |
| `mono` | Space Mono 15px / 1.5 |
| `mono-sm` | Space Mono 13px / 1.4 |
| `label` | Archivo Black 12px / uppercase / 2px tracking |

`h1` is reserved for the home screen greeting and module landing headers. Do not use it inside editors.

---

## Spacing

Base unit 8px. Irregularity is permitted at section level, but **grid gutters and component internals stay on the scale** — the tool grid must line up or it reads as broken rather than raw.

| Token | Value |
|---|---|
| `sp-1` | 4px |
| `sp-2` | 8px |
| `sp-3` | 16px |
| `sp-4` | 24px |
| `sp-5` | 40px |
| `sp-6` | 64px |
| `sp-7` | 80px |
| `sp-8` | 120px |

---

## Borders & Radius

| Token | Value | Use |
|---|---|---|
| `border-thin` | 1px | Table rows, dividers inside dense panels |
| `border-thick` | 3px | Default for all cards, buttons, inputs, chips |
| `border-heavy` | 5px | Focus state, active state, elevated cards, primary CTAs |
| `radius-none` | 0px | Everything |

**Radius is 0px on every element.** The single exception is the radio button, which is a circle.

**No shadows anywhere.** `box-shadow: none` is a system-level rule. Depth is border weight.

---

## Layout & Grid

**Container:** max 1440px, 40px side gutters desktop, 16px mobile.

**Home tool grid:** 6 columns ≥1280px · 4 columns 1024–1279px · 3 columns 768–1023px · 2 columns 480–767px · 1 column <480px. Gutter `sp-3` (16px). Cards are equal-height; description text truncates at 3 lines.

**Module shell:** fixed 240px left sidebar + fluid content. Sidebar collapses to a 64px icon rail below 1024px, and to a bottom bar below 768px.

**Editor shell:** 240px sidebar · fluid canvas · 320px right inspector panel. Below 1280px the inspector becomes an overlay drawer.

---

## App Shell

### Home (tool grid)

```
┌──────────────────────────────────────────────────────────────┐
│ OMNIX          [ ALL ][ PDF ][ VIDEO ][ IMAGE ][ FACE ]   ▓  │ ← 3px bottom border
├──────────────────────────────────────────────────────────────┤
│                                                              │
│   Hi Azim, what are we making?              ← h1 64px        │
│   RM 4.82 SPENT THIS MONTH · 31 JOBS        ← mono-sm        │
│                                                              │
│  ┌────────┐┌────────┐┌────────┐┌────────┐┌────────┐┌───────┐ │
│  │ ▉ MERGE││ ▉ SPLIT││ ▉ OCR  ││ ▉ CUT  ││ ▉ MASK ││ ▉ SWAP│ │
│  │ LOCAL  ││ LOCAL  ││ LOCAL  ││ LOCAL  ││ ~2¢    ││ ~11¢  │ │
│  └────────┘└────────┘└────────┘└────────┘└────────┘└───────┘ │
└──────────────────────────────────────────────────────────────┘
```

The filter row mirrors iLovePDF's category pills, but as brutalist filter chips. The spend line under the greeting is always present — it is the app's ambient cost conscience.

### Module view

Left sidebar carries a **6px full-height module color rail** on its outer edge. This is the only persistent use of module color once you're inside — it tells you where you are peripherally.

### Editor workbench

```
┌──────┬────────────────────────────────────┬──────────────┐
│ ▐    │                                    │ INSPECTOR    │
│ ▐ ▉  │      ██████ CANVAS ██████          │ ──────────── │
│ ▐ ▉  │      ██  (#000000)  ██             │ [controls]   │
│ ▐ ▉  │      ██████████████████            │              │
│ ▐    ├────────────────────────────────────┤              │
│ ▐    │ TIMELINE (#1A1A1A)                 │ [ RUN ~4¢ ]  │
└──────┴────────────────────────────────────┴──────────────┘
   ↑ module rail        ↑ inverted region      ↑ light chrome
```

Canvas and timeline invert to black. Sidebar, inspector, and top bar stay white with 3px black borders. The boundary between light chrome and dark canvas is a 5px black border — the heaviest weight in the system, because it's the most important edge in the app.

Inside inverted regions, borders flip to white at the same weights.

---

## Components

### Buttons

**Primary** — Black fill, white text, 3px black border. Uppercase, 2px tracking, Archivo Black. Hover: full inversion (white fill, black text). Active: black fill, white text, border 5px.

**Secondary** — White fill, black text, 3px black border. Hover: full inversion.

**Ghost** — Transparent, black text, underlined, no border. Hover: text `#0000FF`.

**Destructive** — `#FF0000` fill, black text (not white — contrast), 3px black border. Hover: black fill, `#FF0000` text.

**Module** — `module-*` fill, module-appropriate text color, 3px black border. Used only for the primary action inside that module.

**Sizes** — Small `6px 16px` / 12px / 32px · Medium `10px 24px` / 14px / 44px · Large `16px 40px` / 18px / 56px.

**Disabled** — `#F0F0F0` fill, `#666666` text, 3px `#CCCCCC` border, `cursor: not-allowed`. Never use opacity.

**Buttons that spend money** carry a cost tag inline: `[ RUN OCR  ~3¢ ]` with the price in Space Mono at 12px, separated by `sp-3`.

---

### Tool Card

The core home-grid unit. iLovePDF's anatomy, RawBlock's skin.

- White fill, 3px black border, 0 radius, `sp-4` (24px) padding
- **Icon tile:** 48×48px solid `module-*` fill, 3px black border, glyph in contrasting text color
- **Title:** Archivo Black 20px uppercase, `sp-3` below icon
- **Description:** Work Sans 14px, max 3 lines, `#333333`
- **Footer row:** lane badge (left) + cost tag (right), `sp-3` above, separated from body by 1px black divider
- **Hover:** full inversion — black fill, white text, icon tile keeps its module color
- **Focus:** 5px black border
- **Elevated variant:** 5px border, used for pinned/recent tools

---

### Locality Badge — *signature element*

The most important component in the system. Every action, card, and job row carries one. Fixed position: top-right of cards, left of the run button in editors.

| State | Appearance |
|---|---|
| `STAYS LOCAL` | White fill, 3px black border, black text, `label` type. Solid left edge marker (6px black bar). |
| `LEAVES MACHINE` | Black fill, white text, `label` type. 6px `#FF0000` left bar. |

10px height bar, `2px 10px` padding, uppercase, 2px tracking. Never abbreviated, never iconified, never tucked into a tooltip. If a user must hover to discover their file is being uploaded, the design has failed.

On `LEAVES MACHINE`, the destination provider is named directly beneath in `mono-sm`: `→ gemini-2.5-flash`.

---

### Cost Tag

Space Mono, 13px. Format: `~3¢` for estimates, `3.4¢` for actuals, `FREE` for local (black text, no decoration — free is the default state, it doesn't need celebrating).

- **Estimate:** black text, tilde prefix mandatory
- **Actual:** black text, 1px black bottom border (underline = settled)
- **Over budget:** black text on `#FFA500` fill, 2px black border

Never render a cost in a color. The number carries the weight.

---

### Lane Badge

Shows which of the three generation lanes executed or will execute. See Lane Colors above for treatment. Height 20px, `2px 10px`, `label` type. Sits adjacent to the locality badge, always to its right, `sp-2` gap.

---

### Provider Chain Indicator

Renders the ordered fallback chain in the dashboard and in job receipts.

```
GEMINI ──▶ OPENAI ──▶ HUGGINGFACE ──▶ RUNPOD
  ✓         ·           ·              ·
```

- Each provider: `label` type, 2px black border, `4px 10px`, white fill
- Attempted-and-succeeded: black fill, white text
- Attempted-and-failed: white fill, 2px `#FF0000` border, black text, 3px black strikethrough
- Not reached: `#CCCCCC` border, `#666666` text
- Connector: 3px black horizontal rule with solid triangular arrowhead. No curves.

---

### Job Row

Dense list unit for the job queue and `/dashboard` history.

- 3px black bottom divider, `12px 0` padding, transparent fill
- Left: status square (16×16, 2px border) — `success` complete · `warning` running · `error` failed · black outline queued
- Then: job name (Work Sans 16px), locality badge, lane badge
- Right-aligned: duration (`mono-sm`), cost tag
- Hover: text underline
- Expanded: black fill, white text, full-width, reveals provider chain + output path in `mono-sm`

Running jobs show a progress bar: 8px height, black fill on `#F0F0F0` track, 3px black border, **no animation, no rounding, no stripes.** It's a rectangle that gets longer.

---

### Spend Ledger

Persistent in the top bar; full view on `/dashboard`.

- **Compact:** `RM 4.82 / RM 20.00` in `mono`, followed by a 120×12px budget bar — black fill on `#F0F0F0`, 3px black border
- At 80% of budget: bar fill switches to `#FFA500`, 3px black border retained
- At 100%: bar fill `#FF0000`, and a persistent banner appears
- **Full view:** table, 1px black row dividers, 3px black outer border, `#F0F0F0` header row, all figures Space Mono, right-aligned

---

### Consent Gate

Blocking modal for face-swap. This is a safety surface and is intentionally the loudest component in the system.

- Full-screen black overlay (no transparency — solid `#000000`)
- Panel: white fill, 5px black border, 640px max width, `sp-6` padding
- Header: Archivo Black 32px uppercase
- Body: Work Sans 16px, plain language, states exactly what will be generated, where it goes, and that output is watermarked
- Two required checkboxes, unchecked by default, never pre-filled
- Primary action disabled until both are checked
- Cancel is a Secondary button, positioned **left** of the confirm — the escape route is the closer target
- Never dismissible by backdrop click or Esc

Watermark notice below the fold: 3px `#FF0000` border, white fill, black text, `sp-3` padding.

---

### Drop Zone

- 5px black **dashed** border (the only dashed border in the system), white fill, min-height 240px
- Center: Archivo Black 20px uppercase instruction + Work Sans 14px accepted formats + `mono-sm` size limit
- Drag-over: black fill, white text, border becomes solid 5px
- Rejected file: 5px `#FF0000` dashed border, `error-text` message below

---

### Inputs

`#F0F0F0` fill, black text, 3px black border, 0 radius, Space Mono 15px, `10px 12px` padding.

| State | Spec |
|---|---|
| Default | 3px black border |
| Hover | 3px black border, fill `#E8E8E8` |
| Focus | 5px black border, `outline: none` |
| Error | 3px `#FF0000` border |
| Disabled | 3px `#CCCCCC` border, fill `#F5F5F5` |

**Label:** Archivo Black 14px uppercase, `sp-1` margin-bottom.
**Helper text:** Work Sans 12px, `#666666`, or `error-text` in error state, `sp-1` margin-top.

---

### Chips

**Filter chip** (home category row) — White fill, black text, 2px black border, `4px 12px`, 10px uppercase, 1px tracking. Active: black fill, white text.

**Status chip** — 2px border in semantic color, white fill, black text, 11px uppercase, 1px tracking, `2px 10px`. The colored border carries the meaning; the text stays black for legibility.

---

### Checkboxes & Radios

**Checkbox** — 20×20px, 3px black border, square. Unchecked white, checked black with a 3px white stroke checkmark. Focus: 5px border. Disabled: `#CCCCCC` border, `#F5F5F5` fill.

**Radio** — 20×20px, 3px black border, **circle** (the system's sole radius exception). Selected: 10px solid black inner dot. Focus: 5px border.

---

### Tooltips

Black fill, white Space Mono 13px, 0 radius, no border, no shadow, no arrow. `8px 12px` padding, 260px max width, positioned directly adjacent to the trigger with `sp-1` offset.

Tooltips explain; they never carry information required to make a safe decision. Locality, cost, and consent never live in a tooltip.

---

## Motion

Motion is minimal and functional. There is no ambient animation, no easing flourish, no fade-in-on-scroll.

| Interaction | Spec |
|---|---|
| Hover inversion | 0ms — instant. Inversion should feel like a hard switch, not a transition. |
| Focus border | 0ms |
| Panel/drawer open | 120ms `linear` translate. No easing curve, no fade. |
| Progress bar | Width transition only, `linear`, matched to actual job progress. Never indeterminate-animated. |
| Modal | Appears instantly. No scale, no fade. |

`prefers-reduced-motion: reduce` disables the 120ms drawer translate. Everything else is already instant.

---

## Accessibility

Brutalism at full send creates specific hazards. These are non-optional:

1. **Module colors are fills only.** Never as text on white — `#00C853` on white is 1.9:1.
2. **`#FFA500` never carries text meaning.** Always paired with a black text label.
3. **Error copy uses `#CC0000`, not `#FF0000`.** Pure red fails AA at 4.0:1.
4. **Focus is a 5px black border, always visible.** `outline: none` is only permitted when a 5px border replaces it in the same rule.
5. **Color is never the sole signal.** Every status chip has a text label; every job status has a shape plus a word.
6. **Uppercase + 2px tracking is capped at 20px type.** Longer strings in all-caps at body size hurt reading speed — use sentence case for anything over five words.
7. **Minimum touch target 44×44px** regardless of visual button size.
8. **`h1` at 64px must reflow** — Archivo Black at that size overflows at 320px viewport width without a clamp.

---

## Do's and Don'ts

1. **Do** use border weight (1 / 3 / 5px) as the only hierarchy device. It replaces shadow entirely.
2. **Don't** round any corner except the radio button. Ever.
3. **Do** show locality and cost before the click, in a fixed position, on every AI action.
4. **Don't** put locality, cost, or consent information in a tooltip or a settings page.
5. **Do** use full color inversion for hover and active states — it's the system's core interaction language.
6. **Don't** use `#0000FF` for anything but hyperlinks. Not for info, not for focus, not for the Image module.
7. **Do** invert to black inside editor canvases and timelines. Everything wrapping them stays white.
8. **Don't** use opacity for disabled states. Use `#CCCCCC` borders and `#F0F0F0` fills.
9. **Do** set every verifiable number in Space Mono — prices, sizes, timecodes, job IDs, paths.
10. **Don't** animate anything decoratively. If motion isn't reporting real progress or moving a real panel, cut it.
11. **Do** let module color live in exactly two places once inside a module: the sidebar rail and the primary action button.
12. **Don't** add icons, illustrations, or gradients. Type and borders do all the work.
13. **Do** keep grid gutters on the 8px scale even where section spacing is deliberately irregular. Broken alignment reads as a bug, not as brutalism.
14. **Don't** soften the consent gate. It should feel heavier than every other surface in the app.
