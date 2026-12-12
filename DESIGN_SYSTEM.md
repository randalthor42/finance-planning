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
  ds/                      one component per file: Page.jsx, Stack.jsx, Button.jsx, Card.jsx … and index.js
  components/              domain components (monthEquation, calendar, charts, designGrid …)
  views/, modals/          pages and editing windows (.jsx): compose ds/ and components/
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
| Component | `src/ui/ds/Button.jsx` | Builds the element, sets ARIA, wires events, validates variants. |
| Styles | `src/styles/ds/button.css` | Reads tokens, defines variants through `[data-*]` selectors, states. |

The component decides **structure and behaviour**; the CSS decides **look**. Neither knows about money.

### 2.5 How a component uses tokens

Only through its CSS. The JavaScript never holds a colour or a size: it writes which variant or step it wants as an
attribute, and the component's CSS turns that into tokens.

```jsx
// src/ui/ds/Button.jsx: structure and behaviour
export function Button({ label, onClick, variant = 'default', size = 'md', icon }) {
  assertVariant('Button', variant, VARIANTS);
  return (
    <button type="button" class="rw-btn" data-variant={variant} data-size={size} onclick={onClick}>
      {icon ? <Icon name={icon} /> : null}
      {label}
    </button>
  );
}
```

```css
/* src/styles/ds/button.css: the look, from tokens */
@layer ds {
  .rw-btn {
    --btn-h: var(--size-control);
    --btn-pad-x: var(--space-3);
    --btn-bg: var(--color-surface);
    --btn-fg: var(--color-text);
    height: var(--btn-h);
    padding: 0 var(--btn-pad-x);
    background: var(--btn-bg);
    color: var(--btn-fg);
    border: var(--border-strong);
    border-radius: var(--radius-md);
  }
  .rw-btn[data-variant='primary'] {
    --btn-bg: var(--color-accent);
    --btn-fg: var(--accent-contrast);
  }
  .rw-btn[data-size='sm'] {
    --btn-h: var(--size-control-sm);
    --btn-pad-x: var(--space-2);
  }
}
```

Layout primitives work the same way: `<Stack gap={2}>` renders `<div class="rw-stack" data-gap="2">`, and
`ds/layout.css` maps each `data-gap` to `--space-2`.

