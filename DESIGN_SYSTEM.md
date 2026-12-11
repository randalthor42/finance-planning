# Runway Design System

The reference for every visual building block of Runway: tokens, layout primitives, components, patterns, and how
to use and extend them. Built for **desktop and phone** from the same code, in **light and dark**.

| Document | Answers |
|---|---|
| `DESIGN.md` | What Runway should look and feel like, and why (brand, mood, named rules). |
| **`DESIGN_SYSTEM.md`** (this file) | What the building blocks are, their exact values and APIs, and how to use them. |
| `docs/design-system-plan.md` | How the current code moves onto this system, phase by phase. |
| `AGENTS.md` | Project rules that this system obeys (offline, no runtime dependency, `$t()`, `textContent`). |

> **Status.** This is the specification of the system (v1). Where the code still uses older names, the
> [mapping table](#15-old-names--new-names) gives both. Each component lists **Today** (what implements it now) so
> the document is usable during the migration.

---

## Contents

1. [Principles](#1-principles)
2. [Architecture](#2-architecture)
3. [Naming](#3-naming)
4. [Tokens](#4-tokens)
5. [Themes and density](#5-themes-and-density)
6. [Desktop and phone](#6-desktop-and-phone)
7. [Page and layout](#7-page-and-layout)
8. [Components](#8-components)
9. [Domain components](#9-domain-components)
10. [Patterns](#10-patterns)
11. [Accessibility](#11-accessibility)
12. [Using the system](#12-using-the-system)
13. [Extending the system](#13-extending-the-system)
14. [Guard rails and tests](#14-guard-rails-and-tests)
15. [Old names → new names](#15-old-names--new-names)

---

## 1. Principles

1. **Everything is a token.** Colour, space, size, radius, type, border, shadow, layer, motion. No literal values
   outside `src/styles/tokens/`.
2. **Everything on screen is one of our components.** Views compose components; they never write class strings or
   inline styles.
3. **Change once, applied everywhere.** A semantic token restyles the app; a component token restyles one component
   everywhere; a component file changes its behaviour everywhere.
4. **Same component on desktop and phone.** Differences come from density tokens and container queries, never from
   the page.
5. **Logic stays out.** Components take values and callbacks. They never import `Store`, `Actions`, `logic/` or
   `models/`.
6. **Zero runtime cost, zero dependencies.** Plain CSS custom properties and plain JS functions. Works offline from one
   file under the CSP.
7. **Accessible by construction.** WCAG 2.2 AA in both themes, 44 px touch targets, full keyboard paths, reduced
   motion.

---

## 2. Architecture

### 2.1 Layers

```
 tokens ──► base ──► components ──► patterns ──► domain ──► shell ──► pages
 (values)  (reset,   (Button, Card,  (Form, List,  (Month      (Sidebar,  (views/,
           type,     Dialog …)       Toolbar …)    equation,   TopBar,    modals/)
           utilities)                              Calendar,   Drawer)
                                                   Charts)
```

Each level uses only the levels to its left. A page never reaches past a component to a token value; a component
never reads a palette step, only a semantic or component token (domain components may use palette steps, section 9).

### 2.2 Files

```
src/styles/
  main.css                 @layer order and imports (the only entry)
  tokens/
    palette.css            GENERATED from design/palette.json: 12 steps per role, light and dark
    scale.css              space, size, radius, type, shadow, z, motion (rem; px only for hairlines)
    semantic.css           the 19 interface colours and layout spacing, as steps of the palette
    density.css            phone, touch and reduced-motion overrides
  base/
    reset.css              box sizing, margins, form controls inherit font
    type.css               body text, headings, .rw-t-* roles, tabular figures
    focus.css              the focus ring
    utilities.css          .rw-visually-hidden, .rw-truncate, .rw-num
  ds/                      one file per component: button.css, card.css, chip.css, dialog.css …
  domain/                  equation.css, calendar.css, charts.css, months.css, sim.css, agenda.css, lock.css …
  shell/                   app.css, sidebar.css, topbar.css, drawer.css, page-head.css
  pages/                   rules that belong to exactly one page (overview.css, audit.css …), kept small

design/
  palette.json             which colour scale plays which role (the one file to edit for colours)
build/
  radixColors.js           Radix Colors 3.0.0 values (MIT), used only by `npm run palette`
  palette.js               writes src/styles/tokens/palette.css from design/palette.json

src/ui/
  ds/                      one factory per component: Page.js, Button.js, Card.js … and index.js
  components/              domain components (monthEquation, calendar, charts, designGrid …)
  views/, modals/          pages and editing windows: compose ds/ and components/
```

### 2.3 Cascade layers

```css
/* src/styles/main.css */
@layer tokens, base, ds, domain, shell, pages, a11y;
```

- Order is explicit, not by import position. A page rule can't beat a component by accident.
- `a11y` is last: forced colours, reduced motion and touch targets always win.
- Inside a layer, keep specificity flat: one class plus attribute selectors. No `!important` (except in `a11y`).

### 2.4 A component is a pair

| Part | Where | Contains |
|---|---|---|
| Factory | `src/ui/ds/Button.js` | Builds the element with `h()`, sets ARIA, wires events, validates variants. |
| Styles | `src/styles/ds/button.css` | Reads component tokens, defines variants through `[data-*]` selectors, states. |

The factory decides **structure and behaviour**; the CSS decides **look**. Neither knows about money.

### 2.5 How a value flows

```
palette.json "accent": "indigo" ─► --accent-9 (palette) ─► --color-accent (semantic) ─► --btn-primary-bg (component) ─► .rw-btn[data-variant=primary]
```

Change `"accent"` in `palette.json` → every accent shade changes, light and dark. Change `--color-accent` → everything
that means "action / you are here" uses another step. Change `--btn-primary-bg` → only primary buttons change.

---

## 3. Naming

| Thing | Pattern | Examples |
|---|---|---|
| Palette step | `--{role}-{1…12}` | `--gray-3`, `--accent-9`, `--bad-11` |
| Scale token | `--{scale}-{step}` | `--space-4`, `--radius-lg`, `--fs-body` |
| Semantic token | `--{category}-{role}[-{variant}]` | `--color-text-muted`, `--color-recessed`, `--space-card` |
| Component token | `--{component}-{property}[-{variant}]` | `--btn-h`, `--btn-pad-x-sm`, `--card-pad` |
| Component class | `.rw-{component}` | `.rw-btn`, `.rw-card`, `.rw-dialog` |
| Part of a component | `.rw-{component}__{part}` | `.rw-card__head`, `.rw-row__amount` |
| Variant / state | `data-{name}="{value}"`, ARIA | `data-variant="primary"`, `data-size="sm"`, `aria-pressed`, `aria-current` |
| JS factory | PascalCase | `Button()`, `Card()`, `MoneyRow()` |

Rules:

- The `rw-` prefix means "design system". Page classes never start with `rw-`; design-system classes always do.
- States that ARIA already expresses use ARIA (`[aria-pressed=true]`, `[aria-current=page]`, `[aria-invalid=true]`,
  `:disabled`), not a class. Style and accessibility can't disagree then.
- No generic class names (`.l`, `.v`, `.s`, `.t`, `.empty`, `.row`) in new code.

---

## 4. Tokens

Kept deliberately small: **one palette file, 19 interface colours, 11 spacing steps.** If a value isn't a token, it
doesn't exist.

**Units.** Everything a person reads or taps is in `rem`, so it follows the size the person chose for text on their
phone or browser: spacing, sizes, radius, type. Only hairlines stay in `px` (borders, the focus ring, shadows), because
a 1px line should stay 1px. Breakpoints are in `em` (they follow zoom too). The root size is never changed:
`1rem` = the browser's default (16px unless the person changed it). Pixel values in this file are given at 16px.

### 4.1 The palette

The palette is defined in **one file** and everything else follows it.

```
design/palette.json          ← you edit this (which colour plays which role)
        │  npm run palette
        ▼
src/styles/tokens/palette.css   ← generated: 12 steps per role, light and dark
        │
        ▼
src/styles/tokens/semantic.css  ← roles → steps (never changes when the palette changes)
        │
        ▼
components
```

`design/palette.json`:

```json
{
  "source": "radix-colors 3.0.0",
  "gray": "slate",
  "accent": "indigo",
  "good": "jade",
  "bad": "tomato",
  "warn": "amber",
  "chart": { "cash": "blue", "save": "teal", "debt": "orange", "trip": "violet", "wish": "plum" },
  "overrides": {}
}
```

- **Changing a colour everywhere is one word.** `"accent": "blue"` and `npm run palette` → every button, link, focus
  ring, active menu item, progress bar and chart highlight changes, in both themes.
- `build/radixColors.js` holds the Radix Colors values (MIT, copied unchanged, licence noted). It is a dev-time file:
  only the generated `palette.css` ships, so the app has no new dependency and stays offline.
- `overrides` replaces single steps when we need to (`{ "light": { "gray-2": "#f5f6f8" } }`), or a whole custom
  scale (12 hex values for light and 12 for dark), so we are never locked into Radix.
- A unit test fails when `palette.css` is out of date with `palette.json`, and when a required contrast pair fails
  (section 11).

**What the generated file contains** (role scales, not hue names, so nothing downstream knows "indigo"):

| Variables | From |
|---|---|
| `--gray-1` … `--gray-12` | `gray` |
| `--accent-1` … `--accent-12`, `--accent-contrast` | `accent` (`--accent-contrast` is white, or near-black for light hues such as amber, lime, sky, mint, yellow) |
| `--good-1` … `--good-12` | `good` |
| `--bad-1` … `--bad-12` | `bad` |
| `--warn-1` … `--warn-12`, `--warn-contrast` | `warn` |
| `--chart-cash`, `--chart-save`, `--chart-debt`, `--chart-trip`, `--chart-wish` | step 10 of each `chart` hue (≥ 3:1 on cards in both themes) |
| `--black-a5`, `--black-a8` | scrim (Radix black alpha) |

Light values sit in `:root`, dark values in `:root[data-theme='dark']`.

**What each step is for** (the Radix convention, used for every scale):

| Step | Use |
|---|---|
| 1 | App background |
| 2 | Subtle background (cards on a phone, striped rows, tinted calendar days) |
| 3 | Component background (soft chips, notes, hover on a recessed thing) |
| 4 | Hovered component background |
| 5 | Pressed / selected component background |
| 6 | Subtle borders and separators |
| 7 | Borders of controls (inputs, buttons) |
| 8 | Hovered borders, disabled text |
| 9 | Solid background (primary button, switch on, progress) — the purest colour |
| 10 | Hovered solid background; chart lines |
| 11 | Coloured text (readable on steps 1–3 and on the surface) |
| 12 | High-contrast text |

**The default palette** (Radix Colors 3.0.0):

| Role | Scale | Light 1 → 12 | Dark 1 → 12 |
|---|---|---|---|
| gray | Slate | `#fcfcfd #f9f9fb #f0f0f3 #e8e8ec #e0e1e6 #d9d9e0 #cdced6 #b9bbc6 #8b8d98 #80838d #60646c #1c2024` | `#111113 #18191b #212225 #272a2d #2e3135 #363a3f #43484e #5a6169 #696e77 #777b84 #b0b4ba #edeef0` |
| accent | Indigo | `#fdfdfe #f7f9ff #edf2fe #e1e9ff #d2deff #c1d0ff #abbdf9 #8da4ef #3e63dd #3358d4 #3a5bc7 #1f2d5c` | `#11131f #141726 #182449 #1d2e62 #253974 #304384 #3a4f97 #435db1 #3e63dd #5472e4 #9eb1ff #d6e1ff` |
| good | Jade | `#fbfefd #f4fbf7 #e6f7ed #d6f1e3 #c3e9d7 #acdec8 #8bceb6 #56ba9f #29a383 #26997b #208368 #1d3b31` | `#0d1512 #121c18 #0f2e22 #0b3b2c #114837 #1b5745 #246854 #2a7e68 #29a383 #27b08b #1fd8a4 #adf0d4` |
| bad | Tomato | `#fffcfc #fff8f7 #feebe7 #ffdcd3 #ffcdc2 #fdbdaf #f5a898 #ec8e7b #e54d2e #dd4425 #d13415 #5c271f` | `#181111 #1f1513 #391714 #4e1511 #5e1c16 #6e2920 #853a2d #ac4d39 #e54d2e #ec6142 #ff977d #fbd3cb` |
| warn | Amber | `#fefdfb #fefbe9 #fff7c2 #ffee9c #fbe577 #f3d673 #e9c162 #e2a336 #ffc53d #ffba18 #ab6400 #4f3422` | `#16120c #1d180f #302008 #3f2700 #4d3000 #5c3d05 #714f19 #8f6424 #ffc53d #ffd60a #ffca16 #ffe7b3` |
| chart | Blue, Teal, Orange, Violet, Plum (step 10) | `#0588f0 #0d9b8a #ef5f00 #654dc4 #a144af` | `#3b9eff #0eb39e #ff801f #7d66d9 #b658c4` |

Compared with today: the accent `#2457d6` becomes Indigo 9 `#3e63dd` (a touch lighter); in dark mode the primary
button becomes Indigo 9 with white text instead of light blue with dark text; neutrals become Radix Slate.

### 4.2 Interface colours (19)

Components use only these (plus the step table above inside domain components, section 9). Each is defined once in
`semantic.css` as a step of a role scale, so it is right in both themes automatically.

| Token | Step (light / dark) | Use |
|---|---|---|
| **Backgrounds** | | |
| `--color-canvas` | gray-2 / gray-1 | Page behind cards. |
| `--color-surface` | white / gray-2 | Cards, dialogs, inputs, sidebar, top bar, toasts. |
| `--color-recessed` | gray-3 | Hover fills, equation terms, notes, segmented track, switched-off card. |
| `--color-sunken` | gray-4 | Empty progress track, disabled primary button, deepest fill. |
| `--color-scrim` | black-a8 / black-a8 | Behind dialogs, sheets, drawers. |
| **Text** | | |
| `--color-text` | gray-12 | Body text and figures. |
| `--color-text-muted` | gray-11 | Descriptions, paid lines, hints, labels, table headers (was `--muted` and `--faint`). |
| `--color-text-disabled` | gray-8 | Disabled controls only (exempt from contrast). |
| **Borders** | | |
| `--color-border` | gray-5 | Hairlines: cards, rows, table rules. |
| `--color-border-strong` | gray-7 | Inputs, buttons, switch off. |
| **Accent** | | |
| `--color-accent` | accent-9 | Primary button, switch on, progress, focus ring. |
| `--color-accent-text` | accent-11 | Links, active nav text, equation total label. |
| `--color-accent-soft` | accent-3 | Active nav item, equation total, selected segment tint. |
| **Status** (money meaning only) | | |
| `--color-good` / `--color-good-soft` | good-11 / good-3 | Money in, safe to spend, paid, success. |
| `--color-bad` / `--color-bad-soft` | bad-11 / bad-3 | Below zero, errors, destructive. |
| `--color-warn` / `--color-warn-soft` | warn-11 / warn-3 | Under the cushion, warnings, not checked. |

Text on a soft status fill (chips, notes) uses step 12 of its scale (`--good-12` …), because step 11 on step 3 is just
under 4.5:1 in the light theme. The icon in a note stays step 11.

What was removed and why: `--faint` (indistinguishable from `--muted`), the four calendar tint and edge colours
(now `--bad-2`, `--bad-6`, `--warn-2`, `--warn-6`), `--knob` (white / gray-12), `--accent-ink` (now
`--accent-contrast` from the palette), and the series colours (now `--chart-*` from the palette).

**Colour rules** (from `DESIGN.md`): one accent; good/bad/warn mean money status only; chart colours only in charts
and the calendar; quieter means a quieter colour, never opacity.

### 4.3 Space

One scale, in `rem`. The name is the number of 4px steps (`--space-3` = 3 × 4px = 12px).

| Token | rem | px | Typical use |
|---|---|---|---|
| `--space-0` | 0 | 0 | |
| `--space-0-5` | 0.125rem | 2 | Segmented track, tiny optical gaps |
| `--space-1` | 0.25rem | 4 | Label to control, chip contents |
| `--space-2` | 0.5rem | 8 | Icon to label, between buttons, row padding |
| `--space-3` | 0.75rem | 12 | Default gap inside a card, between fields |
| `--space-4` | 1rem | 16 | Card padding, between cards |
| `--space-6` | 1.5rem | 24 | Page padding, between page sections |
| `--space-8` | 2rem | 32 | Page padding on wide screens, empty states |
| `--space-12` | 3rem | 48 | Large empty states, welcome page |
| `--space-16` | 4rem | 64 | Lock screen, welcome page |
| `--space-20` | 5rem | 80 | Bottom room above the phone home bar for floating buttons |

That replaces 26 different values (1, 2, 3, 5, 6, 7, 9, 10, 11, 13, 14, 15, 18, 22, 26 px …). The two most used odd
values move as follows: **6px → 4 or 8**, **10px → 8 or 12**, chosen per place with before/after screenshots.

**Layout spacing** (the only named spacings; everything else uses the scale directly):

| Token | Desktop | Phone ≤ 56.25em (900px) | Use |
|---|---|---|---|
| `--space-page-x` | `--space-8` (32) [28] | `--space-3` (12) | Main area, left and right. |
| `--space-page-y` | `--space-6` (24) [26] | `--space-4` (16) | Main area, top and bottom. |
| `--space-section` | `--space-4` (16) | `--space-3` (12) | Between cards and page sections. |
| `--space-card` | `--space-4` (16) [18] | `--space-3` (12) | Inside cards, tiles, dialogs. |
| `--space-row` | `--space-2` (8) [9] | `--space-3` (12) on touch | Vertical padding of list rows. |

### 4.4 Size

| Token | rem | px | Use |
|---|---|---|---|
| `--size-icon-sm` | 0.875rem | 14 | Icons in toolbars and chips. |
| `--size-icon` | 1.125rem | 18 | Default icon. |
| `--size-icon-lg` | 1.5rem | 24 | Logo, empty states. |
| `--size-control-sm` | 1.875rem | 30 | Small buttons, toolbar pills. |
| `--size-control` | 2.25rem | 36 | Buttons, inputs, selects. |
| `--size-hit` | 2.75rem | 44 | Minimum touch target; every control under `pointer: coarse`. |
| `--size-chip` | 1.25rem | 20 | Chip height. |
| `--size-dot` | 0.5rem | 8 | Status dots, progress bar height. |
| `--size-switch` | 2.25rem × 1.25rem | 36 × 20 | Switch track. |
| `--size-sidebar` | 14.75rem | 236 | Desktop sidebar. |
| `--size-topbar` | `calc(var(--size-hit) + var(--space-3) + 1px)` | 57 | Phone top bar (button, padding, hairline). |
| `--size-minibar` | 2.875rem | 46 | Phone month bar under the top bar. |
| `--size-dialog` | 33.75rem | 540 | Dialog. |
| `--size-dialog-wide` | 45rem | 720 | Wide dialog. |
| `--size-content` | `clamp(73.75rem, 88vw, 92.5rem)` | 1180–1480 | Main content width on desktop. |
| `--size-measure` | 70ch | | Longest line of running text. |

### 4.5 Radius

| Token | rem | px | Use |
|---|---|---|---|
| `--radius-sm` | 0.25rem | 4 [6] | Segments, rows on hover, menu options, chart bars. |
| `--radius-md` | 0.5rem | 8 | Buttons, inputs, notes, nav items, equation terms. |
| `--radius-lg` | 0.75rem | 12 | Cards, tiles, toasts [10]. |
| `--radius-xl` | 1rem | 16 | Dialogs [14], top corners of sheets. |
| `--radius-pill` | 999px | | Chips, toolbar controls, progress, switch. |
| `--radius-round` | 50% | | Dots, knobs. |

### 4.6 Typography

**Family**: `--font-sans: system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', sans-serif`;
`--font-mono: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace` (codes only, never amounts). No web fonts.

**Size** (already `rem` today):

| Token | rem | px |
|---|---|---|
| `--fs-label` | 0.75rem | 12 |
| `--fs-caption` | 0.8125rem | 13 [12.8] |
| `--fs-small` | 0.875rem | 14 [13.6] |
| `--fs-body` | 0.9375rem | 15 |
| `--fs-title` | 1rem | 16 |
| `--fs-figure-sm` | 1.125rem | 18 [18.4] |
| `--fs-headline-sm` | 1.25rem | 20 [20.8] |
| `--fs-figure` | 1.5rem | 24 |
| `--fs-display` | 2rem | 32 |
| `--fs-input-touch` | 1rem | 16 (iOS doesn't zoom from 16px) |

**Weight** (4, from 9): `--fw-regular 400`, `--fw-medium 550`, `--fw-semibold 650`, `--fw-bold 700`.
Today's 450 and 500 become 550, 600 and 680 become 650, 750 becomes 700.

**Line height**: `--lh-tight 1.2`, `--lh-body 1.5`. **Tracking**: `--ls-tight -0.02em`, `--ls-label 0.06em`.

**Roles** (use the class or `Text({ role })`; never combine size and weight by hand):

| Role | Class | Size | Weight | Extra | Use |
|---|---|---|---|---|---|
| Display | `.rw-t-display` | display | bold | tight | Welcome page only. |
| Headline | `.rw-t-headline` | figure (headline-sm on phone) | bold | lh-tight, ls-tight | Page title, one per page. |
| Figure | `.rw-t-figure` | figure | semibold | lh-tight, ls-tight, tabular | KPI values, balances. |
| Figure small | `.rw-t-figure-sm` | figure-sm | semibold | tabular | Equation terms. |
| Title | `.rw-t-title` | title | bold | | Card and dialog titles. |
| Body | `.rw-t-body` | body | regular | lh-body | Default. |
| Body strong | `.rw-t-strong` | body | medium | | Row titles, buttons. |
| Small | `.rw-t-small` | small | regular | | Card subtitles, small buttons. |
| Caption | `.rw-t-caption` | caption | regular | muted colour | Row details, hints, sub-lines. |
| Label | `.rw-t-label` | label | semibold | uppercase, ls-label, muted colour | Group headers, table headers, nav sections. |
| Number | `.rw-num` | inherit | inherit | `tabular-nums`, no wrap | Any amount, count or date column. |

12px (Label) is the floor for anything a person must read.

### 4.7 Borders, focus and elevation (px on purpose)

| Token | Value | Use |
|---|---|---|
| `--border` | `1px solid var(--color-border)` | Hairlines. |
| `--border-strong` | `1px solid var(--color-border-strong)` | Controls. |
| `--focus-ring` | `2px solid var(--color-accent)`, offset 2px | Every focusable element. |
| `--edge` | `4px` | Toast left edge, active-tab underline. |
| `--shadow-rest` | light `0 1px 2px rgb(16 24 40 / .05), 0 1px 3px rgb(16 24 40 / .06)`; dark `0 1px 2px rgb(0 0 0 / .3)` | Cards, tiles, selected segment. |
| `--shadow-float` | light `0 12px 32px rgb(16 24 40 / .18)`; dark `0 12px 32px rgb(0 0 0 / .5)` | Dialogs, toasts, menus, sheets. |

Two shadows only. At rest a surface gets a hairline and at most `--shadow-rest`; `--shadow-float` only for what
floats. Rings (selected day, selected card) are `box-shadow: inset 0 0 0 2px var(--color-accent)`, written in the
component.

### 4.8 Layers

| Token | Value | Use |
|---|---|---|
| `--z-raised` | 1 | Stretched row buttons, overlapped labels. |
| `--z-sticky` | 10 | Sticky table headers and toolbars. |
| `--z-bar` | 30 | Phone top bar and month bar. |
| `--z-overlay` | 50 | Drawer, sheet. |
| `--z-popover` | 80 | Menus, popovers, pickers. |
| `--z-modal` | 90 | Dialogs. |
| `--z-toast` | 1000 | Toasts. |
| `--z-lock` | 2000 | App lock screen. |

### 4.9 Motion

| Token | Value | Use |
|---|---|---|
| `--dur-fast` | 0.15s | Hover, colour, switch. |
| `--dur-base` | 0.2s | Popovers, tabs, cards moving. |
| `--dur-slow` | 0.25s | Sheets, drawers. |
| `--dur-pulse` | 1.2s | Figure-changed pulse, spinners. |
| `--ease` | `cubic-bezier(0.2, 0, 0, 1)` | Everything. |

Under `prefers-reduced-motion: reduce`, every `--dur-*` becomes `0.01ms` once, in `density.css`.

### 4.10 Breakpoints and containers

Breakpoints are in `em` so they follow zoom. CSS can't put variables in `@media`, so this is a fixed, tested set:

| Name | Query | px at 16 | Meaning |
|---|---|---|---|
| `sm` | `(max-width: 32.5em)` | 520 | Small phone: paired fields stack, toolbars wrap. |
| `md` | `(max-width: 56.25em)` / `(min-width: 56.26em)` | 900 | Phone and tablet shell ↔ desktop shell. |
| `lg` | `(min-width: 75em)` | 1200 | Wide desktop: side columns appear. |
| `xl` | `(min-width: 90em)` | 1440 | Very wide: ledger beside its checks. |

Input queries: `(pointer: coarse)`, `(hover: none)`, `(prefers-reduced-motion: reduce)`, `(forced-colors: active)`,
`print`.

Components respond to their own width with **container queries** in `rem`: every `Card` and every `Page` region is a
container, so a component behaves the same in a narrow column on desktop as on a phone. The month equation breaks
at `47.5rem` (760px).

---

## 5. Themes and density

### 5.1 Themes

- `:root` holds the light theme; `:root[data-theme='dark']` the dark theme. `app.js` sets `data-theme` from the
  setting (`light`, `dark`, `auto` → follows `prefers-color-scheme`).
- Only `palette.css` has two sets of values. `semantic.css` maps roles to steps once (with the canvas/surface swap
  for dark), and nothing below it knows which theme is on.
- To change the colours: edit `design/palette.json`, run `npm run palette`.
- To add a theme (say high contrast): add a third block to the generated palette (a `"themes"` entry in
  `palette.json`). Nothing else changes.

### 5.2 Density

Density is automatic, from the device:

| Condition | Changes |
|---|---|
| `(max-width: 56.25em)` | Layout spacing shrinks (4.3, "Phone" column); the page title uses `--fs-headline-sm`. |
| `(pointer: coarse)` | `--size-control` and `--size-control-sm` become `--size-hit`; `--space-row` grows; inputs use `--fs-input-touch`. |
| `(prefers-reduced-motion: reduce)` | All `--dur-*` become 0.01ms. |
| The person's text size | Everything in `rem` follows it: a person who sets larger text gets larger spacing and controls, not just larger letters. |

A manual override is reserved: `:root[data-density='compact' | 'comfortable']` in `density.css`.

---

## 6. Desktop and phone

### 6.1 The shell

| | Desktop (> 900 px) | Phone and tablet (≤ 900 px) |
|---|---|---|
| Navigation | Sticky `Sidebar` (`--size-sidebar`) with logo, plan picker, search, menu, save state. | `TopBar` (`--size-topbar`) with logo, add, search, menu button → `Drawer`. |
| Content | `--size-content` wide, `--space-page-*` padding. | Full width, phone padding, safe-area insets. |
| Page head | Title, subtitle, actions on one line; tabs under the title. | Title; tabs before actions; actions wrap. |
| Card grids | 2 columns (often 1.7fr / 1fr). | 1 column. |
| Month summary | In the page. | `Minibar` sticks under the top bar once the equation scrolls away. |

### 6.2 Overlays by form factor

Views ask for an overlay by **purpose**; the component picks the form.

| Purpose | API | Desktop | Phone |
|---|---|---|---|
| Edit or create a record | `Dialog` | Centred, `--size-dialog`. | Full height, sticky footer, safe areas. |
| Details of a day or item | `Sheet` / `Popover` | Popover or side panel. | Bottom sheet, swipe down to close. |
| Actions of a row or card | `Menu` | Popover menu at the "more" button. | Action sheet from the bottom. |
| Confirm a destructive step | `ConfirmDialog` | Small dialog. | Same, buttons full width. |
| Short feedback | `Toast` | Bottom right. | Bottom, full width, above the home bar. |

Android's Back button and the browser's Back close the top overlay first (`overlayHistory.js`). Every overlay
component registers there; views never handle Back themselves.

### 6.3 Touch rules

- Every control is at least `--size-hit` under `pointer: coarse`; small visual controls get an invisible larger hit
  area (`::before` inset), not a bigger look.
- Nothing needs a long press or a hover. Hover-only controls (row delete) are visible under `(hover: none)`.
- Gestures (swipe between months, pull a sheet) are a shortcut, never the only way.
- Inputs: `inputmode="decimal"` for money, `inputmode="numeric"` for PINs, 16px text, `enterkeyhint` set.
- Fixed bars use `env(safe-area-inset-*)`; only shell components and `Sheet`/`Dialog` read safe areas.

---

## 7. Page and layout

Layout belongs to the system, so views never write a grid, a margin or an inline style.

### 7.1 Page

Every view returns one `Page`. It owns the heading, the content width, the page padding, the gap between sections
and the arrangement of the body, on desktop and on phone.

```js
Page({
  title: $t('Trips'),
  subtitle: $t('What each trip costs and which months pay for it.'),
  actions: Button({ label: $t('Add trip'), icon: 'plus', variant: 'primary', onClick: tripModal }),
  tabs,                       // optional: Tabs({ level: 'page', … })
  layout: 'lead',             // single · lead · columns · tiles · designable
  before: Toolbar({ … }),     // optional: full width, between the heading and the body
  main: [ …cards ],           // lead: the wide column
  side: [ …cards ],           // lead: the narrow column
});
```

| `layout` | Desktop | Phone | Pages |
|---|---|---|---|
| `single` | One column, full content width. | One column. | Month planner, Calendar, Forecast tables. |
| `lead` | `main` (1.7fr) beside `side` (1fr); from `lg`, a fixed side width. | `side` moves under `main` (or above it with `sideFirst`). | Overview, Trips, Audit. |
| `columns` | Two columns that each fill from the top (no holes next to a tall card). | One column. | Settings, Language, Goals, Loans. |
| `tiles` | Auto-fit grid, `min` per tile (default 9.375rem / 150px). | Two per row. | KPI rows, account cards. |
| `designable` | The 12-column Design-mode grid (`DesignGrid`), the person arranges cards. | One column in the saved order. | Overview and other arrangeable pages. |

What `Page` does for you:

- **Heading**: `title` (Headline), `subtitle` (muted), `actions` on the right; `tabs` under the title. On a phone:
  smaller title, tabs before actions, actions wrap.
- **Width and padding**: `--size-content`, `--space-page-x/y`, safe areas on phones.
- **Rhythm**: `--space-section` between the heading, `before`, and every card.
- **Containers**: each region is a container, so cards inside reflow by their own width.
- **Performance**: cards below the fold skip layout until scrolled to (`content-visibility: auto`).
- **Design mode**: `layout: 'designable'` takes `key` and `cards` (GridCard objects) and adds the Design-mode switch
  to the actions.

### 7.2 Page templates

Most pages are one of four shapes. A template is a `Page` with its slots fixed, so similar pages look and behave the
same.

| Template | Slots | Example |
|---|---|---|
| `ListPage` | heading, `Toolbar`, `List` or `DataTable`, totals card | Income and bills, Subscriptions, Transactions |
| `DashboardPage` | heading, `tiles`, then `lead` cards | Overview, Forecast, Review |
| `SettingsPage` | heading with page `Tabs`, `columns` of cards | Settings, Tools |
| `FullPage` | heading, one full-bleed component | Calendar, My calendar, Simulation |

### 7.3 Inside a card

| Primitive | Does | Replaces |
|---|---|---|
| `Stack({ gap: 1 · 2 · 3 · 4 })` | Vertical flow with one gap (`--space-*`). | `style: 'margin-top:8px'` and similar (74 places). |
| `Cluster({ gap, justify: start · center · end · between, wrap })` | Horizontal group that wraps (buttons, chips, filters). | `.acts`. |
| `Grid({ columns: 2 · 'auto', min })` | Small grids inside a card (fields, mini tiles). | `.rgrid`, `.lang-grid`, ad-hoc grids. |
| `Spacer()` | Pushes the following items to the end of a `Cluster`. | `.sp`. |

---

## 8. Components

Every component:

- is a PascalCase factory in `src/ui/ds/`, takes **one options object**, returns an element built with `h()`;
- takes already-translated text (`$t()` at the call site) and sets it with `textContent`;
- accepts `attrs` (extra ARIA or `data-*`) and, rarely, `class` (escape hatch, flagged by the lint test);
- throws in development on an unknown variant (`assertVariant`, stripped from the production build).

Each entry below lists **Anatomy**, **API**, **Variants**, **States**, **Tokens**, **Phone**, **Accessibility**,
**Use / Don't** and **Today**.

### 8.1 Icon

Line icons drawn inline as SVG (no icon font).

- **API**: `Icon({ name, size = 'md', label })`. `name` is a key of `ICONS` in `src/ui/icons.js`. With `label` the
  icon is announced (`role="img"`); without, it is `aria-hidden`.
- **Sizes**: `sm` (`--size-icon-sm`), `md` (`--size-icon`), `lg` (`--size-icon-lg`).
- **Style**: stroke `currentColor`, width 1.8, round caps and joins, no fill.
- **Use**: next to a label, or alone inside `IconButton`. **Don't**: colour an icon to decorate; it takes its
  parent's colour.
- **Today**: `icon(name)`.

### 8.2 Button

The one button of the app.

- **Anatomy**: `[icon] label` inside `<button type="button" class="rw-btn">`.
- **API**:
  ```js
  Button({ label, onClick, variant = 'default', size = 'md', icon, iconEnd, disabled, pressed, type = 'button', attrs })
  ```
- **Variants**

  | `variant` | Look | Use |
  |---|---|---|
  | `default` | Surface fill, strong border, text colour. | Most actions. |
  | `primary` | Accent fill, on-accent text. | The one main action of an area. At most one per card, dialog or page head. |
  | `ghost` | No fill, no border, muted text. | Secondary actions in card heads, footers, toolbars. |
  | `danger` | Default look, bad text. | Delete, reset. Always behind `ConfirmDialog` when it can't be undone. |
  | `link` | Text only, accent, underline on hover. | Inline actions inside a sentence ("Undo"). |

- **Sizes**: `md` (`--size-control`, padding `0 var(--space-3)` [7px 13px]), `sm` (`--size-control-sm`,
  `0 var(--space-2)`, `--fs-small`), `lg` (`--size-hit`, phones' primary action). Under `pointer: coarse` every size is ≥ 44px.
- **States**: hover (`--color-recessed`; primary uses `--accent-10`), `:focus-visible` (focus ring), `:active`,
  `aria-pressed="true"` (accent-soft fill, accent text), `:disabled` (disabled text; primary becomes sunken fill —
  never opacity), `data-busy` (spinner replaces icon, keeps width).
- **Tokens**: `--btn-h`, `--btn-h-sm`, `--btn-pad-x`, `--btn-pad-x-sm`, `--btn-gap`, `--btn-radius`, `--btn-fw`,
  `--btn-bg`, `--btn-fg`, `--btn-border`, `--btn-primary-bg`, `--btn-primary-fg`, `--btn-ghost-fg`, `--btn-danger-fg`.
- **Use**: verbs ("Save", "Add bill"). **Don't**: two primaries side by side; build a button with `h('button')`.
- **Today**: `btn(label, fn, 'primary sm', icon)` and `.btn` classes.

### 8.3 IconButton

- **API**: `IconButton({ label, icon, onClick, variant = 'ghost', size = 'md', pressed, attrs })`. `label` is
  required: it becomes `aria-label` and the tooltip.
- **Look**: square, `--btn-h` × `--btn-h`, icon centred.
- **Use**: toolbars, card heads, the "more" button (`icon: 'more'`, three dots; never ≡ outside the page menu).
- **Today**: `ibtn(label, fn, className, icon)`.

### 8.4 Chip

Small status or category label.

- **API**: `Chip({ text, tone = 'neutral', icon, onClick })`. With `onClick` it renders a button.
- **Tones**: `neutral` (recessed + muted), `good`, `bad`, `warn` (soft fill, text in step 12 of the tone), `accent`.
- **Tokens**: `--chip-h` (`--size-chip`), `--chip-pad-x` (`--space-2`), `--chip-radius` (pill), `--chip-fs` (`--fs-label`).
- **Use**: "Paid", "Overdue, paid?", "Not checked this month", category names. **Don't**: use a tone for decoration
  (Meaning-Only Colour Rule); put long text in a chip.
- **Today**: `chip(text, tone)`, `.chip.good|bad|warn|acc`.

### 8.5 Amount

Displays money. Every amount on screen goes through it.

- **API**: `Amount({ value, format = 'plain' | 'signed', tone = 'auto' | 'none', size = 'body' | 'figure' | 'figure-sm' })`.
- **Behaviour**: formats with `money()` / `signed()` from `core/format.js`; always tabular; never wraps. `tone:
  'auto'` colours positive good and negative bad only where the sign carries meaning (net, safe to spend).
- **Use**: amounts in rows, tiles, tables. **Don't**: format money in a view; colour every positive number green.
- **Today**: `amt(n, plain)`, `.amt`.

### 8.6 ProgressBar

- **API**: `ProgressBar({ value, max = 100, tone = 'accent', label })` → `role="progressbar"` with
  `aria-valuenow/min/max` and an accessible `label`.
- **Tones**: `accent`, `good`, `warn`, `bad`.
- **Tokens**: `--progress-h` (`--size-dot`), `--progress-track` (`--color-sunken`), `--progress-radius` (pill).
- **Variant** `ProgressRow({ name, right, value })`: name and figure above the bar (goal and budget lists).
- **Today**: `bar(pct)`, `prow(...)`.

### 8.7 StatusDot

- **API**: `StatusDot({ tone, label })`. A `--size-dot` circle; `label` is the visible or hidden text (colour never
  carries meaning alone).
- **Use**: the save state, sync state.

### 8.8 Switch

- **API**: `Switch({ label, checked, onChange, description, disabled })` → `<label>` + `<input type="checkbox"
  role="switch">`.
- **Look**: `--size-switch` pill; off = strong border colour, on = accent; knob slides in
  `--dur-fast`.
- **Use**: settings that apply at once ("In plan"). **Don't**: use for an action ("Delete"), or inside a form that
  has a Save button when a checkbox is clearer.
- **Today**: `.switch`, `toggle` field.

### 8.9 Checkbox and Tick

- **API**: `Checkbox({ label, checked, onChange })`; `Tick({ checked, onChange, label })` is the round "paid" tick
  in money rows (label is read aloud: "Mark Rent as paid").
- **States**: checked tick turns slate (paid lines step back, never struck through).

### 8.10 Segmented

One choice among 2–5 short options.

- **API**: `Segmented({ options: [{ value, label, icon }], value, onChange, size = 'md', label })` → `role="radiogroup"`,
  arrow keys move.
- **Look**: recessed track with `--space-0-5` padding [3px]; selected segment surface + whisper shadow.
- **Phone**: wraps to two lines rather than scrolling. More than 5 options → `Select`.
- **Today**: `segc(opts, current, fn)`, `seg` field, `.seg`.

### 8.11 Text inputs

`TextInput`, `NumberInput`, `PasswordInput`, `TextArea`, `DateInput`, `TimeInput`.

- **API**: `TextInput({ value, onInput, placeholder, invalid, disabled, autocomplete, inputmode, prefix, suffix, attrs })`.
- **Look**: surface fill, strong border, `--radius-md`, height `--size-control`, padding `0 var(--space-3)` [10px]; hover border
  faint; focus ring; `aria-invalid="true"` → bad border.
- **Phone**: 16px text, height ≥ 44px.
- **Use** inside `Field` for a label and hint. **Don't** use placeholder as the label.
- **Today**: `.inp`, `fieldEl` text, num, pass, area, date, time branches.

### 8.12 MoneyInput

- **API**: `MoneyInput({ value, onChange, currency, allowNegative = false })`. Parses with `core/format.js`,
  `inputmode="decimal"`, right-aligned tabular digits, shows the currency symbol as a prefix.
- **Today**: `moneyInp`.

### 8.13 Select

- **API**: `Select({ options: [{ value, label }], value, onChange, size = 'md' | 'sm' | 'pill' })`. Native `<select>`
  (best on phones).
- `pill` is the compact rounded style used in toolbars.

### 8.14 MonthPicker

- **API**: `MonthPicker({ value, min, max, onChange })`. Arrows for previous / next month, the month name opens a
  year grid in a `Popover` (desktop) or `Sheet` (phone). Disabled months use disabled text.
- **Today**: `monthField`, `pickers.js`.

### 8.15 Field

Wraps any control with its label, hint and error.

- **Anatomy**: label (caption, semibold, muted) · control · hint (caption, faint) · error (small, bad).
- **API**: `Field({ label, hint, error, required, span = 'full' | 'half', control })`. Connects `for`/`id`,
  `aria-describedby` (hint, error) and `aria-invalid`.
- **Phone**: `half` fields stack under `sm`.
- **Today**: `.fld`, `.fld-l`, `.fld-h`, `.half`.

### 8.16 Form and FormSection

- **API**: `Form({ columns = 2, onSubmit }, ...fields)`; `FormSection({ title })` is the uppercase label with a hairline
  above it that divides a long form.
- `formModal({ title, fields, values, onSave, onDelete … })` stays the high-level helper: it now builds `Dialog` +
  `Form` + `Field`s from the same field descriptions (14 types: text, num, money, pass, area, date, time, month,
  select, seg, toggle, lines, sec, custom).
- **Today**: `.form`, `.form-sec`, `.form-err`, `formModal`.

### 8.17 Card

The container for one answer.

- **Anatomy**: `section.rw-card` › `header.rw-card__head` (title, subtitle, actions) › body › optional
  `footer.rw-card__foot`.
- **API**:
  ```js
  Card({ title, subtitle, actions, footer, tone = 'default', padding = 'md', id }, ...body)
  ```
- **Variants**: `tone: 'off'` (switched off: recessed fill, muted text, greyed charts); `padding: 'none'` (tables and
  charts to the edge).
- **Tokens**: `--card-bg` (`--color-surface`), `--card-border` (`--border`), `--card-radius` (`--radius-lg`),
  `--card-shadow` (`--shadow-rest`), `--card-pad` (`--space-card`), `--card-head-gap` (`--space-3`).
- **Behaviour**: sets `container: rw-card / inline-size`, so its contents reflow by the card's width. Long pages skip
  layout of cards below the fold (`content-visibility: auto`).
- **Today**: `card(title, sub, right, ...body)`, `.card`, `.card-h`.

### 8.18 KpiTile

Instrument readout at the top of a page.

- **API**: `KpiTile({ label, value, tone, sub, onClick })`; tiles go in a `Page` region with `layout: 'tiles'` or a
  `Grid({ columns: 'auto' })`.
- **Look**: card styling, `--space-card` padding, caption label, Figure value (coloured only with meaning), caption
  sub-line.
- **Today**: `tile(l, v, cls, s)`, `.kpis`, `.kpi`.

### 8.19 Row (MoneyRow)

One money line per row.

- **Anatomy**: leading (icon, monogram or `Tick`) · title (body strong, truncated) + chips · detail (caption) ·
  trailing `Amount` · optional actions (`IconButton` delete or `Menu`).
- **API**:
  ```js
  Row({ title, detail, leading, chips, amount, onOpen, actions, paid, muted, attrs })
  ```
- **States**: `onOpen` → a real button stretched over the row, recessed hover; `paid` → title and amount muted, tick
  slate; `muted` → switched off.
- **Tokens**: `--row-pad-y` (`--space-row`), `--row-pad-x` (`--space-2`), `--row-gap` (`--space-2` [10px]), `--row-divider` (`--border`).
- **Phone**: taller rows (density), delete and menu always visible.
- **Today**: `row({ title, desc, right, onclick, cls, left, chips, extra, del, menu })`, `.row`, `.rows`.

### 8.20 List and ListGroup

- **API**: `List(...rows)`; `ListGroup({ title, count, rows })`: uppercase label header with a count that becomes a
  green "all paid" when every tickable line is ticked.

### 8.21 EmptyState

- **API**: `EmptyState({ title, text, action: { label, onClick, icon } })`.
- **Look**: centred, title in text colour, explanation muted, one primary button.
- **Rule**: always say what goes here and how to add the first one.
- **Today**: `empty(title, text, label, fn)`.

### 8.22 Note

Inline message in a card or form.

- **API**: `Note({ tone = 'info', icon, title, text, actions })`.
- **Tones**: `info` (recessed, accent icon), `good`, `warn`, `bad` (soft fill, strong icon).
- **Use**: "This month isn't checked yet", import warnings. **Don't**: use a note for an error that blocks a form
  (that is `Field` error / form error).
- **Today**: `.note.warn|bad|good|info`, `coverNote`, `fixNote`.

### 8.23 Tabs

- **API**: `Tabs({ items: [{ id, label, href }], value, level = 'page' | 'section', label })`. Page-level tabs are
  links with their own address (`#/settings/calendar`); section tabs switch content in place (`role="tablist"`).
- **Look**: muted text, current tab in text colour with an `--edge` accent underline; a row that overflows scrolls and
  fades at the edge.
- **Today**: `tabRow`, `.subnav`, `.sectabs`.

### 8.24 Toolbar (search, filter, sort)

- **API**: `Toolbar({ id, query, fields, result, filters, sorts })`, backed by `applyQuery` in `logic/listQuery.js`
  (pure).
- **Anatomy**: pill search (widens on focus), pill filter selects, sort menu, result count pushed right, "Clear".
- **Phone**: search full width on its own line, filters wrap below.
- **Today**: `listToolbar`, `.lbar`.

### 8.25 DataTable

- **API**: `DataTable({ id, rows, columns: [{ key, label, value, render, align: 'left' | 'right' }], empty })`.
  Columns with `value` sort on click (`aria-sort`); amounts right-aligned and tabular.
- **Look**: hairline rules, label-style header on recessed fill, sticky header (`--z-sticky`).
- **Phone**: the table scrolls inside its card; the first column sticks.
- **Today**: `dataTable`.

### 8.26 Legend

- **API**: `Legend({ items: [{ label, series }] })`: a swatch per series colour and a label. Charts always show one
  (colour never carries meaning alone).

### 8.27 Menu

- **API**: `Menu({ trigger, items: [{ label, icon, onClick, tone: 'danger', disabled } | '-' | 'Section title'] })`.
- **Behaviour**: `role="menu"`, arrow keys, Escape closes and returns focus to the trigger. Desktop: `Popover` at the
  trigger. Phone: action sheet.
- **Today**: `ctxMenu`, `moreMenu`, `addMenu.js`.

### 8.28 Popover

- **API**: `Popover({ anchor, content, placement = 'bottom-start', onClose })`. Uses the native `popover` attribute
  where available, flips to stay on screen, closes on outside click and Escape, removes its listeners on close.
- **Look**: surface, border, `--radius-lg`, `--shadow-float`, `--z-popover`.
- **Today**: `popover`, `closePop`.

### 8.29 Dialog and ConfirmDialog

- **Anatomy**: scrim › `.rw-dialog` › head (title, close) › scrolling body › error line › footer (Spacer, secondary,
  primary).
- **API**:
  ```js
  Dialog({ title, size = 'md' | 'wide', body, footer, error, onClose, autosave })
  ConfirmDialog({ title, text, confirmLabel, tone = 'danger', onConfirm })
  ```
- **Behaviour**: `role="dialog"`, `aria-modal`, named by its title; focus moves in and is trapped; Escape and Back
  close (`overlayHistory.js`); focus returns to the opener.
- **Look**: surface, `--radius-xl`, `--shadow-float`, `--size-dialog` / `--size-dialog-wide`, footer with
  hairline above.
- **Phone**: full height, footer sticky above the safe area, buttons full width when two or fewer.
- **Today**: `modal`, `confirmModal`, `.modal-h|b|f|e`.

### 8.30 Sheet

Bottom sheet for phones.

- **API**: `Sheet({ title, subtitle, body, actions, snap = ['half', 'full'], onClose })`.
- **Behaviour**: grab handle, drag to resize or close (`core/gesture.js`), scrim, Back closes, keyboard accessible
  (the handle is a button).
- **Look**: surface, top corners `--radius-xl`, `--shadow-float`, `--z-overlay`, `--dur-slow` with `--ease`.
- **Today**: `sheet.js`, `.sheet*` in `calendar.css`.

### 8.31 Toast

- **API**: `Toast({ text, tone = 'good' | 'accent' | 'bad', action: { label, onClick }, duration })`.
- **Look**: surface, `--edge` left border in the tone colour, `--shadow-float`, rises in over `--dur-base`.
- **Behaviour**: `role="status"` (errors `role="alert"`); stays while hovered or focused; one at a time.
- **Phone**: bottom, full width, above the home bar.
- **Today**: `toast`.

### 8.32 SortableList

- **API**: `SortableList({ items, render, onMove, label })`. A `Grip` handle per item; drag with mouse or touch,
  move with arrow keys plus a live announcement.
- **Today**: `sortable`, `grip`, `moveIn`.

### 8.33 PageHeader

The heading part of `Page` (section 7.1), exported for the rare screen that is not a page (the lock screen, the
welcome page).

- **API**: `PageHeader({ title, subtitle, actions, tabs })`.
- **Look**: headline title, muted subtitle, actions right; tabs under the title.
- **Phone**: headline-sm title, tabs before actions, actions wrap.
- **Today**: `page`, `tabbedPage`, `designPage`, `.head`, `.has-tabs`.

### 8.34 Spinner and Skeleton

- `Spinner({ label })`: a 16px ring turning over `--dur-pulse`; label read aloud. Static under reduced motion.
- `Skeleton({ lines, height })`: recessed blocks for content loaded on demand (simulation, QR tools).

### 8.35 Shell components

| Component | Purpose |
|---|---|
| `AppShell` | Grid of sidebar + main on desktop, top bar + main on phone; owns safe areas. |
| `Sidebar` | Logo, `PlanPicker`, `SearchBox`, nav groups, `SaveState`. |
| `TopBar` | Logo, add, search, menu button. |
| `Drawer` | The phone menu, from the left, scrim, Back closes. |
| `NavItem` | Icon + label, `aria-current="page"` → accent-soft fill and accent text; sub-items for tabs. |
| `NavGroup` | Uppercase label heading a group (Money, Plans and goals). |
| `SaveState` | `StatusDot` + caption; becomes a button when the data file needs the person. |
| `SearchBox` | Opens global search (`modals/search.js`); shows the shortcut on desktop. |
| `AddButton` | Opens the add menu (`addMenu.js`). |
| `Minibar` | Phone: the month's answer under the top bar once the equation scrolls away. |

---

## 9. Domain components

Built only from tokens and the components above. They take computed results; they never calculate money.

| Component | Input | Notes |
|---|---|---|
| `MonthEquation` | `monthPosition()` result | `now + coming in − to pay − budgets left = close`. Terms are recessed tiles (`--radius-md`), the total is accent-soft with an accent label. Container query at 760px. A changed figure pulses once (`--dur-pulse`). The only way to show where a month stands. |
| `Calendar` | `planCalendar()` / `agendaCalendar()` | Modes `full · compact · mini`; day states from palette steps (below zero `--bad-2` fill and `--bad-6` edge, under the cushion `--warn-2` / `--warn-6`); keyboard grid; day details in `Sheet` on phones. |
| Charts (`CashChart`, `NetBars`, `Sparkline`, `FanChart`) | series arrays | SVG at the element's width; colours from `--chart-*` read once per render; always with a `Legend`; text labels in SVG units. |
| `DesignGrid` | `GridCard[]` | Cards arranged in Design mode; selected card has a 2px accent ring. |
| `PinPad` | — | Lock screen keypad; 44px+ keys; `--z-lock`. |
| QR screens, sync card, simulation panels | their state | Compose `Card`, `Note`, `Button`, `ProgressBar`, `Spinner`. |

---

## 10. Patterns

**Showing money**
- Every amount through `Amount`; tabular; right-aligned in columns.
- Colour only for meaning: green safe/in, red below zero, amber under cushion.
- Paid lines muted, never struck through. Overdue unticked lines get a warn `Chip` "Overdue, paid?".

**Lists of money lines**
- `ListGroup` > `Row`s. One line per row. A row that opens has a stretched button; extra actions in a `Menu`.

**Forms**
- `Dialog` + `Form` + `Field`s. One primary button ("Save") in the footer, right; destructive actions left, behind
  `ConfirmDialog`. Validation messages in `Field` error; a form-wide error above the footer.

**Empty, loading, error**
- Empty: `EmptyState` with the first action. Loading: `Skeleton` or `Spinner` with a label. Error: `Note tone="bad"`
  with a way out (retry, open settings).

**Destructive actions**
- Undoable (most edits): do it, then `Toast` with Undo. Not undoable (delete plan, reset, turn off encryption):
  `ConfirmDialog` that names the thing.

**Page composition**
- Every view returns one `Page` with a `layout` (section 7). Use a template (`ListPage`, `DashboardPage`,
  `SettingsPage`, `FullPage`) when the page has that shape.

**Text**
- Every string in `$t()`. Buttons are verbs. Sentences, not labels, for explanations. No uppercase except the Label
  role (done by CSS, so translations stay sentence case).

---

## 11. Accessibility

- **Contrast**: checked by a test on the generated palette, both themes. Required pairs: text and muted text on
  canvas, surface, recessed and sunken (≥ 4.5:1); `--color-accent-text`, `--color-good`, `--color-bad`, `--color-warn`
  on surface (≥ 4.5:1); step 12 on step 3 for chips and notes (≥ 4.5:1); `--accent-contrast` on `--accent-9`
  (≥ 4.5:1); focus ring and chart colours on surface (≥ 3:1). With the default palette the closest pairs are amber
  text on the surface (4.61) and the dark focus ring (3.38). Disabled text is exempt.
- **Text size**: everything in `rem`, so the person's own text size scales the whole interface.
- **Focus**: `:focus-visible` shows `--focus-ring` (2px accent, 2px offset) on every interactive element. Never removed.
- **Targets**: ≥ 44px under `pointer: coarse`.
- **Keyboard**: every component documents its keys (menus and segmented: arrows; dialogs: Tab trapped, Escape;
  calendar: arrows, Page Up/Down, Home/End; sortable: arrows with announcements).
- **Names**: icon-only buttons require `label`; dialogs and sheets are named by their title; progress, switch and
  status dot have text.
- **Colour never alone**: status also has text or an icon; charts have a legend.
- **Motion**: all motion from `--dur-*` tokens, zeroed under reduced motion.
- **Forced colours**: the `a11y` layer restores borders and focus with system colours.
- **Language**: `lang` and `dir` from `core/i18n.js`; components use logical properties (`margin-inline`,
  `padding-block`, `inset-inline-start`) so a right-to-left language works.

---

## 12. Using the system

### 12.1 Import

```js
import { Page, Button, Card, Stack, Row, Amount, Chip, EmptyState } from '../ds/index.js';
```

### 12.2 A page

```js
// src/ui/views/goals.js
V.goals = () => {
  const goals = Store.plan.goals;
  const add = Button({ label: $t('Add goal'), icon: 'plus', variant: 'primary', onClick: () => goalModal() });
  const list = goals.length
    ? Stack({ gap: 2 }, ...goals.map(goal => goalRow(goal)))
    : EmptyState({
        title: $t('No goals yet'),
        text: $t('A goal sets money aside every month until you reach it.'),
        action: { label: $t('Add goal'), icon: 'plus', onClick: () => goalModal() },
      });
  return Page({
    title: $t('Goals'),
    subtitle: $t('What you are saving for.'),
    actions: add,
    layout: 'lead',
    main: [Card({ title: $t('Your goals') }, list)],
    side: [Card({ title: $t('This month') }, summary())],
  });
};
```

### 12.3 Rules for views and modals

- Do: compose components; read `Store.plan` / `Store.proj`; change data through `Actions`.
- Don't: `h('button')`, `style: '…'`, `.style.x =` (except geometry computed at run time: drag positions, chart
  sizes), class strings for look, literal colours or sizes, formatting money by hand.
- Page-only styling goes in `src/styles/pages/<page>.css` in the `pages` layer, using tokens only, and is the last
  resort: if two pages need it, it's a component or a variant.

### 12.4 Changing the look

| I want to… | Change |
|---|---|
| Change the accent (or any colour) everywhere | One word in `design/palette.json`, then `npm run palette`. |
| Fine-tune one shade | `overrides` in `design/palette.json`. |
| Use a different step for a role (say lighter borders) | That line in `tokens/semantic.css`. |
| Make the whole app denser / roomier | The five layout spacings in `tokens/semantic.css` / `density.css`. |
| Round everything more | `--radius-*` in `tokens/scale.css`. |
| Change how every page is laid out | `ui/ds/Page.js` and `styles/ds/page.css`. |
| Change every card | `--card-*` tokens in `ds/card.css`; structure in `ui/ds/Card.js`. |
| Change every primary button | `--btn-primary-*` tokens in `ds/button.css`. |
| Change phone-only spacing | `tokens/density.css`. |
| Add a dark-only tweak | `overrides.dark` in `design/palette.json`. |

---

## 13. Extending the system

### 13.1 Add a token

1. Ask whether an existing token already means this. The sets are small on purpose: prefer reuse.
2. A new colour **meaning** becomes a semantic token pointing at a palette step (never a hex), and gets a contrast
   pair in the palette test if it is text. A new raw colour goes into `design/palette.json`, never into CSS.
3. A new spacing or size uses the `rem` scale; a new step needs a reason that the existing ones can't serve.
4. Document it in section 4 of this file.
5. The guard-rail test fails on undefined tokens, so a typo can't ship.

### 13.2 Add a variant

1. Add the value to the factory's allowed list (`assertVariant`).
2. Style it in the component's CSS through `[data-variant='new']` using component tokens.
3. Add it to the catalogue page and to this file.

### 13.3 Add a component

Checklist:

- [ ] Used, or about to be used, in two or more places (otherwise it's page code).
- [ ] `src/ui/ds/Name.js` with a `@file` comment, JSDoc for options, one options object, `h()` only.
- [ ] `src/styles/ds/name.css` in `@layer ds`, `.rw-name` class, `data-*` variants, component tokens declared at the
      top of the file and set from semantic tokens.
- [ ] States: hover, focus-visible, active, disabled, plus any domain state; light and dark; desktop and phone.
- [ ] Keyboard and screen-reader behaviour written down and checked.
- [ ] Exported from `src/ui/ds/index.js`; shown in the catalogue (`#/ds`, dev only).
- [ ] Section 8 of this file updated; `AGENTS.md` "Where is…?" if it is a new area.
- [ ] `npm run check` passes; screenshot tests reviewed.

### 13.4 Deprecate

Keep the old factory as a wrapper that calls the new one, mark it `@deprecated` in JSDoc, move call sites, then
delete it. Never leave two components doing one job.

---

## 14. Guard rails and tests

| Check | Where | Fails when |
|---|---|---|
| Palette is current | `tests/unit/palette.test.js` | `palette.css` differs from what `design/palette.json` generates. |
| Palette is readable | same | A required contrast pair (section 11) fails in either theme. |
| No literal colours | `tests/unit/designTokens.test.js` | A hex, `rgb()`, `hsl()` outside `src/styles/tokens/palette.css`. |
| No literal scale values | same | A number in padding, margin, gap, radius, font-size, font-weight, z-index, shadow or transition outside `tokens/` (allow-list: 1px and 2px hairlines, SVG geometry). |
| rem, not px | same | A `px` size or spacing outside hairlines, shadows and `tokens/`. |
| Only named breakpoints | same | A `@media` width that isn't `sm`, `md`, `lg`, `xl` (in `em`). |
| Tokens exist | same | `var(--x)` names a token that isn't defined. |
| No hand-built UI in pages | same | `style:`, `h('button'` or a page's own grid in `src/ui/views/` or `src/ui/modals/`. |
| Spec and code agree | same | `DESIGN.md` front-matter colours differ from the generated palette. |
| Looks unchanged | `tests/regression/visual.ui.cjs` | A screenshot differs (pages and dialogs × light/dark × desktop 1280×800 / phone 390×844). |
| Accessible | `tests/regression/a11y.ui.cjs` | Contrast, names, focus or targets regress. |
| Fast | `npm run perf` | A redraw passes 50 ms at 4x CPU slowdown. |

The catalogue page `#/ds` exists only in `npm run dev` (removed from the build like `debug.js`). It shows every token
(swatches, scales) and every component in every state, with theme and density switches.

---

## 15. Old names → new names

### Tokens

| Old | New |
|---|---|
| `--bg` | `--color-canvas` |
| `--surface` | `--color-surface` |
| `--surface-2` | `--color-recessed` |
| `--surface-3` | `--color-sunken` |
| `--text` | `--color-text` |
| `--muted`, `--faint` | `--color-text-muted` (merged) |
| `--disabled` | `--color-text-disabled` |
| `--line` / `--line-2` | `--color-border` / `--color-border-strong` |
| `--accent` | `--color-accent` (fills, focus) · `--color-accent-text` (text) |
| `--accent-ink` | `--accent-contrast` (palette) |
| `--accent-soft` | `--color-accent-soft` |
| `--good` / `--bad` / `--warn` | `--color-good` / `--color-bad` / `--color-warn` |
| `--good-soft` / `--bad-soft` / `--warn-soft` | `--color-good-soft` / `--color-bad-soft` / `--color-warn-soft` |
| `--bad-tint` / `--warn-tint` | `--bad-2` / `--warn-2` (palette steps, calendar only) |
| `--bad-edge` / `--warn-edge` | `--bad-6` / `--warn-6` (palette steps, calendar only) |
| `--s-cash`, `--s-save`, `--s-debt`, `--s-trip`, `--s-wish` | `--chart-cash`, `--chart-save`, `--chart-debt`, `--chart-trip`, `--chart-wish` |
| `--knob` | removed: white in light, `--gray-12` in dark, inside the Switch |
| `--scrim` | `--color-scrim` |
| `--shadow` / `--shadow-lg` | `--shadow-rest` / `--shadow-float` |
| `--r` / `--r-sm` | `--radius-lg` / `--radius-md` |
| `--topbar-h` / `--minibar-h` | `--size-topbar` / `--size-minibar` |
| `--fs-*` | unchanged names; caption, small, figure-sm and headline-sm rounded to whole pixels |
| literal px spacing | `--space-*` (rem) |

`DESIGN.md` colour names map the same way (`runway-cobalt` → `--color-accent`, `slate-muted` and `slate-faint` →
`--color-text-muted`, `hairline` → `--color-border` …); its front matter is updated from the palette.

### Components

| Old | New |
|---|---|
| `btn(label, fn, 'primary sm', ic)` | `Button({ label, onClick, variant: 'primary', size: 'sm', icon })` |
| `ibtn(label, fn, cls, ic)` | `IconButton({ label, onClick, icon, variant })` |
| `chip(text, tone)` | `Chip({ text, tone })` (`acc` → `accent`) |
| `amt(n, plain)` | `Amount({ value, format })` |
| `bar(pct, cls)` / `prow(...)` | `ProgressBar({ value, tone })` / `ProgressRow({ … })` |
| `segc(opts, cur, fn)` | `Segmented({ options, value, onChange })` |
| `tile(l, v, cls, s)` | `KpiTile({ label, value, tone, sub })` |
| `card(t, sub, right, ...b)` | `Card({ title, subtitle, actions }, ...body)` |
| `row({ title, desc, right, onclick, … })` | `Row({ title, detail, amount, onOpen, … })` |
| `empty(t, text, label, fn)` | `EmptyState({ title, text, action })` |
| `page(t, sub, acts, ...b)` / `tabbedPage` / `designPage` | `Page({ title, subtitle, actions, tabs, layout, … })` |
| `.cols`, `.cols.lead`, `.settings-cols`, `.audit-grid`, `.ov-side` | `Page({ layout: 'columns' })` / `Page({ layout: 'lead' })` |
| `.rgrid`, `.lang-grid`, `.kpis` | `Grid({ columns: 'auto' })` / `Page({ layout: 'tiles' })` |
| `moreMenu(items)` / `ctxMenu` | `Menu({ trigger, items })` |
| `popover(...)` | `Popover({ anchor, content })` |
| `modal(...)` / `confirmModal(...)` | `Dialog({ … })` / `ConfirmDialog({ … })` |
| `toast(...)` | `Toast({ … })` |
| `tabRow(...)` | `Tabs({ … })` |
| `listToolbar(...)` | `Toolbar({ … })` |
| `dataTable(...)` | `DataTable({ … })` |
| `moneyInp(...)` / `monthField(...)` | `MoneyInput({ … })` / `MonthPicker({ … })` |
| `sortable` / `grip` | `SortableList({ … })` |
| inline `style: 'margin-top:8px'` | `Stack({ gap: 2 })` |
| `.acts` | `Cluster({ gap: 2 })` |
| `.sp` | `Spacer()` |
