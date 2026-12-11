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
7. [Layout primitives](#7-layout-primitives)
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
never reads a primitive colour, only a semantic or component token.

### 2.2 Files

```
src/styles/
  main.css                 @layer order and imports (the only entry)
  tokens/
    primitives.css         raw scales: colour ramps, space, size, radius, type, shadow, z, duration
    semantic.css           meanings, light theme (:root)
    dark.css               meanings, dark theme (:root[data-theme='dark'])
    density.css            phone, touch and reduced-motion overrides of semantic tokens
  base/
    reset.css              box sizing, margins, form controls inherit font
    type.css               body text, headings, .rw-t-* roles, tabular figures
    focus.css              the focus ring
    utilities.css          .rw-visually-hidden, .rw-truncate, .rw-num
  ds/                      one file per component: button.css, card.css, chip.css, dialog.css …
  domain/                  equation.css, calendar.css, charts.css, months.css, sim.css, agenda.css, lock.css …
  shell/                   app.css, sidebar.css, topbar.css, drawer.css, page-head.css
  pages/                   rules that belong to exactly one page (overview.css, audit.css …), kept small

src/ui/
  ds/                      one factory per component: Button.js, Card.js, Chip.js … and index.js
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
--blue-600 (primitive) ─► --color-accent (semantic) ─► --btn-primary-bg (component) ─► .rw-btn[data-variant=primary]
```

Change `--blue-600` → every blue thing changes. Change `--color-accent` → everything that means "action / you are
here" changes. Change `--btn-primary-bg` → only primary buttons change.

---

## 3. Naming

| Thing | Pattern | Examples |
|---|---|---|
| Primitive token | `--{hue}-{step}`, `--{scale}-{step}` | `--blue-600`, `--space-4`, `--radius-lg` |
| Semantic token | `--{category}-{role}[-{variant}]` | `--color-text-muted`, `--color-bg-recessed`, `--space-card` |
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

All values below are the system's values. Where a value differs from the code before the migration, the old value
is in brackets.

### 4.1 Colour primitives

Primitives are raw colours. **Never used directly by components**; only semantic tokens point at them.

Each ramp runs from light to dark. Light and dark themes pick different steps of the same ramps.

| Ramp | Steps |
|---|---|
| Slate (neutrals) | `--slate-0 #ffffff` · `--slate-25 #f5f6f8` · `--slate-50 #f0f2f5` · `--slate-75 #e9eef4` · `--slate-100 #e7eaef` · `--slate-150 #e2e6ec` · `--slate-200 #cfd5de` · `--slate-300 #a7b3c1` · `--slate-350 #9aa3ae` · `--slate-400 #8d9aaa` · `--slate-500 #5f6978` · `--slate-550 #5c6875` · `--slate-600 #4f5a69` · `--slate-700 #34414f` · `--slate-750 #26313d` · `--slate-775 #25303c` · `--slate-800 #1c252f` · `--slate-850 #161d25` · `--slate-900 #131a22` · `--slate-925 #0e1318` · `--slate-950 #0b1220` |
| Blue (accent) | `--blue-50 #e8eefc` · `--blue-300 #6f9bff` · `--blue-600 #2457d6` · `--blue-900 #1b2a4a` |
| Green (good) | `--green-50 #e3f4ed` · `--green-300 #4fd1a1` · `--green-700 #0f7a55` · `--green-900 #12332a` |
| Red (bad) | `--red-25 #fdf1ef` · `--red-50 #fbe9e7` · `--red-150 #f0c7c1` · `--red-300 #ff8d80` · `--red-600 #c2332a` · `--red-800 #5e3b3d` · `--red-900 #3d1c19` · `--red-950 #2a1c20` |
| Amber (warn) | `--amber-25 #fdf6ea` · `--amber-50 #fdf1dc` · `--amber-150 #efd6a8` · `--amber-300 #f0b354` · `--amber-700 #a15c00` · `--amber-800 #5e4b2b` · `--amber-900 #3a2c12` · `--amber-950 #272219` |

Series hues (charts and calendar only): `--series-blue #2a78d6 / #3987e5`, `--series-green #1baf7a / #199e70`,
`--series-orange #eb6834 / #d95926`, `--series-violet #7a4fd0 / #a68bff`, `--series-magenta #c03d86 / #f07ab8`
(light / dark).

### 4.2 Semantic colour

The only colours components use. Each has a light and a dark value (Two-Theme Rule, `DESIGN.md`).

**Backgrounds**

| Token | Light | Dark | Use |
|---|---|---|---|
| `--color-bg-canvas` | `#f5f6f8` | `#0e1318` | Page behind cards. |
| `--color-bg-surface` | `#ffffff` | `#161d25` | Cards, dialogs, inputs, sidebar, top bar, toasts. |
| `--color-bg-recessed` | `#f0f2f5` | `#1c252f` | Hover fill, equation terms, notes, segmented track, switched-off card. |
| `--color-bg-sunken` | `#e7eaef` | `#25303c` | Empty progress track, disabled primary fill, deepest fill. |
| `--color-bg-accent` | `#2457d6` | `#6f9bff` | Primary button, switch on, progress fill. |
| `--color-bg-accent-soft` | `#e8eefc` | `#1b2a4a` | Active nav item, equation total, accent chip. |
| `--color-bg-good-soft` | `#e3f4ed` | `#12332a` | Good chip, good note. |
| `--color-bg-bad-soft` | `#fbe9e7` | `#3d1c19` | Bad chip, error note. |
| `--color-bg-warn-soft` | `#fdf1dc` | `#3a2c12` | Warn chip, warning note. |
| `--color-bg-bad-tint` | `#fdf1ef` | `#2a1c20` | Calendar day below zero. |
| `--color-bg-warn-tint` | `#fdf6ea` | `#272219` | Calendar day under the cushion. |
| `--color-scrim` | `rgba(10,15,22,.45)` | `rgba(0,0,0,.55)` | Behind dialogs, sheets, drawers. |

**Text and icons**

| Token | Light | Dark | Contrast | Use |
|---|---|---|---|---|
| `--color-text` | `#131a22` | `#e9eef4` | ≥ 15:1 | Body text, figures. |
| `--color-text-muted` | `#4f5a69` | `#a7b3c1` | ≥ 6.3:1 | Descriptions, paid lines, inactive nav. |
| `--color-text-faint` | `#5f6978` | `#8d9aaa` | ≥ 4.5:1 on every surface | Labels, table headers, hints. |
| `--color-text-disabled` | `#9aa3ae` | `#5c6875` | exempt | Disabled controls only. |
| `--color-text-accent` | `#2457d6` | `#6f9bff` | ≥ 4.5:1 | Links, active nav text, equation total label. |
| `--color-text-on-accent` | `#ffffff` | `#0b1220` | ≥ 4.5:1 | Text on `--color-bg-accent`. |
| `--color-text-good` | `#0f7a55` | `#4fd1a1` | ≥ 4.5:1 | Money in, safe to spend, paid. |
| `--color-text-bad` | `#c2332a` | `#ff8d80` | ≥ 4.5:1 | Below zero, errors, destructive. |
| `--color-text-warn` | `#a15c00` | `#f0b354` | ≥ 4.5:1 | Under the cushion, warnings. |

**Borders**

| Token | Light | Dark | Use |
|---|---|---|---|
| `--color-border` | `#e2e6ec` | `#26313d` | Hairline: cards, rows, table rules. |
| `--color-border-strong` | `#cfd5de` | `#34414f` | Inputs, buttons, switch off. |
| `--color-border-accent` | `#2457d6` | `#6f9bff` | Focused search, selected day. |
| `--color-border-bad` | `#f0c7c1` | `#5e3b3d` | Calendar day below zero. |
| `--color-border-warn` | `#efd6a8` | `#5e4b2b` | Calendar day under the cushion. |
| `--color-focus` | `#2457d6` | `#6f9bff` | Focus ring. |

**Other**

| Token | Light | Dark | Use |
|---|---|---|---|
| `--color-knob` | `#ffffff` | `#e9eef4` | Switch knob. |
| `--color-series-cash` | `#2a78d6` | `#3987e5` | Cash line. |
| `--color-series-save` | `#1baf7a` | `#199e70` | Savings. |
| `--color-series-debt` | `#eb6834` | `#d95926` | Debt. |
| `--color-series-trip` | `#7a4fd0` | `#a68bff` | Trips and events. |
| `--color-series-wish` | `#c03d86` | `#f07ab8` | Wishlist. |

**Colour rules** (from `DESIGN.md`): one accent; green/red/amber mean money status only; series colours only in
charts and the calendar; quieter means a quieter colour, never opacity.

### 4.3 Space

4 px base, with 2 px half-steps where the interface needs them.

| Token | Value | | Token | Value |
|---|---|---|---|---|
| `--space-0` | 0 | | `--space-4` | 16px |
| `--space-0-5` | 2px | | `--space-5` | 20px |
| `--space-1` | 4px | | `--space-6` | 24px |
| `--space-1-5` | 6px | | `--space-7` | 28px |
| `--space-2` | 8px | | `--space-8` | 32px |
| `--space-2-5` | 10px | | `--space-10` | 40px |
| `--space-3` | 12px | | `--space-12` | 48px |

**Semantic space** (what components and layouts use):

| Token | Desktop | Phone ≤ 900 px | Use |
|---|---|---|---|
| `--space-page-x` | 28px | 12px | Main area, left and right. |
| `--space-page-y` | 24px [26] | 16px | Main area, top and bottom. |
| `--space-section` | 16px | 12px | Between cards and between page sections. |
| `--space-card` | 16px [18] | 14px | Inside a card. |
| `--space-card-head` | 12px | 10px | Under a card head. |
| `--space-tile-y` / `-x` | 14px / 16px | 12px / 14px | Inside a KPI tile. |
| `--space-row-y` / `-x` | 8px [9] / 6px | 12px / 6px | Money rows (taller to the thumb). |
| `--space-stack-xs` | 4px | 4px | Label to control, title to detail. |
| `--space-stack-sm` | 8px [6] | 8px | Tight vertical rhythm. |
| `--space-stack-md` | 12px | 12px | Default vertical rhythm in a card. |
| `--space-stack-lg` | 16px | 16px | Between groups in a card. |
| `--space-inline-xs` | 4px | 4px | Chip contents. |
| `--space-inline-sm` | 6px [7] | 6px | Icon and label in a button. |
| `--space-inline-md` | 8px | 8px | Between buttons. |
| `--space-field-x` | 14px | 14px | Between two fields side by side. |
| `--space-field-y` | 12px | 12px | Between fields. |

### 4.4 Size

| Token | Value | Use |
|---|---|---|
| `--size-icon-sm` | 14px | Icons in toolbars and chips. |
| `--size-icon` | 18px | Default icon. |
| `--size-icon-lg` | 24px | Logo, empty states. |
| `--size-control-sm` | 30px | Small buttons, toolbar pills. |
| `--size-control` | 36px | Buttons, inputs, selects. |
| `--size-control-lg` | 44px | Primary action on phones. |
| `--size-hit` | 44px | Minimum touch target (applied under `pointer: coarse`). |
| `--size-dot` | 8px | Status dots. |
| `--size-switch-w` / `-h` | 36px / 20px | Switch track. |
| `--size-progress` | 8px | Progress bar height. |
| `--size-sidebar` | 236px | Desktop sidebar. |
| `--size-topbar` | 57px | Phone top bar. |
| `--size-minibar` | 46px | Month summary bar under the top bar. |
| `--size-dialog` | 540px | Dialog. |
| `--size-dialog-wide` | 720px | Wide dialog. |
| `--size-content` | `clamp(1180px, 88vw, 1480px)` | Main content width on desktop. |
| `--size-measure` | 70ch | Longest line of running text. |

### 4.5 Radius

| Token | Value | Use |
|---|---|---|
| `--radius-xs` | 4px | Bars inside charts, tiny marks. |
| `--radius-sm` | 6px | Segments, rows on hover, menu options. |
| `--radius-md` | 8px | Buttons, inputs, notes, nav items, equation terms. |
| `--radius-lg` | 12px | Cards, tiles, toasts [10]. |
| `--radius-xl` | 14px | Dialogs; top corners of sheets [16]. |
| `--radius-pill` | 999px | Chips, toolbar controls, progress, switch [99px]. |
| `--radius-round` | 50% | Dots, knobs, avatars. |

Semantic aliases: `--radius-control: var(--radius-md)`, `--radius-inner: var(--radius-sm)`,
`--radius-container: var(--radius-lg)`, `--radius-overlay: var(--radius-xl)`.

### 4.6 Typography

**Family**: `--font-sans: system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', sans-serif`;
`--font-mono: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace` (codes only, never amounts). No web fonts.

**Size**

| Token | Value | px |
|---|---|---|
| `--fs-label` | 0.75rem | 12 |
| `--fs-caption` | 0.8rem | 12.8 |
| `--fs-small` | 0.85rem | 13.6 |
| `--fs-body` | 0.9375rem | 15 |
| `--fs-title` | 1rem | 16 |
| `--fs-figure-sm` | 1.15rem | 18.4 |
| `--fs-headline-sm` | 1.3rem | 20.8 |
| `--fs-figure` | 1.5rem | 24 |
| `--fs-display` | 2rem | 32 |
| `--fs-input-touch` | 16px | iOS doesn't zoom from 16 px |

**Weight**: `--fw-regular 400`, `--fw-medium 550` [450, 500], `--fw-semibold 600`, `--fw-strong 650`,
`--fw-figure 680`, `--fw-bold 700` [750].

**Line height**: `--lh-tight 1.2`, `--lh-snug 1.25`, `--lh-body 1.5`.
**Tracking**: `--ls-tight -0.02em`, `--ls-title -0.005em`, `--ls-label 0.06em`.

**Roles** (use the class or `Text({ role })`; never combine size and weight by hand):

| Role | Class | Size | Weight | Extra | Use |
|---|---|---|---|---|---|
| Display | `.rw-t-display` | display | bold | tight | Welcome page only. |
| Headline | `.rw-t-headline` | figure (headline-sm on phone) | bold | lh-tight, ls-tight | Page title, one per page. |
| Figure | `.rw-t-figure` | figure | figure | lh-snug, ls-tight, tabular | KPI values, balances. |
| Figure small | `.rw-t-figure-sm` | figure-sm | strong | tabular | Equation terms. |
| Title | `.rw-t-title` | title | bold | ls-title | Card and dialog titles. |
| Body | `.rw-t-body` | body | regular | lh-body | Default. |
| Body strong | `.rw-t-strong` | body | medium | | Row titles, buttons. |
| Small | `.rw-t-small` | small | regular | | Card subtitles, small buttons. |
| Caption | `.rw-t-caption` | caption | regular | muted colour | Row details, hints, sub-lines. |
| Label | `.rw-t-label` | label | strong | uppercase, ls-label, faint colour | Group headers, table headers, nav sections. |
| Number | `.rw-num` | inherit | inherit | `tabular-nums`, no wrap | Any amount, count or date column. |

12 px (Label) is the floor for anything a person must read.

### 4.7 Borders and focus

| Token | Value |
|---|---|
| `--border-width` | 1px |
| `--border` | `var(--border-width) solid var(--color-border)` |
| `--border-strong` | `var(--border-width) solid var(--color-border-strong)` |
| `--focus-width` | 2px |
| `--focus-offset` | 2px |
| `--focus-ring` | `var(--focus-width) solid var(--color-focus)` (as `outline`) |
| `--accent-edge` | 4px (toast left edge, active-tab underline) |

### 4.8 Elevation

| Token | Light | Dark | Use |
|---|---|---|---|
| `--shadow-none` | none | none | Flat. |
| `--shadow-whisper` | `0 1px 2px rgba(16,24,40,.05), 0 1px 3px rgba(16,24,40,.06)` | `0 1px 2px rgba(0,0,0,.3)` | Cards, tiles, selected segment. |
| `--shadow-float` | `0 12px 32px rgba(16,24,40,.18)` | `0 12px 32px rgba(0,0,0,.5)` | Dialogs, toasts, menus, sheets. |
| `--shadow-ring` | `inset 0 0 0 1px var(--color-border-strong)` | same | Outlined tiles and days. |
| `--shadow-ring-accent` | `inset 0 0 0 2px var(--color-border-accent)` | same | Selected day, selected card in Design mode. |

Rule: at rest a surface gets a hairline and at most `--shadow-whisper`; `--shadow-float` only for what floats.

### 4.9 Layers

| Token | Value | Use |
|---|---|---|
| `--z-base` | 0 | Normal flow. |
| `--z-raised` | 1 | Stretched row buttons, overlapped chart labels. |
| `--z-sticky` | 10 | Sticky table headers, sticky toolbars. |
| `--z-topbar` | 30 | Phone top bar and minibar. |
| `--z-drawer` | 50 | Phone menu drawer. |
| `--z-sheet` | 60 | Bottom sheet. |
| `--z-popover` | 80 | Menus, popovers, date pickers. |
| `--z-modal` | 90 | Dialogs. |
| `--z-toast` | 1000 | Toasts. |
| `--z-lock` | 2000 | App lock screen (above everything the person could read). |
| `--z-debug` | 3000 | Dev tools only. |

### 4.10 Motion

| Token | Value | Use |
|---|---|---|
| `--dur-instant` | 0.12s | Hover, colour changes. |
| `--dur-fast` | 0.15s | Switch, search widening. |
| `--dur-base` | 0.2s | Popovers, tabs, cards moving in Design mode. |
| `--dur-slow` | 0.24s | Sheets and drawers. |
| `--dur-pulse` | 1.2s | Figure-changed pulse, spinners. |
| `--ease-standard` | `cubic-bezier(0.2, 0, 0, 1)` | Things moving into place. |
| `--ease-out` | `ease-out` | Things appearing. |

Under `prefers-reduced-motion: reduce`, `tokens/density.css` sets every `--dur-*` to `0.01ms`. Components never
declare their own reduced-motion block.

### 4.11 Breakpoints and containers

CSS can't use custom properties in `@media`, so breakpoints are a fixed, tested set:

| Name | Query | Meaning |
|---|---|---|
| `sm` | `(max-width: 520px)` | Small phone: paired fields stack, toolbars wrap. |
| `md` | `(max-width: 900px)` / `(min-width: 901px)` | Phone and tablet shell ↔ desktop shell. |
| `lg` | `(min-width: 1200px)` | Wide desktop: side columns appear. |
| `xl` | `(min-width: 1440px)` | Very wide: ledger beside its checks. |

Input queries: `(pointer: coarse)` (touch sizes), `(hover: none)` (show hover-only controls),
`(prefers-reduced-motion: reduce)`, `(forced-colors: active)`, `print`.

Components respond to their own width with **container queries**, using named containers:

| Container | Set on | Breaks at |
|---|---|---|
| `rw-card` | every `.rw-card` | 420px, 640px |
| `rw-equation` | month equation | 760px (5 terms in a row ↔ 2 per row) |
| `rw-grid` | Design-mode grid | 600px (12 columns ↔ 1) |

---

## 5. Themes and density

### 5.1 Themes

- `:root` holds the light theme; `:root[data-theme='dark']` the dark theme. `app.js` sets `data-theme` from the
  setting (`light`, `dark`, `auto` → follows `prefers-color-scheme`).
- Only **semantic** colour and shadow tokens change between themes. Primitives, space, size and components don't
  know which theme is on.
- To add a theme (say high contrast): add `:root[data-theme='contrast']` in `tokens/` overriding semantic tokens.
  Nothing else changes.

### 5.2 Density

Density is automatic, from the device:

| Condition | Changes |
|---|---|
| `(max-width: 900px)` | Page, section and card spacing shrink (see 4.3, "Phone" column); page title uses `--fs-headline-sm`. |
| `(pointer: coarse)` | `--size-control` and `--size-control-sm` become `--size-hit` (44px); `--space-row-y` grows; inputs use `--fs-input-touch`. |
| `(prefers-reduced-motion: reduce)` | All `--dur-*` become 0.01ms. |

A manual override is reserved: `:root[data-density='compact' | 'comfortable']` in `tokens/density.css`.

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

## 7. Layout primitives

Layout belongs to primitives, so views never write margins or inline styles.

### Stack

Vertical flow with one gap.

```js
Stack({ gap: 'md' }, title, Note({ tone: 'warn', text }), actions)
```

| Option | Values | Token |
|---|---|---|
| `gap` | `xs · sm · md · lg · section` | `--space-stack-*`, `--space-section` |
| `align` | `stretch` (default) `· start · center · end` | |

### Cluster

Horizontal group that wraps (buttons, chips, filters).

```js
Cluster({ gap: 'md', justify: 'end' }, Button({ label: $t('Cancel') }), Button({ label: $t('Save'), variant: 'primary' }))
```

| Option | Values |
|---|---|
| `gap` | `xs · sm · md` (`--space-inline-*`) |
| `justify` | `start · center · end · between` |
| `wrap` | `true` (default) `· false` |

### Grid

Responsive card grid.

```js
Grid({ columns: 'lead' }, mainCard, sideCard)   // 1.7fr / 1fr on desktop, 1 column on phone
Grid({ columns: 'auto', min: 150 }, ...tiles)   // auto-fit tiles
```

| Option | Values |
|---|---|
| `columns` | `1 · 2 · lead · auto` |
| `min` | minimum column width for `auto` (px) |
| `gap` | `section` (default) `· md` |

### Spacer

`Spacer()` pushes the following siblings to the end of a `Cluster` (replaces `.sp`).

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

- **Sizes**: `md` (`--size-control`, padding `--btn-pad-x` 12px [13]), `sm` (`--size-control-sm`, 8px [9],
  `--fs-small`), `lg` (`--size-control-lg`, phones' primary action). Under `pointer: coarse` every size is ≥ 44px.
- **States**: hover (`--color-bg-recessed`; primary brightens), `:focus-visible` (focus ring), `:active`,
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
- **Tones**: `neutral` (recessed + muted), `good`, `bad`, `warn` (soft fill + strong text), `accent`.
- **Tokens**: `--chip-h` (20px), `--chip-pad-x` (8px), `--chip-radius` (pill), `--chip-fs` (`--fs-label`).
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
- **Tokens**: `--progress-h` (`--size-progress`), `--progress-track` (`--color-bg-sunken`), `--progress-radius` (pill).
- **Variant** `ProgressRow({ name, right, value })`: name and figure above the bar (goal and budget lists).
- **Today**: `bar(pct)`, `prow(...)`.

### 8.7 StatusDot

- **API**: `StatusDot({ tone, label })`. A `--size-dot` circle; `label` is the visible or hidden text (colour never
  carries meaning alone).
- **Use**: the save state, sync state.

### 8.8 Switch

- **API**: `Switch({ label, checked, onChange, description, disabled })` → `<label>` + `<input type="checkbox"
  role="switch">`.
- **Look**: `--size-switch-w` × `--size-switch-h` pill; off = strong border colour, on = accent; knob slides in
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
- **Look**: surface fill, strong border, `--radius-control`, height `--size-control`, padding 8px 10px; hover border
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
- **Tokens**: `--card-bg`, `--card-border`, `--card-radius` (`--radius-container`), `--card-shadow`
  (`--shadow-whisper`), `--card-pad` (`--space-card`), `--card-head-gap` (`--space-card-head`).
- **Behaviour**: sets `container: rw-card / inline-size`, so its contents reflow by the card's width. Long pages skip
  layout of cards below the fold (`content-visibility: auto`).
- **Today**: `card(title, sub, right, ...body)`, `.card`, `.card-h`.

### 8.18 KpiTile

Instrument readout at the top of a page.

- **API**: `KpiTile({ label, value, tone, sub, onClick })`; `KpiRow(...tiles)` lays them out (auto-fit, min 150px,
  `--space-stack-md` gap).
- **Look**: card styling, `--space-tile-*` padding, caption label, Figure value (coloured only with meaning), caption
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
- **Tokens**: `--row-pad-y` (`--space-row-y`), `--row-pad-x`, `--row-gap` (10px → `--space-2-5`), `--row-divider`.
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
- **Look**: muted text, current tab in text colour with a `--accent-edge` underline; a row that overflows scrolls and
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
- **Look**: surface, `--radius-overlay`, `--shadow-float`, `--size-dialog` / `--size-dialog-wide`, footer with
  hairline above.
- **Phone**: full height, footer sticky above the safe area, buttons full width when two or fewer.
- **Today**: `modal`, `confirmModal`, `.modal-h|b|f|e`.

### 8.30 Sheet

Bottom sheet for phones.

- **API**: `Sheet({ title, subtitle, body, actions, snap = ['half', 'full'], onClose })`.
- **Behaviour**: grab handle, drag to resize or close (`core/gesture.js`), scrim, Back closes, keyboard accessible
  (the handle is a button).
- **Look**: surface, top corners `--radius-overlay`, `--shadow-float`, `--z-sheet`, `--dur-slow` with
  `--ease-standard`.
- **Today**: `sheet.js`, `.sheet*` in `calendar.css`.

### 8.31 Toast

- **API**: `Toast({ text, tone = 'good' | 'accent' | 'bad', action: { label, onClick }, duration })`.
- **Look**: surface, `--accent-edge` left border in the tone colour, `--shadow-float`, rises in over `--dur-base`.
- **Behaviour**: `role="status"` (errors `role="alert"`); stays while hovered or focused; one at a time.
- **Phone**: bottom, full width, above the home bar.
- **Today**: `toast`.

### 8.32 SortableList

- **API**: `SortableList({ items, render, onMove, label })`. A `Grip` handle per item; drag with mouse or touch,
  move with arrow keys plus a live announcement.
- **Today**: `sortable`, `grip`, `moveIn`.

### 8.33 PageHeader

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
| `MonthEquation` | `monthPosition()` result | `now + coming in − to pay − budgets left = close`. Terms are recessed tiles (`--radius-control`), the total is accent-soft with an accent label. Container query at 760px. A changed figure pulses once (`--dur-pulse`). The only way to show where a month stands. |
| `Calendar` | `planCalendar()` / `agendaCalendar()` | Modes `full · compact · mini`; day states by token (`--color-bg-bad-tint`, `--color-border-warn` …); keyboard grid; day details in `Sheet` on phones. |
| Charts (`CashChart`, `NetBars`, `Sparkline`, `FanChart`) | series arrays | SVG at the element's width; colours from `--color-series-*` read once per render; always with a `Legend`; text labels in SVG units. |
| `DesignGrid` | `GridCard[]` | Cards arranged in Design mode; selected card `--shadow-ring-accent`. |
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
- `PageHeader` › optional `KpiRow` › `Grid` of `Card`s. Or `designPage` for pages the person can arrange.

**Text**
- Every string in `$t()`. Buttons are verbs. Sentences, not labels, for explanations. No uppercase except the Label
  role (done by CSS, so translations stay sentence case).

---

## 11. Accessibility

- **Contrast**: every text token pairs at ≥ 4.5:1 with every surface in both themes (listed in 4.2); disabled text
  is the only exception.
- **Focus**: `:focus-visible` shows `--focus-ring` with `--focus-offset` on every interactive element. Never removed.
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
import { Button, Card, Stack, Cluster, Grid, Row, Amount, Chip, EmptyState, PageHeader } from '../ds/index.js';
```

### 12.2 A page

```js
// src/ui/views/goals.js
V.goals = () => {
  const goals = Store.plan.goals;
  const add = Button({ label: $t('Add goal'), icon: 'plus', variant: 'primary', onClick: () => goalModal() });
  const list = goals.length
    ? Stack({ gap: 'sm' }, ...goals.map(goal => goalRow(goal)))
    : EmptyState({
        title: $t('No goals yet'),
        text: $t('A goal sets money aside every month until you reach it.'),
        action: { label: $t('Add goal'), icon: 'plus', onClick: () => goalModal() },
      });
  return [
    PageHeader({ title: $t('Goals'), subtitle: $t('What you are saving for.'), actions: add }),
    Grid({ columns: 'lead' }, Card({ title: $t('Your goals') }, list), Card({ title: $t('This month') }, summary())),
  ];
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
| Change the accent everywhere | `--color-bg-accent`, `--color-text-accent`, `--color-focus` in `tokens/semantic.css` and `dark.css` (or the `--blue-*` primitives). |
| Make the whole app denser / roomier | Semantic space in `tokens/semantic.css` / `density.css`. |
| Round everything more | `--radius-*` primitives, or the four semantic radius aliases. |
| Change every card | `--card-*` tokens in `ds/card.css`; structure in `ui/ds/Card.js`. |
| Change every primary button | `--btn-primary-*` tokens in `ds/button.css`. |
| Change phone-only spacing | `tokens/density.css`. |
| Add a dark-only tweak | `tokens/dark.css` (semantic tokens only). |

---

## 13. Extending the system

### 13.1 Add a token

1. Ask whether an existing token already means this. Prefer reuse.
2. Add a primitive only for a genuinely new raw value; add a semantic token for a new **meaning**, with a light and a
   dark value and its contrast ratio.
3. Document it in section 4 of this file.
4. The guard-rail test fails on undefined tokens, so a typo can't ship.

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
| No literal colours | `tests/unit/designTokens.test.js` | A hex, `rgb()`, `hsl()` outside `src/styles/tokens/`. |
| No literal scale values | same | A px/rem value in padding, margin, gap, radius, font-size, font-weight, z-index, shadow or transition outside `tokens/` (allow-list: 1px borders, SVG geometry). |
| Only named breakpoints | same | A `@media` width that isn't `sm`, `md`, `lg`, `xl`. |
| Tokens exist | same | `var(--x)` names a token that isn't defined. |
| No hand-built UI in pages | same | `style:` or `h('button'` in `src/ui/views/` or `src/ui/modals/`. |
| Spec and code agree | same | `DESIGN.md` front-matter colours differ from `tokens/`. |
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
| `--bg` | `--color-bg-canvas` |
| `--surface` | `--color-bg-surface` |
| `--surface-2` | `--color-bg-recessed` |
| `--surface-3` | `--color-bg-sunken` |
| `--text` | `--color-text` |
| `--muted` | `--color-text-muted` |
| `--faint` | `--color-text-faint` |
| `--disabled` | `--color-text-disabled` |
| `--line` | `--color-border` |
| `--line-2` | `--color-border-strong` |
| `--accent` | `--color-bg-accent` (fills) · `--color-text-accent` (text) · `--color-focus` (ring) |
| `--accent-ink` | `--color-text-on-accent` |
| `--accent-soft` | `--color-bg-accent-soft` |
| `--good` / `--bad` / `--warn` | `--color-text-good` / `-bad` / `-warn` |
| `--good-soft` / `--bad-soft` / `--warn-soft` | `--color-bg-good-soft` / `-bad-soft` / `-warn-soft` |
| `--bad-tint` / `--warn-tint` | `--color-bg-bad-tint` / `--color-bg-warn-tint` |
| `--bad-edge` / `--warn-edge` | `--color-border-bad` / `--color-border-warn` |
| `--s-cash` … `--s-wish` | `--color-series-cash` … `--color-series-wish` |
| `--knob` | `--color-knob` |
| `--scrim` | `--color-scrim` |
| `--shadow` / `--shadow-lg` | `--shadow-whisper` / `--shadow-float` |
| `--r` / `--r-sm` | `--radius-lg` (`--radius-container`) / `--radius-md` (`--radius-control`) |
| `--topbar-h` / `--minibar-h` | `--size-topbar` / `--size-minibar` |
| `--fs-*` | unchanged |

`DESIGN.md` names map the same way (`runway-cobalt` → `--color-bg-accent`, `slate-muted` → `--color-text-muted`,
`hairline` → `--color-border` …).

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
| `page(t, sub, acts, ...b)` / `tabbedPage` | `PageHeader({ title, subtitle, actions, tabs })` + body |
| `moreMenu(items)` / `ctxMenu` | `Menu({ trigger, items })` |
| `popover(...)` | `Popover({ anchor, content })` |
| `modal(...)` / `confirmModal(...)` | `Dialog({ … })` / `ConfirmDialog({ … })` |
| `toast(...)` | `Toast({ … })` |
| `tabRow(...)` | `Tabs({ … })` |
| `listToolbar(...)` | `Toolbar({ … })` |
| `dataTable(...)` | `DataTable({ … })` |
| `moneyInp(...)` / `monthField(...)` | `MoneyInput({ … })` / `MonthPicker({ … })` |
| `sortable` / `grip` | `SortableList({ … })` |
| inline `style: 'margin-top:8px'` | `Stack({ gap: 'sm' })` |
| `.acts` | `Cluster({ gap: 'md' })` |
| `.sp` | `Spacer()` |