The two exceptions are values that only exist at run time: geometry computed by code (a card being dragged, a
progress bar's width) is set with `element.style`, and charts read their colours once per render with
`getComputedStyle`, so they still follow the palette.

How small the common jobs are:

| Job | Work |
|---|---|
| Put a button on a page | One line: `<Button label={$t('Add trip')} icon="plus" variant="primary" onClick={addTrip} />`. Phone size, focus, dark mode and disabled come with it. |
| Add a variant everywhere (say `success`) | One word in the component's `VARIANTS`, one CSS rule setting its tokens, one line in this file. |
| Change every button | One component token: `.rw-btn { --btn-radius: var(--radius-lg); }`. |
| Change a colour everywhere | One word in `design/palette.json`. |

### 2.6 How a value flows


```
palette.json "accent": "indigo" ─► --accent-9 (palette) ─► --color-accent (semantic) ─► --btn-primary-bg (component) ─► .rw-btn[data-variant=primary]
```

Change `"accent"` in `palette.json` → every accent shade changes, light and dark. Change `--color-accent` → everything
that means "action / you are here" uses another step. Change `--btn-primary-bg` → only primary buttons change.

### 2.7 Writing UI: JSX

Views, modals and components are written in **JSX**, in `.jsx` files. JSX is only a way of writing: esbuild (already
part of Vite) turns every tag into a call to our own `h()` when the app is built, so the shipped file contains the
same plain DOM calls as hand-written code. There is no React, no virtual DOM, no new dependency and no runtime cost.

```jsx
<Card title={trip.name}><Amount value={trip.cost} /></Card>
```

is built into:

```js
h(Card, { title: trip.name }, h(Amount, { value: trip.cost }));
```

| Rule | Detail |
|---|---|
| Factory | `h` from `src/ui/dom.js`. A tag name creates an element; a function is called as a component with `{ ...props, children }`. |
| Components | PascalCase functions taking one props object (with `children`), returning an element. |
| Text | Children that are strings become text nodes (the same as `textContent`). Never `innerHTML`; `$t()` as always. |
| Attributes | DOM names, as `h()` takes them today: `class`, `onclick`, `aria-label`, `data-*`. |
| Where | `.jsx` for UI (`src/ui/`); everything else (`core`, `models`, `logic`, `services`, `state`) stays `.js`. Views move to `.jsx` one at a time. |
| Tooling | `vite.config.js`: `esbuild: { jsx: 'transform', jsxFactory: 'h', jsxFragment: 'Fragment' }`; ESLint parses JSX; the `$t()` collector in `vite.config.js` also reads `.jsx` files (otherwise texts would be missed by translators). |

The API tables in section 8 list each component's props; in a view they are written as JSX attributes
(`Button({ label, variant })` in a table means `<Button label={…} variant={…} />`).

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
| Component | PascalCase, in a `.jsx` file | `<Button />`, `<Card />`, `<Row />` |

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

Two colours are the same in every theme, outside the 19: `--color-white` and `--color-black` (a QR code's light and
dark modules, a camera picture's letterbox, text on an avatar coloured from a name).

What was removed and why: `--faint` (indistinguishable from `--muted`), the four calendar tint and edge colours
(now `--bad-2`, `--bad-6`, `--warn-2`, `--warn-6`), `--knob` (white / gray-12), `--accent-ink` (now
`--accent-contrast` from the palette), and the series colours (now `--chart-*` from the palette).

**Colour rules** (from `DESIGN.md`): one accent; good/bad/warn mean money status only; chart colours only in charts
and the calendar; quieter means a quieter colour, never opacity.

### 4.3 Space

One scale, in `rem`, numbered in order of size as in Bootstrap (`--space-0` … `--space-9`). The values are ours:
Bootstrap has no 12px step, which Runway uses a lot. `--space-half` is for hairline gaps only.

| Token | rem | px | Typical use |
|---|---|---|---|
| `--space-0` | 0 | 0 | |
| `--space-half` | 0.125rem | 2 | Segmented track, tiny optical gaps |
| `--space-1` | 0.25rem | 4 | Label to control, chip contents |
| `--space-2` | 0.5rem | 8 | Icon to label, between buttons, row padding |
| `--space-3` | 0.75rem | 12 | Default gap inside a card, between fields |
| `--space-4` | 1rem | 16 | Card padding, between cards |
| `--space-5` | 1.5rem | 24 | Page padding, between page sections |
| `--space-6` | 2rem | 32 | Page padding on wide screens, empty states |
| `--space-7` | 3rem | 48 | Large empty states, welcome page |
| `--space-8` | 4rem | 64 | Lock screen, welcome page |
| `--space-9` | 5rem | 80 | Bottom room above the phone home bar for floating buttons |

That replaces 26 different values (1, 2, 3, 5, 6, 7, 9, 10, 11, 13, 14, 15, 18, 22, 26 px …). The two most used odd
values move as follows: **6px → 4 or 8**, **10px → 8 or 12**, chosen per place with before/after screenshots.

**Layout spacing** (the only named spacings; everything else uses the scale directly):

| Token | Desktop | Phone ≤ 56.25em (900px) | Use |
|---|---|---|---|
| `--space-page-x` | `--space-6` (32) [28] | `--space-3` (12) | Main area, left and right. |
| `--space-page-y` | `--space-5` (24) [26] | `--space-4` (16) | Main area, top and bottom. |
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
| `--size-switch-w`, `--size-switch-h` | 2.25rem × 1.25rem | 36 × 20 | Switch track. |
| `--size-sidebar` | 14.75rem | 236 | Desktop sidebar. |
| `--size-topbar` | `calc(var(--size-hit) + var(--space-3) + 1px)` | 57 | Phone top bar (button, padding, hairline). |
| `--size-minibar` | 2.875rem | 46 | Phone month bar under the top bar. |
| `--size-dialog` | 33.75rem | 540 | Dialog. |
| `--size-dialog-wide` | 45rem | 720 | Wide dialog. |
| `--size-content` | `clamp(73.75rem, 88vw, 92.5rem)` | 1180–1480 | Main content width on desktop. |
| `--size-prose` | 42rem | 672 | Line length of running text (`Prose`: legal pages, long explanations). Added with `Prose` (Phase 6). |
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
| `--z-top` | 3000 | Skip link, the iOS status-bar strip: above everything, the lock screen too. |

A level between two tokens is a `calc()` of the nearer one, with a comment: the phone drawer is
`calc(var(--z-overlay) + 1)`, above its scrim.

### 4.9 Motion

| Token | Value | Use |
|---|---|---|
| `--dur-fast` | 0.15s | Hover, colour, switch. |
| `--dur-base` | 0.2s | Popovers, tabs, cards moving. |
| `--dur-slow` | 0.25s | Sheets, drawers. |
| `--dur-pulse` | 1.2s | Figure-changed pulse, spinners. |
| `--ease` | `cubic-bezier(0.2, 0, 0, 1)` | Everything. |

Under `prefers-reduced-motion: reduce`, every `--dur-*` becomes `0.01ms` once, in `density.css`. What must not move
at all (sliding panels, spinners, the pulse) is stopped in one block in `a11y.css`, the last layer.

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
| Edit or create a record | `Dialog` | Centred, `--size-dialog`. | Bottom sheet sized to the form (a short one as tall as it needs, a long one nearly full height), sticky footer, safe areas. |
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

Modelled on how established systems lay out pages: a **thin page frame** (as Shopify Polaris's `Page`) and a **few
layout primitives that adapt to their own width** (as Every Layout's Stack, Cluster, Sidebar, Switcher and Grid). The
same primitives are used at page level and inside cards; there is no separate page-layout language, no page
templates, and no per-page grid.

### 7.1 Page

`Page` is the frame of one screen and nothing more. Its children are the screen, in reading order.

```jsx
<Page title={$t('Overview')} subtitle={$t('Where your money stands.')} actions={<AddButton />} tabs={…}>
  …children
</Page>
```

| Prop | Does |
|---|---|
| `title`, `subtitle` | The heading (Headline role, muted subtitle). |
| `actions` | Buttons at the top right; on phones they wrap under the title. |
| `tabs` | Page-level `Tabs` under the title; on phones they come before the actions. |

What `Page` owns, so no view repeats it: the content width (`--size-content`), page padding (`--space-page-x/y`),
safe areas on phones, the gap between its children (`--space-section`), and skipping layout of content below the fold
(`content-visibility: auto`). What it does **not** own: how children are arranged. That is the primitives' job.

Until the shell moves (migration Phase 6), `main` and `main .card` still own the width, padding, safe areas and
`content-visibility`, and `Page` returns its head (`.rw-page__head`, `__title`, `__subtitle`, `__actions`) and its
children without a wrapper. The old `page()` and `tabbedPage()` helpers call it.

Every view returns exactly one `Page`.

### 7.2 Layout primitives

Six components arrange everything, on a page or inside a card. Gaps are spacing steps (`gap={3}` → `--space-3`).

| Primitive | Arranges | Props | Phone / narrow |
|---|---|---|---|
| `Stack` | Under each other. | `gap` (default 3), `align` | Same. |
| `Inline` | Side by side, wrapping (buttons, chips, filters). | `gap` (default 2), `justify: start · center · end · between`, `align`, `wrap` | Wraps. |
| `Split` | A wide part beside a narrow one. Exactly two children. | `side: 'end' · 'start'` (default end), `sideWidth` (default 20rem), `gap` (default 4) | Stacks when it has less than about 40rem, wherever it is. `sideFirst` puts the narrow part on top when stacked. |
| `Columns` | Two or three columns that each fill from the top, so a short card never leaves a hole next to a tall one. | `count` (default 2), `gap` (default 4) | One column below about 40rem. |
| `Grid` | Equal tiles that fit the width. | `min` (default 9.375rem / 150px), `gap` (default 3) | Fewer per row, automatically. |
| `Spacer` | Pushes what follows to the end of an `Inline`. | | |

The width-based behaviour uses intrinsic sizing (`flex-basis` with `flex-wrap`, CSS `columns`, `minmax`), not screen
breakpoints, so `Split` behaves the same as a page layout on a phone and inside a narrow card on a desktop.

Arrangeable pages use `DesignGrid` as the child of `Page` instead of a `Split` or `Columns`; it brings the
Design-mode switch with it.

### 7.3 A full page

```jsx
// src/ui/views/overview.jsx
V.overview = () => (
  <Page title={$t('Overview')} actions={<AddButton />}>
    <KpiTiles />
    <Split>
      <Stack>
        <CurrentMonthCard />
        <NextToPayCard />
        <CashChartCard />
      </Stack>
      <Stack>
        <GoalsCard />
        <InsightsCard />
      </Stack>
    </Split>
  </Page>
);
```

Common shapes, built from the same pieces:

| Shape | Children of `Page` | Pages |
|---|---|---|
| List | `<Toolbar />`, then a `<Card>` with the list or `DataTable` | Income and bills, Subscriptions, Transactions |
| Dashboard | `<Grid>` of tiles, then a `<Split>` | Overview, Forecast, Review |
| Settings | `<Columns>` of cards (tabs on `Page`) | Settings, Tools, Language |
| Full | one component | Calendar, My calendar, Simulation |
| Arrangeable | `<DesignGrid>` | Overview and other arrangeable pages |

Overlays are never children of `Page`: `Dialog`, `Sheet`, `Menu`, `Popover` and `Toast` open on top of it, from an
event handler.

### 7.4 Spacing without spacing classes

There are **no utility classes** such as `mt-3`, `p-2` or `gap-5`. Spacing comes from three places only:

1. a component's own CSS (card padding, row height, button padding);
2. the `gap` of a layout primitive (`<Stack gap={2}>`);
3. `Page`'s rhythm between its children.

Why: Runway builds its interface in JavaScript, where a component prop is as short as a class and is checked; a
change in one place reaches every page; and a test can forbid spacing in page code, which keeps spacing from
drifting. If the migration shows one-off cases that no primitive covers, `gap-*`, `mt-*` and `mb-*` can be added
later, generated from the spacing tokens, in a few minutes. Starting without them is the reversible choice.

### 7.5 Keeping pages readable

1. **Name the pieces.** A view is a short list of named parts; each card is its own component (`<NextToPayCard />`)
   defined in the same file or under `views/<page>/`.
2. **At most three levels of nesting** in one component (for example `Page` › `Split` › `Stack`). Deeper becomes a
   named component.
3. **Defaults do the work.** Leave out props that use the default: `<Button label={…} onClick={…} />` is a normal
   button, `<Stack>` has the standard gap.
4. **Order of a view file**: imports, data (from `Store`), small components, the view last.
5. **No logic in markup.** Sorting, filtering and money maths happen before the JSX (or in `logic/`); the markup only
   arranges results. No nested ternaries.

---

## 8. Components

Every component:

- is a PascalCase component in `src/ui/ds/*.jsx`, takes **one props object** (content as `children`), returns an element;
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
  Button({ label, onClick, variant = 'default', size = 'md', danger, icon, disabled, pressed, type = 'button', attrs })
  ```
- **Variants**

  | `variant` | Look | Use |
  |---|---|---|
  | `default` | Surface fill, strong border, text colour. | Most actions. |
  | `primary` | Accent fill, on-accent text. | The one main action of an area. At most one per card, dialog or page head. |
  | `ghost` | No fill, no border, muted text. | Secondary actions in card heads, footers, toolbars. |

  `danger` (a flag, not a variant, so a ghost button can be one too) writes the text in the bad colour: Delete,
  reset; always behind `ConfirmDialog` when it can't be undone. A `link` variant, `lg` size, `iconEnd` and `data-busy`
  are added with the first screen that needs them.

- **Sizes**: `md` (padding `var(--space-2) var(--space-3)`), `sm` (`var(--space-1) var(--space-2)`, `--fs-small`).
  The height comes from the padding and the line height (36px and 30px today). Under `pointer: coarse` every size is
  ≥ 44px (`a11y.css`).
- **States**: hover (`--color-recessed`; primary uses `--accent-10`), `:focus-visible` (focus ring), `:active`,
  `aria-pressed="true"` (accent-soft fill, accent text), `:disabled` (disabled text; primary becomes sunken fill —
  never opacity), `data-busy` (spinner replaces icon, keeps width).
- **Tokens** (`src/styles/ds/button.css`): `--btn-pad-y`, `--btn-pad-x`, `--btn-gap`, `--btn-radius`, `--btn-fw`,
  `--btn-bg`, `--btn-bg-hover`, `--btn-fg`, `--btn-border`; each variant sets these, and nothing else.
- **Use**: verbs ("Save", "Add bill"). **Don't**: two primaries side by side; build a button with `h('button')`.
- **Today**: `btn(label, fn, 'primary sm', icon)` and `.btn` classes.

### 8.3 IconButton

- **API**: `IconButton({ label, icon, onClick, variant = 'ghost', size = 'md', danger, pressed, attrs })`. `label` is
  required: it becomes `aria-label` and the tooltip.
- **Look**: square, padding `--space-2` on every side, icon centred (`.rw-btn.rw-iconbtn`).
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

- **API**: `Amount({ value, format = 'plain' | 'signed', tone = 'none' | 'auto' })`. Size comes from the text role
  around it (`.rw-t-figure`).
- **Behaviour**: formats with `money()` / `signed()` from `core/format.js`. `tone: 'auto'` writes money coming in
  (above zero) in the good colour, only where the sign carries meaning; a negative keeps the text colour, its minus
  says "out". In a row it is semibold, tabular and right-aligned (the row's rule).
- **Use**: amounts in rows, tiles, tables. **Don't**: format money in a view; colour every positive number green.
- **Today**: `amt(n, plain)`, `.amt`.

### 8.6 ProgressBar

- **API**: `ProgressBar({ value, max = 100, tone = 'accent', label, min })` → with a `label`, `role="progressbar"`
  with `aria-valuenow/min/max`; without one it is decoration beside a figure that says the same. `min` is the
  smallest width drawn, in percent (category bars show 2% for a tiny share).
- **Tones**: `accent`, `good`, `warn`, `bad`.
- **Tokens**: `--progress-h` (`--size-dot`), `--progress-track` (`--color-sunken`), `--progress-radius` (pill).
- **Variant** `ProgressRow({ name, right, value, max, tone, onClick })`: name and figure above the bar (goal and
  budget lists); `.rw-progress-row__top`.
- **Today**: `bar(pct)`, `prow(...)`.

### 8.7 StatusDot

- **API**: `StatusDot({ tone = 'good' | 'warn' | 'bad', label })`. A 7px circle; `label` is read aloud when no text
  beside it says the same (colour never carries meaning alone).
- **Use**: the save state at the foot of the menu. (The sync state is an icon button whose icon takes the tone.)

### 8.8 Switch

- **API**: `Switch({ label, checked, onChange, disabled, ariaLabel, input, title })` → `<label class="rw-switch">` +
  `<input type="checkbox" role="switch">`. `input` takes a checkbox the caller keeps (with its own listeners).
- **Look**: `--size-switch-w` × `--size-switch-h` pill; off = strong border colour, on = accent; knob slides in
  `--dur-fast`.
- **Use**: settings that apply at once ("In plan"). **Don't**: use for an action ("Delete"), or inside a form that
  has a Save button when a checkbox is clearer.
- **Today**: `.switch`, `toggle` field.

### 8.9 Checkbox and Tick

- **API**: `Checkbox({ label, checked, onChange, disabled })`; `Tick({ checked, onChange, label })` is the "paid"
  tick in money rows (label is read aloud: "Mark Rent as paid").
- **Look**: the browser's own box, ticked in the good colour (`accent-color`), 22px (26px on touch, `a11y.css`). A
  paid row's tick turns muted (paid lines step back, never struck through). A round tick of our own is a later
  change, with screenshots.

### 8.10 Segmented

One choice among 2–5 short options.

- **API**: `Segmented({ options: [{ value, label, title }], value, onChange, label })` → a `group` of buttons, the
  chosen one `aria-pressed="true"`; Tab reaches each. (A `radiogroup` with arrow keys would change how every form is
  read and tested; it is a later step.)
- **Look**: recessed track with `--space-half` padding [3px]; selected segment surface + whisper shadow.
- **Phone**: wraps to two lines rather than scrolling. More than 5 options → `Select`.
- **Today**: `segc(opts, current, fn)`, `seg` field, `.seg`.

### 8.11 Text inputs

`TextInput`, `NumberInput`, `PasswordInput`, `TextArea`, `DateInput`, `TimeInput`.

- **API**: `TextInput({ value, onInput, onChange, placeholder, type, invalid, disabled, autocomplete, inputmode,
  maxlength, attrs })`; `PasswordInput`, `NumberInput({ min, max, step })`, `TextArea({ rows })`, `TimeInput`. Days
  are picked with `MonthPicker` (`day`), so there is no `DateInput`.
- **Look**: surface fill, strong border, `--radius-md`, padding `--space-2`; hover border muted; focus ring;
  `aria-invalid="true"` → bad border; placeholder in the muted text colour (AA).
- **Phone**: 16px text, height ≥ 44px.
- **Use** inside `Field` for a label and hint. **Don't** use placeholder as the label.
- **Today**: `.inp`, `fieldEl` text, num, pass, area, date, time branches.

### 8.12 MoneyInput

- **API**: `MoneyInput({ value, onChange, allowNegative = false, blank = false, placeholder, label })`. Writes the
  number in the plan's format as it is typed (grouping, the decimal mark), keeps the cursor in place, adds up `12+8`,
  reports a number (or `null` when `blank` and empty); `inputmode="decimal"`, tabular digits. The element has
  `setNum(n)` for a value set from outside. A currency prefix is a later change, with screenshots.
- **Today**: `moneyInp`.

### 8.13 Select

- **API**: `Select({ options: [{ value, label }], value, onChange, label, disabled })`. Native `<select>` (best on
  phones), in the input's look. The toolbar pills keep their own style until the Toolbar moves (Phase 5).

### 8.14 MonthPicker

- **API**: `MonthPicker({ value, onChange, empty, size = 'md' | 'sm', day, min })`. A field-like button with the month
  (or the day) and a calendar icon; it opens a year of months, or a month of days, in a pop-up. `empty` names "no
  value" and allows clearing; `min` is the first day that may be picked. The element has `setValue(v)`. Previous /
  next arrows and a `Sheet` on phones come with `Popover` and `Sheet` (Phase 5).
- **Today**: `monthField`, `pickers.js`.

### 8.15 Field

Wraps any control with its label, hint and error.

- **Anatomy**: label (caption, semibold, muted) · control · hint (caption, faint) · error (small, bad).
- **API**: `<Field label hint error span="full" | "half" group>{control}</Field>`. The label wraps the control (so it
  names it and a click reaches it); `group` makes it a `div` for a control made of several (Segmented, MonthPicker,
  Switch). Connects `aria-describedby` (hint, error) and `aria-invalid` on an input, select or textarea.
- **Phone**: `half` fields stack under `sm`.
- **Today**: `.fld`, `.fld-l`, `.fld-h`, `.half`.

### 8.16 Form and FormSection

- **API**: `<Form columns={2} as="form">…fields</Form>` (`as="div"` for a group of fields inside another form; a real
  form is `novalidate`: its own checks say what is wrong in words); `FormSection({ title })` is the uppercase label
  with a hairline above it that divides a long form; `FormError()` is the error line (`role="alert"`, soft bad fill,
  hidden while empty).
- `formModal({ title, fields, values, onSave, onDelete … })` stays the high-level helper: it builds `Dialog` + `Form` +
  `Field`s from the same field descriptions (14 types: text, num, money, pass, area, date, time, month, select, seg,
  toggle, lines, sec, custom).
- **Today**: `formModal`; modals that build their own form use the classes `rw-form`, `rw-form__section`,
  `rw-form__error` until they move (Phase 7).

### 8.17 Card

The container for one answer.

- **Anatomy**: `section.rw-card` › `header.rw-card__head` (a `div` with the `h2` title and the subtitle, then the
  actions) › body.
- **API**:
  ```js
  <Card title subtitle actions tone="default" id attrs class>…children</Card>
  ```
- **Variants**: `tone: 'off'` (switched off: recessed fill, muted text, greyed charts). A footer and `padding: 'none'`
  come with the first screen that needs them.
- **Tokens**: `--card-bg` (`--color-surface`), `--card-border` (`--border`), `--card-radius` (`--radius-lg`),
  `--card-shadow` (`--shadow-rest`), `--card-pad` (`--space-card`), `--card-head-gap` (`--space-3`).
- **Behaviour**: long pages skip layout of cards below the fold (`main .rw-card`: `content-visibility: auto`).
- **Today**: `card(title, sub, right, ...body)`.

### 8.18 KpiTile

Instrument readout at the top of a page.

- **API**: `KpiTile({ label, value, tone, sub })`, tone `none | good | bad | warn | muted`; `Tile` is the same figure
  small, inside a card (`.rw-tiles`). Tiles go in a `<Grid>` (or the page's `.kpis` row).
- **Look**: card styling, `--space-card` padding, caption label, Figure value (coloured only with meaning), caption
  sub-line.
- **Today**: `tile(l, v, cls, s)`.

### 8.19 Row (MoneyRow)

One money line per row.

- **Anatomy**: leading (icon, monogram, `Grip` or `Tick`) · body: title (medium weight, cut with an ellipsis) + chips,
  detail (caption) · trailing (`Amount`, buttons) · optional delete button (`.rw-row__delete`).
- **API**:
  ```js
  Row({ title, detail, leading, chips, trailing, extra, onOpen, onDelete, class, attrs })
  ```
- **States**: `onOpen` → the title is a real button (`.row-go`) whose click area covers the row, recessed hover,
  Delete on it calls `onDelete`; a page's state words stay classes until the views move (Phase 7): `done` (title
  muted, never struck through), `off` (switched off, by colour), `wrap`.
- **Tokens**: `--row-pad-y` (`--space-row`), `--row-pad-x` (`--space-2`), `--row-gap` (`--space-2`), `--row-divider`
  (`--color-border`).
- **Phone**: the delete button is always visible (with a mouse it shows on hover and focus); its tap area is 44px.
- **Today**: `row({ title, desc, right, onclick, cls, left, chips, extra, del, menu })`.

### 8.20 List and ListGroup

- **API**: `<List>…rows</List>` (`.rw-list`: no hairline above its first row);
  `ListGroup({ title, trailing, count, allDone, open, onToggle, attrs })` is the title over a group of rows, small
  capitals with a total on the right. With `onToggle` it is a button that folds the group (`aria-expanded`, an arrow,
  `data-fold`) and `count` is a quiet "3 of 5 paid" that turns green (`allDone`) when every tickable line is ticked.
  The title goes before the rows it names; it does not wrap them.

### 8.21 EmptyState

- **API**: `EmptyState({ title, text, action: { label, onClick, icon } })`.
- **Look**: centred, title in text colour, explanation muted, one primary button.
- **Rule**: always say what goes here and how to add the first one.
- **Today**: `empty(title, text, label, fn)`.

### 8.22 Note

Inline message in a card or form.

- **API**: `Note({ tone = 'info', icon, text, actions, class })`, tones `neutral | info | good | warn | bad`.
- **Tones**: `neutral` and `info` (recessed; info with an accent icon), `good`, `warn`, `bad` (soft fill, strong icon,
  text in the tone's colour).
- **Use**: "This month isn't checked yet", import warnings. **Don't**: use a note for an error that blocks a form
  (that is `Field` error / `FormError`).
- **Today**: notes still built with `h()` take `noteClass('warn …')` (`rw-note` with `data-tone`).

### 8.23 Tabs

- **API**: `Tabs({ label, items: [{ id, label }], value, onChange, level = 'page' | 'menu' })`. Every tab row of the
  app is a row of pages, each with its own address (`#/settings/calendar`): a `nav` named by `label`, the chosen tab
  `aria-current="page"`, Back returns to the one before. `level: 'menu'` is the row of a menu item's pages, above the
  page title and a step larger. Section tabs that switch content in place (`role="tablist"`) come with the first
  screen that needs them.
- **Look**: muted text, current tab in the accent's text colour with an accent underline; a row that overflows
  scrolls sideways and fades on the side that has more (`data-more`).
- **Today**: `tabRow({ label, tabs, current, go, top })`.

### 8.24 Toolbar (search, filter, sort)

- **API**: the controls are `Toolbar` (the line), `ToolbarSearch({ value, label, onInput })`,
  `ToolbarButton({ icon, menu, active, onClick })` (the order, a filter that opens its choices),
  `ToolbarSelect({ label, value, options, onChange })` and `ToolbarCount({ text, onClear })`. What the rows are is
  `applyQuery` in `logic/listQuery.js` (pure); `listToolbar({ id, query, fields, result, filters, sorts })` keeps a
  list's state and draws it with these.
- **Anatomy**: pill search (widens on focus), pill filter buttons and selects, sort button, the count pushed right,
  "Clear".
- **Phone**: the line wraps; every control is 44px to tap.
- **Today**: `listToolbar`.

### 8.25 DataTable

- **API**: `DataTable({ rows, columns: [{ label, cell, value, align: 'left', cellProps }], sort, onSort, rowProps,
  foot, maxHeight, more })`. Columns with `value` sort on click (`aria-sort`); amounts right-aligned and tabular;
  `more: { shown, total, step, onMore }` adds "Show 200 more" under a long table. `dataTable({ id, … , pageSize })`
  keeps the sort and the rows shown per table (UI.sort, UI.tableLimit).
- **Look**: hairline rules, label-style header that sticks while the table scrolls in its box. A row's state words
  (`click`, `dim`, `neg`, `tight`, `sel`) stay classes until the views move.
- **Phone**: the table scrolls inside its card.
- **Today**: `dataTable`.

### 8.26 Legend

- **API**: `Legend({ items: [{ label, color, swatch, on, onToggle, fixed }], trailing, class })`: a swatch per series
  (`color` is a custom property such as `--s-cash`; `swatch` a class that draws its own, a line or a band) and a label.
  An item with `onToggle` is an on/off button (`aria-pressed`; off is struck through, readable); `fixed` is the series
  a chart always shows. A legend with no button is quiet caption text (`data-static`). Charts always show one (colour
  never carries meaning alone).

### 8.27 Menu

- **API**: `ctxMenu(event, items)` opens `Menu({ items: [[label, onClick, 'danger' | 'on'] | '-' | 'Section title'] })`.
- **Behaviour**: `role="menu"`, items `role="menuitem"`; at the pointer, or under the button from the keyboard (focus
  on the first item); Escape and a press outside close it; nothing behind it scrolls while it is open. Phone (touch,
  up to 56.25em): an action sheet, full-width 44px rows rising from the bottom over the dimmed page; a tap on the page
  only closes it.
- **Look**: a `Popover` panel; `danger` items in the bad colour, the current choice bold in the accent's text colour.
- **Today**: `ctxMenu` (`components/popover.js`), `moreMenu`, `addMenu.js`.

### 8.28 Popover

- **API**: `popover(anchor, label, setup)`: one panel at a time (`POP`, `closePop()`), under its anchor (above when
  there is no room), kept on screen, closed by a press outside and by Escape; it removes its listeners on close and
  stops the page behind it from scrolling. Arrow-key focus and the native `popover` attribute come later.
- **Look**: surface, strong border, `--radius-lg`, `--shadow-float`, `--z-toast`; `.rw-popover__title` for its head.
- **Today**: `popover`, `closePop` (`components/popover.js`).

### 8.29 Dialog and ConfirmDialog

- **Anatomy**: scrim › `dialog.rw-dialog` › head (grab bar on phones, title, close) › scrolling body › error line ›
  footer (a `span.sp` spacer, secondary, primary).
- **API**:
  ```js
  openDialog({ title, body, foot, size = 'md' | 'wide' | 'narrow', place = 'bottom' | 'top', guard, onClose, err })
  confirmDialog({ title, text, confirmLabel, onConfirm, tone = 'danger' | 'primary' })
  Dialog({ title, titleId, size, place, body, footer, error, onClose })   // the element alone
  ```
- **Behaviour**: native `<dialog>` (`showModal`: focus moves in and stays, Escape closes), named by its title; Escape,
  the close button, a click on the scrim and Back close it (`overlayHistory.js`); with `guard()` true (changes not
  saved) each of them asks first.
- **Look**: surface, `--radius-xl`, `--shadow-float`, `--size-dialog` / `--size-dialog-wide` / 400px narrow, footer
  with a hairline above.
- **Phone** (up to 56.25em): a bottom sheet that sizes itself to the form: a short one (log a spend, a confirmation)
  is as tall as its content, a long one (bill, loan, trip, goal, account) opens nearly full height with a strip of
  the page left above it (`--space-7`). It rises in, the footer stays clear of the home bar, one or two buttons share
  the width. A swipe down on its head closes it, or asks first when there are changes. `place: 'top'` docks it at the
  top instead (search: the keyboard is at the bottom and the results grow downwards). Keeping the footer above the
  on-screen keyboard needs the viewport's `interactive-widget`, which comes with the app shell (Phase 6).
- **Today**: `modal`, `confirmModal` (`components/modal.js`).

### 8.30 Sheet

Bottom sheet for phones.

- **API**: `showSheet({ owner, label, state = 'peek' | 'full', render, onState, onSwipe, returnFocus })`, `setSheet`,
  `closeSheet`; `sheetFollow` / `sheetRelease` let a finger pull it up from outside.
- **Behaviour**: grab bar, drag to resize or close (`core/gesture.js`), sideways swipe handed to the owner, scrim,
  Back and Escape close, Tab stays inside; it closes when its owner leaves the page.
- **Look**: surface, top corners `--radius-xl`, `--shadow-float`, `--z-modal`, `--dur-slow` glide. What it shows is
  its owner's (the calendar's day: `calendar.css`).
- **Today**: `components/sheet.js` (the calendar).

### 8.31 Toast

- **API**: `Toast({ text, tone = 'good' | 'accent' | 'bad', action: { label, onClick }, onDismiss })`;
  `toast(text, { kind: 'undo' | 'bad', undo })` shows one in the `#toasts` region (at most four), with Undo when asked.
- **Look**: surface, a 4px left border in the tone colour, an icon to match, `--shadow-float`, rises in over
  `--dur-base`.
- **Behaviour**: `role="status"` (a failure `role="alert"`); its countdown pauses while hovered or focused.
- **Phone**: above the home bar.
- **Today**: `toast`.

### 8.32 SortableList

- **API**: `Grip()` is the handle; `sortable(box, selector, onMove, name)` makes the rows in `box` sortable;
  `SortableList({ name, selector, onMove })` is a box that already is; `moveIn(list, from, to)`. Drag with a mouse, a
  finger or a pen (the dragged row lifts and follows; the others make room), or move with the arrow keys on the grip.
  A live announcement of the new place comes later.
- **Today**: `sortable`, `grip`, `moveIn` (`components/sortable.js`).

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
- Not built yet: no screen waits long enough today to show one ("Preparing the codes…" in a QR transfer is the only
  loading text, and it lasts a moment). They come with the first that does.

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
| `AppFooter` | The foot of the sidebar on desktop and of the phone menu: links to Privacy, Terms, Licences and "Privacy choices", and the version. Small caption text, muted; links are real `<a href="#/privacy">` addresses. |

The shell's header is `TopBar` (phone) and the head of `Sidebar` (desktop); its menu is the sidebar's `NavGroup`s
(the `Drawer` on phones); its footer is `AppFooter`. Menus of actions are `Menu` (§8.27).

### 8.36 Legal pages and consent

Runway keeps the person's data on their device and uses no cookies, analytics or advertising. Legal pages and a
consent step are still needed: to say so plainly (privacy policy, terms), to credit the bundled libraries
(licences), and to ask before anything reaches a third party, which today is only Google, when Drive sync is turned
on. The system supports these with four pieces; what the texts say is for the owner (and a lawyer) to decide.

| Component | Purpose |
|---|---|
| `LegalPage` | A `Page` for long text: `Prose` content, a "Last updated" date under the title, an optional table of contents (`Tabs` level `section` or a list of anchors) for long policies. Its own address (`#/privacy`, `#/terms`, `#/licences`), reachable from `AppFooter`, Settings and the welcome screen, and before a plan exists. |
| `Prose` | Typography for running text: headings (`h2`, `h3`) on the text roles, paragraphs at a readable measure (`--size-prose`, about 42rem), lists, definition lists for "what we store / why / for how long", tables through `DataTable` styles, links underlined. No other component styles long text. |
| `Banner` | A strip at the top of a page or the bottom of the screen for a message that concerns the whole app (offline, an update ready, a consent question). Tones as `Note`; actions as `Button`s; dismissible. On phones it sits above the safe area. |
| `ConsentBanner` | A `Banner` that asks before a third party is reached. "Accept" and "Decline" are buttons of the same size and weight (no pre-ticked choice, no dark pattern); "Choose" opens a `Dialog` with one `Switch` per purpose and its explanation. The answer is a browser preference (like the theme), not plan data, with the date it was given; "Privacy choices" in `AppFooter` and Settings opens the same dialog to change it. Nothing it guards loads before the answer. |

Rules: legal text is in `$t()` like every text, so it is translated; a policy page works offline and before a plan
exists; consent is asked at the moment it matters (turning Drive sync on), not as a wall on first start, unless a
later feature needs it there.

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
- Every view returns one `Page`; its children, arranged with `Stack`, `Inline`, `Split`, `Columns` and `Grid`, are the
  screen in reading order (section 7).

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
import { Page, Split, Stack, Button, Card, Row, EmptyState } from '../ds/index.js';
```

### 12.2 A page

```jsx
// src/ui/views/goals.jsx
const AddGoalButton = () => (
  <Button label={$t('Add goal')} icon="plus" variant="primary" onClick={() => goalModal()} />
);

const GoalsCard = ({ goals }) => (
  <Card title={$t('Your goals')}>
    {goals.length ? (
      <Stack gap={2}>{goals.map(goal => <GoalRow goal={goal} />)}</Stack>
    ) : (
      <EmptyState
        title={$t('No goals yet')}
        text={$t('A goal sets money aside every month until you reach it.')}
        action={{ label: $t('Add goal'), icon: 'plus', onClick: () => goalModal() }}
      />
    )}
  </Card>
);

V.goals = () => (
  <Page title={$t('Goals')} subtitle={$t('What you are saving for.')} actions={<AddGoalButton />}>
    <Split>
      <GoalsCard goals={Store.plan.goals} />
      <MonthSummaryCard />
    </Split>
  </Page>
);
```

### 12.3 Rules for views and modals

- Do: compose components in JSX; follow the readability rules (7.5); read `Store.plan` / `Store.proj`; change data
  through `Actions`.
- Don't: `<button>` or `<div>` for something a component does, spacing classes, `style=`, `.style.x =` (except geometry computed at run time: drag positions, chart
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
| Change how every page is laid out | `ui/ds/Page.jsx` and `styles/ds/page.css`. |
| Change every card | `--card-*` tokens in `ds/card.css`; structure in `ui/ds/Card.jsx`. |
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
- [ ] `src/ui/ds/Name.jsx` with a `@file` comment, JSDoc for props, one props object (with `children`), JSX only.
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
| Spec and code agree | same | A `DESIGN.md` front-matter colour is not the palette step its name maps to. |
| No literal colours | `tests/unit/designTokens.test.js` | A hex, `rgb()`, `hsl()` outside `src/styles/tokens/` (an `hsl()` built from a `var()` is data). |
| No literal scale values | same | A number in padding, margin, gap, radius, font-size (px or rem), font-weight, z-index, shadow or transition outside `tokens/` (allowed: 1px hairlines, zero, `em` font sizes, rings and edge lines with no blur). |
| rem, not px | same | A `px` size or spacing outside hairlines, shadows and `tokens/`. |
| Only named breakpoints | same | A `@media` width that isn't `sm`, `md`, `lg`, `xl` (in `em`). |
| Tokens exist | same | `var(--x)` names a token that isn't defined. |
| No hand-built UI in pages | same | `style`, a raw `<button>`, a spacing class or a page's own grid in `src/ui/views/` or `src/ui/modals/`. |
| Readable views | ESLint (`runway/jsx-max-depth`, `build/eslintRules.js`) and the guard-rail test | Nesting deeper than three levels in one component; nested ternaries. |
| Texts collected | `npm run build` | A `$t()` text in a `.jsx` file missing from the translator export. |
| Looks unchanged | `tests/regression/visual.ui.cjs` | A screenshot differs (pages and dialogs × light/dark × desktop 1280×800 / phone 390×844). |
| Accessible | `tests/regression/a11y.ui.cjs` | Contrast, names, focus or targets regress. |
| Fast | `npm run perf` | A redraw passes 50 ms at 4x CPU slowdown. |

The catalogue page `#/ds` exists only in development and test builds (`src/ui/ds/catalogue.jsx`, registered by
`main.js` and dropped from the normal build). It shows every token (swatches, scales) and every component in every
state, with a theme switch; a density switch follows once density is decided. Its own layout uses inline styles, so it
adds no class to the styles. In test builds the components are on `window.DS` (`DS.Stack`, `DS.Text`…, not spread on
`window`, where `Text` would hide the browser's own), and `tests/regression/ds.ui.cjs` (`npm run test:ds`) renders
them at several widths: gaps, wrapping, stacking, text roles, icon sizes, refused props, the catalogue.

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
| `card(t, sub, right, ...b)` | `<Card title subtitle actions>…</Card>` |
| `row({ title, desc, right, onclick, … })` | `Row({ title, detail, amount, onOpen, … })` |
| `empty(t, text, label, fn)` | `EmptyState({ title, text, action })` |
| `page(t, sub, acts, ...b)` / `tabbedPage` / `designPage` | `<Page title subtitle actions tabs>…</Page>` (with `<DesignGrid>` for arrangeable pages) |
| `.cols.lead`, `.audit-grid`, `.ov-side` | `<Split>` |
| `.cols`, `.settings-cols` | `<Columns>` |
| `.rgrid`, `.lang-grid`, `.kpis` | `<Grid>` |
| `moreMenu(items)` / `ctxMenu` | `Menu({ trigger, items })` |
| `popover(...)` | `Popover({ anchor, content })` |
| `modal(...)` / `confirmModal(...)` | `Dialog({ … })` / `ConfirmDialog({ … })` |
| `toast(...)` | `Toast({ … })` |
| `tabRow(...)` | `Tabs({ … })` |
| `listToolbar(...)` | `Toolbar({ … })` |
| `dataTable(...)` | `DataTable({ … })` |
| `moneyInp(...)` / `monthField(...)` | `MoneyInput({ … })` / `MonthPicker({ … })` |
| `sortable` / `grip` | `SortableList({ … })` |
| inline `style: 'margin-top:8px'` | `<Stack gap={2}>` |
| `.acts` | `<Inline>` |
| `.sp` | `<Spacer />` |
