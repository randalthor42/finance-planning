# Design system plan

Status: **proposal, step 1 of the componentisation**. Nothing in this document is built yet. The system itself (tokens, components, usage) is specified in `DESIGN_SYSTEM.md`, and where the two differ (token names and values, the palette, the spacing scale, the `Page` component), `DESIGN_SYSTEM.md` wins; this file is how the code gets there.

Goal: every visual decision in Runway (colour, space, size, radius, type, shadow, layer, motion, breakpoint) is a
token, and every piece of UI on screen is one of *our* components, built from those tokens. Changing a token or a
component changes it everywhere, on desktop and on phones, in light and dark. The money logic (`logic/`, `models/`,
`state/`, `services/`) is not touched: this is work inside `src/ui/` and `src/styles/` only.

How this relates to the other documents:

- `DESIGN.md` stays the **brand spec**: what Runway looks like and why (Pocket Flight Deck, one accent, meaning-only
  colours). This plan is the **engineering spec**: how that look is encoded so it can't drift.
- `AGENTS.md` constraints still hold: no runtime dependency, one offline file under the CSP, all text through `$t()`
  and `textContent`, imports point down, the render budget (under 50 ms at 4x CPU slowdown).

---

## 1. Where we stand (audit, December 2026)

Measured on `master` (`4324c08`). Numbers are from greps over `src/styles` and `src/ui`.

### What is already good

- **Colours are tokenised.** `tokens.css` has a light and a dark value for every colour (64 hex values, all in
  `tokens.css`; only 3 literal `#fff`/`#000` and a few `rgba()` elsewhere, in `features.css`, `sync.css`,
  `calendar.css`, `sim.css`).
- **Type sizes are tokenised.** Nine `--fs-*` steps; only 5 literal font sizes remain, most of them deliberate
  (16 px on touch fields, `em` sizes).
- **Some components exist as functions**: `btn`/`ibtn`, `card`, `page`/`tabbedPage`/`designPage`, `chip`, `tile`,
  `bar`, `row`, `segc`, `moreMenu`, `empty`, `amt`, `formModal` (14 field types), `modal`/`confirmModal`, `toast`,
  `popover`/`ctxMenu`, `sheet`, `tabRow`, `dataTable`, `listToolbar`, `moneyInp`, `monthField`, `monthEquation`,
  `calendar`, `charts`, `designGrid`, `sortable`.
- **Accessibility groundwork**: WCAG AA contrast documented per token, a 44 px touch rule under `pointer: coarse`,
  reduced-motion fallbacks (9 blocks), focus ring.

### What stops "change it once, applied everywhere"

| Area | Finding | Effect |
|---|---|---|
| Spacing | **No spacing tokens at all.** 40+ distinct px values for padding, margin and gap: 8px ×113, 6px ×99, 10px ×80, 4px ×72, 12px ×52, 18px ×37, 3px ×31, 16px ×29, 14px ×28, plus 5, 7, 9, 11, 13, 15, 22, 26 px… | Density can't be changed globally; phone and desktop spacing are edited rule by rule. |
| Radius | Only `--r` (12) and `--r-sm` (8). Beside them: 6px ×13, 8px ×10, 99px ×7, 999px ×4, 4px ×6, 3px, 2px, 10px, 14px, 16px literals. | Two names for "pill", two ways to write 8px. |
| Font weight | 9 different weights (400, 450, 500, 550, 600, 650, 680, 700, 750), all literal. | The type ramp is half tokenised: size yes, weight/line-height/tracking no. |
| Layers | 14 different `z-index` values (1 … 3000), none named. | Every new overlay guesses a number. |
| Breakpoints | 13 different media queries: 520, 600, 640, 860, 900, 901, 1200, 1440 px, plus 3 container queries (420, 599, 760). | Phone/desktop behaviour differs per component for no product reason. |
| Motion | ~9 different durations/easings (0.12s, 0.15s, 0.18s, 0.2s, 0.22s, 0.24s, 1.2s; `ease`, `ease-out`, two `cubic-bezier`). | No shared feel; reduced-motion handled 9 times. |
| Inline styles | **74 `style: '…'` strings** in JS (mostly `margin-top:6px/8px/12px/14px`, `grid-column:1/-1`, `border:0;padding:0`). | Layout lives in views, invisible to the stylesheet. |
| Bypassed components | **42 raw `h('button', …)`** next to 161 `btn()` calls; class strings assembled by hand (`'btn ghost icon'`, `'btn icon ghost sm'`, `'btn sm ghost sheet-more'` …). | Variants are string conventions, not an API; typos fail silently. |
| Stylesheet structure | 5,053 lines in 19 files; `features.css` (1,079 lines) is ordered by *when* (v2, v4, v5, v0.9 S10), not by component, and "loaded last on purpose: some rules refine the ones above". `main.css` says "the order matters". | A component's look is spread over several files; overrides win by position. |
| Naming | 334 distinct class names used in JS, ~300 root selectors in CSS, generic ones still present (`.empty`, `.row`, `.l`, `.v`, `.s`, `.acts`). AGENTS.md already notes collisions. | Hard to find "the" style of a thing; leakage between components. |
| Two vocabularies | `DESIGN.md` says `runway-cobalt`, `slate-muted`; CSS says `--accent`, `--muted`. Nothing checks they match. | The spec and the code can drift. |

---

## 2. Principles

1. **Three tiers of tokens.** *Primitive* (raw scale: `--blue-600`, `--space-4`) → *semantic* (meaning:
   `--color-accent`, `--space-card`) → *component* (`--btn-pad-x`, `--card-radius`). Components read only semantic
   or component tokens, never primitives. Changing a semantic token re-skins the app; changing a component token
   re-skins one component everywhere.
2. **One component, one file, one API.** Each component is a JS factory in `src/ui/ds/` plus one CSS file in
   `src/styles/ds/`. Views compose components; they don't write class strings or `style` attributes.
3. **Variants are data, not class soup.** `Button({ variant: 'primary', size: 'sm' })` renders
   `<button class="rw-btn" data-variant="primary" data-size="sm">`. Unknown variants fail loudly in dev.
4. **Phone and desktop from the same component.** Responsive behaviour is in tokens (density, touch target) and
   container queries inside the component, not in the view.
5. **Zero runtime cost.** Plain CSS custom properties and plain functions. No CSS-in-JS, no runtime theme objects,
   no new dependency. The render budget is unchanged.
6. **Logic stays untouched.** Components take values and callbacks; they never import `Store`, `Actions` or `logic/`.
   (Domain components such as the month equation take a computed `monthPosition()` result, as today.)
7. **Migrate without a visual break.** Every phase is screenshot-compared; the old names stay as aliases until the last
   phase.

---

## 3. Token architecture

### 3.1 Files

```
src/styles/
  tokens/
    primitives.css   raw scales: colour ramps, space, size, radius, type, shadow, duration, z
    semantic.css     meaning, light theme (:root)
    dark.css         meaning, dark theme ([data-theme='dark'])
    density.css      phone/touch overrides of semantic tokens (pointer: coarse, max-width: 900px)
    legacy.css       old names (--accent, --r, --muted …) → new names; deleted in phase 6
  base/              reset, typography roles, focus, utilities (stack, cluster, visually-hidden)
  ds/                one file per component (button.css, card.css, chip.css …)
  domain/            calendar, month planner, charts, simulation, agenda, lock, sync, pwa
  shell/             sidebar, top bar, menu, page head
  main.css           @layer order + imports
```

### 3.2 Cascade layers instead of file order

```css
@layer tokens, base, ds, domain, shell, page, a11y;
```

`@layer` (supported by every browser and Android WebView we target) makes "later files refine earlier ones"
explicit: a page-specific rule can never beat a component by accident of import order, and `a11y` overrides
(forced colours, reduced motion, touch targets) always win. This replaces the ordering comments in `main.css` and
`features.css`.

### 3.3 Naming

- Tokens: `--{category}-{role}[-{variant}][-{state}]`, e.g. `--color-text-muted`, `--color-bg-accent-soft`,
  `--space-card`, `--radius-control`, `--shadow-float`, `--z-modal`, `--dur-fast`.
- Component tokens: `--{component}-{property}`, e.g. `--btn-height`, `--card-pad`, `--chip-radius`.
- Component classes: prefix `rw-` (`.rw-btn`, `.rw-card`, `.rw-chip`) so they can never collide with page classes
  or with old classes during the migration. Parts use `__` (`.rw-card__head`), variants use `data-*` attributes.

### 3.4 The token set

Values below are the **proposed** ones; where they differ from today the rounding is noted and is checked by
screenshot in phase 1.

**Colour — primitives** (the existing hex values, named by hue and step, so the dark theme stops being a second
list of unrelated hexes): `--blue-{50…900}`, `--slate-{0…950}`, `--green-*`, `--red-*`, `--amber-*`, and the five
series hues. Built from today's 64 values; no colour changes in phase 1.

**Colour — semantic** (maps to today's names):

| New token | Today | Use |
|---|---|---|
| `--color-bg-canvas` | `--bg` | page background |
| `--color-bg-surface` | `--surface` | cards, dialogs, inputs |
| `--color-bg-recessed` | `--surface-2` | hover, equation terms, tracks |
| `--color-bg-sunken` | `--surface-3` | deepest fill, empty progress |
| `--color-text` / `-muted` / `-faint` / `-disabled` | `--text` / `--muted` / `--faint` / `--disabled` | text roles |
| `--color-border` / `-strong` | `--line` / `--line-2` | hairlines / field outlines |
| `--color-accent` / `-on` / `-soft` | `--accent` / `--accent-ink` / `--accent-soft` | action, "you are here" |
| `--color-good`, `--color-bad`, `--color-warn` + `-soft`, `-tint`, `-edge` | same | money status only |
| `--color-series-{cash,save,debt,trip,wish}` | `--s-*` | charts and calendar only |
| `--color-scrim`, `--color-knob` | same | overlays, switch |
| `--color-focus` *(new)* | `--accent` | focus ring, so it can differ from the accent if ever needed |

**Space** (4 px base with 2 px half-steps, because the UI genuinely uses 2, 6 and 10):

```
--space-0: 0      --space-0-5: 2px   --space-1: 4px    --space-1-5: 6px
--space-2: 8px    --space-2-5: 10px  --space-3: 12px   --space-4: 16px
--space-5: 20px   --space-6: 24px    --space-7: 28px   --space-8: 32px
--space-10: 40px  --space-12: 48px
```

Odd values today (3, 5, 7, 9, 11, 13, 14, 15, 18, 22, 26 px) are rounded to the nearest step, except where a
semantic token deliberately keeps them during phase 1 (`--space-card: 18px` → proposed 16 px on desktop, 12 px on
phones, decided with screenshots).

**Semantic space** (what views and components actually use):

| Token | Desktop | Phone (≤ 900 px) | Use |
|---|---|---|---|
| `--space-page-x` / `-y` | 28 / 26 | 12 / 16 | main area padding |
| `--space-section` | 16 | 12 | between cards |
| `--space-card` | 18 | 14 | inside a card |
| `--space-card-head` | 12 | 10 | under a card head |
| `--space-row-y` / `-x` | 9 / 6 | 11 / 6 | money rows (taller on touch) |
| `--space-stack-sm` / `-md` / `-lg` | 6 / 12 / 16 | same | vertical rhythm inside a card |
| `--space-inline-sm` / `-md` | 6 / 8 | same | between buttons, icon and label |
| `--space-field` | 12 | 12 | between form fields |

**Size**

```
--size-icon-sm: 14px  --size-icon: 18px  --size-icon-lg: 24px
--size-control-sm: 30px  --size-control: 36px  --size-control-lg: 44px
--size-hit: 44px                      (minimum touch target, used under pointer: coarse)
--size-sidebar: 236px  --size-topbar: 57px  --size-minibar: 46px
--size-dialog: 540px  --size-dialog-wide: 720px
--size-content-max: clamp(1180px, 88vw, 1480px)
--stroke-icon: 1.8   --stroke-border: 1px   --stroke-focus: 2px
```

**Radius**

```
--radius-xs: 4px   --radius-sm: 6px   --radius-md: 8px   --radius-lg: 12px   --radius-xl: 14px   --radius-pill: 999px
--radius-control: var(--radius-md)     buttons, inputs, menu items, notes
--radius-inner:   var(--radius-sm)     segments, rows on hover, filter options
--radius-container: var(--radius-lg)   cards, tiles
--radius-dialog:  var(--radius-xl)     dialogs; sheets use it on the top corners only
```

(`99px` and `999px` both become `--radius-pill`; `10px` toast → `--radius-lg`, checked by screenshot.)

**Typography** — complete the ramp so a role is one token set, not a size alone:

```
--font-sans: system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', sans-serif
--fs-*        (keep the nine existing steps)
--fw-regular: 400  --fw-medium: 550  --fw-semibold: 600  --fw-strong: 650  --fw-figure: 680  --fw-bold: 700
--lh-tight: 1.2   --lh-snug: 1.25   --lh-body: 1.5
--ls-tight: -0.02em  --ls-title: -0.005em  --ls-label: 0.06em
```

The 450, 500 and 750 weights fold into their neighbours (screenshot check). Base styles expose the roles from
`DESIGN.md` as classes so views never set type by hand: `.rw-t-headline`, `.rw-t-figure`, `.rw-t-figure-sm`,
`.rw-t-title`, `.rw-t-body`, `.rw-t-small`, `.rw-t-caption`, `.rw-t-label`. Figures always include `tabular-nums`.

**Elevation**: `--shadow-none`, `--shadow-whisper` (today `--shadow`), `--shadow-float` (today `--shadow-lg`),
`--shadow-ring` (the inset 1–2 px rings used 10× in the calendar and segmented control).

**Layers** (replace the 14 numbers):

```
--z-base: 0  --z-raised: 1  --z-sticky: 10  --z-topbar: 30  --z-drawer: 50  --z-sheet: 60
--z-popover: 80  --z-modal: 90  --z-toast: 1000  --z-lock: 2000  --z-debug: 3000
```

**Motion**

```
--dur-instant: 0.12s  --dur-fast: 0.15s  --dur-base: 0.2s  --dur-slow: 0.24s  --dur-pulse: 1.2s
--ease-standard: cubic-bezier(0.2, 0, 0, 1)  --ease-out: ease-out
```

Under `prefers-reduced-motion: reduce`, `tokens/density.css` sets every `--dur-*` to `0.01ms` once; the nine
per-file reduced-motion blocks go away.

**Breakpoints.** CSS can't read custom properties inside `@media`, so breakpoints are a documented fixed set, checked
by a test (section 7):

| Name | Query | Meaning |
|---|---|---|
| `sm` | `max-width: 520px` | small phone: paired fields stack |
| `md` | `max-width: 900px` / `min-width: 901px` | phone/tablet ↔ desktop shell |
| `lg` | `min-width: 1200px` | wide desktop extras |
| `xl` | `min-width: 1440px` | very wide (Audit ledger beside its checks) |

600, 640 and 860 px fold into `sm`/`md`. Component-level reflow (equation, cards in Design mode, Overview side column)
uses **container queries** with named containers, so a component behaves the same in a narrow card on desktop as on
a phone.

---

## 4. Desktop and mobile

Runway is used with a mouse on a laptop and with a thumb on a phone (also as an Android APK). The design system
handles the difference in four places only, so components and views don't:

1. **Density tokens.** `tokens/density.css` overrides semantic space and size tokens under `(max-width: 900px)`
   (layout) and `(pointer: coarse)` (touch): `--size-control` → 44 px, `--space-row-y` up, `--fs-input` → 16 px
   (iOS zoom). A component written against tokens is touch-ready for free. A manual `data-density="compact"` on
   `<html>` is reserved for a later setting.
2. **Container queries in components.** Components react to the space they get, not the screen.
3. **Overlay strategy per form factor**, owned by one component each:
   | Need | Desktop | Phone |
   |---|---|---|
   | Edit a record | `Dialog` (centred) | `Dialog` full-height with sticky footer (open question: or `Sheet`) |
   | Day / item details | `Popover` or side panel | `Sheet` (bottom, swipe to close) |
   | Row / card actions | `Menu` (popover) | `Menu` as an action sheet |
   | Navigation | `Sidebar` | `TopBar` + `Drawer` |
   The view calls `Overlay.edit(…)` / `Overlay.menu(…)`; the component picks the form. `overlayHistory.js` (Back
   closes the overlay) stays the single place for history.
4. **Input affordances.** Hover-only reveals (the row trash icon) are a component option that is automatically visible
   under `(hover: none)`; no long-press-only actions (already a rule in `DESIGN.md`). Safe areas
   (`env(safe-area-inset-*)`) are applied by the shell components only.

Gestures (`core/gesture.js`, `ui/components/gestures.js`) stay as they are; the `Sheet` and `Calendar` components
consume them.

---

## 5. Component catalogue

Every element on screen should end up as one of these. "Today" is what it replaces. API sketches are options
objects; every component also accepts `class` (an escape hatch, linted to be rare) and `attrs` (aria, data).

### 5.1 Foundations

| Component | Today | Notes |
|---|---|---|
| `Icon({ name, size })` | `icon()` in `icons.js` (41 icons) | Size from `--size-icon*`, stroke from `--stroke-icon`. |
| Typography roles | scattered `h1`, `h2`, `.small`, `.muted`, `.mono` | `Text({ role, tone, as })` for the few cases a class isn't enough. |
| Layout primitives `Stack`, `Cluster`, `Grid`, `Spacer` | the 74 inline `style:` strings, `.acts`, `.cols` | `Stack({ gap: 'md' })` maps to `--space-stack-md`; removes every `margin-top` hack. |
| `VisuallyHidden` | the visually-hidden rule copied twice in `months.css` | One shared utility. |

### 5.2 Primitives

| Component | Variants / options | Today |
|---|---|---|
| `Button` | `variant: default · primary · ghost · danger`; `size: md · sm`; `icon`, `iconOnly` (requires `label` for aria), `disabled`, `pressed` | `btn`, `ibtn`, 42 raw `h('button')` |
| `Chip` / `Badge` | `tone: neutral · good · bad · warn · accent`; `interactive` | `chip`, `'chip acc qpick'`, `listchip`, `balchip` |
| `Amount` | `value`, `signed`, `tone: auto · plain`, `size` | `amt`, `.amt` spans, `.mono` |
| `ProgressBar` | `value`, `tone`, `label` | `bar` |
| `StatusDot` | `tone` | save state dot |
| `Switch` | `checked`, `label`, `onChange` | `toggle` field, in-plan switches |
| `Checkbox` / `Tick` | `checked`, `label`, `muted` | paid ticks in rows |
| `Segmented` | `options`, `value`, `size` | `segc`, `seg` field |
| `TextInput`, `NumberInput`, `PasswordInput`, `TextArea`, `DateInput`, `TimeInput` | `invalid`, `hint`, `prefix/suffix` | `fieldEl` branches in `form.js` |
| `MoneyInput` | currency from plan format | `moneyInp` |
| `Select` | `options`, `size: md · sm · pill` | `select` field, toolbar pill selects |
| `MonthPicker` | | `monthField` / `pickers.js` |
| `Link` | http(s) only (AGENTS rule 5) | `linkify` |
| `Spinner` / `Skeleton` | | ad-hoc "loading" texts (simulation, QR) |

### 5.3 Composites

| Component | Options | Today |
|---|---|---|
| `Field` | `label`, `hint`, `error`, `required`, control | label/hint markup inside `fieldEl` |
| `Form` / `FormSection` | `fields`, `columns: 1 · 2` (stacks at `sm`) | `formModal`, `.form`, `.form-sec` |
| `Card` | `title`, `subtitle`, `actions`, `tone: default · off`, `padding: md · none` | `card()`, `.card`, `.card-h` |
| `KpiTile` | `label`, `value`, `tone`, `sub` | `tile()` |
| `Row` / `MoneyRow` | `icon`, `title`, `detail`, `amount`, `paid`, `onOpen`, `actions`, `chips` | `row`, `prow`, ledger rows |
| `List` / `ListGroup` | `header`, `count`, `rows` | group headers with uppercase labels |
| `EmptyState` | `title`, `text`, `action` | `empty()` |
| `Note` / `Callout` | `tone: info · warn · bad` | `.note warn`, `monthNotes` |
| `Tabs` | `items`, `value`, `level: page · section` | `tabRow` |
| `Toolbar` (search, filters, sort) | as today | `listToolbar` |
| `DataTable` | as today | `dataTable` |
| `Legend` | `series` | `.legend` |
| `Menu` | `items` (with sections and dividers) | `ctxMenu`, `moreMenu`, `addMenu` |
| `Popover` | `anchor`, `placement` | `popover` |
| `Dialog` | `title`, `size: md · wide`, `footer`, `onClose`; `ConfirmDialog` | `modal`, `confirmModal` |
| `Sheet` | `snap points`, `onClose` | `sheet.js` |
| `Toast` | `tone`, `action` (Undo) | `toast` |
| `SortableList` | | `sortable`, `grip` |
| `PageHeader` | `title`, `subtitle`, `actions`, `tabs` | `page`, `tabbedPage` |

### 5.4 Shell

`AppShell`, `Sidebar`, `TopBar`, `NavItem`, `Drawer`, `SaveState`, `SearchBox`, `AddButton`. Built from the
primitives above; they own safe areas and the 900 px switch.

### 5.5 Domain components (stay in `src/ui/components/`, rebuilt on the system)

These carry Runway's meaning, so they are not generic, but they must use only tokens and primitives:
`MonthEquation` (signature), `Calendar` (full, compact, mini) and `calendarData`, charts (`cashChart`, `netBars`,
`sparkline`, `fanChart`, which read `--color-series-*` through `getComputedStyle` once per render, not hex), `DesignGrid`,
`PinPad` (lock), QR transfer screens, sync status card, simulation panels.

### 5.6 States every component documents

`default · hover · focus-visible · active/pressed · selected · disabled · loading · invalid · paid/muted`, in light and
dark, at desktop and phone density. Disabled is by colour, never opacity (`DESIGN.md`).

---

## 6. JavaScript conventions for components

```js
// src/ui/ds/button.js
/**
 * @file Button: the one button of the app. Variants and sizes are attributes; styling is src/styles/ds/button.css.
 */
export function Button({ label, onClick, variant = 'default', size = 'md', icon, iconOnly = false, disabled = false, attrs }) { … }
```

- Factories are PascalCase, take one options object, return an element built with `h()` (so `textContent` only,
  AGENTS rule 5). Labels arrive already translated (`$t` at the call site, as today).
- No component keeps references to old DOM nodes or adds a global listener without removing it (AGENTS performance
  rules); `Popover`, `Sheet`, `Dialog` own their cleanup.
- A dev-only `assertVariant(name, value, allowed)` throws on an unknown variant; the production build strips it like
  `debug.js`.
- Old helpers become thin wrappers during the migration: `btn(label, fn, 'primary sm', ic)` → parses the class string
  into `Button({ … })`. Call sites move over view by view; the wrappers are deleted in phase 6.
- `src/ui/ds/index.js` re-exports everything, so a view imports from one place.

---

## 7. Guard rails (keep it tokenised)

Following the existing pattern ("a unit test checks this" for storage access), add `tests/unit/designTokens.test.js`,
plain Node, no new dependency:

1. No hex, `rgb()`, `rgba()` or `hsl()` outside `src/styles/tokens/`.
2. No literal `px` in `padding`, `margin`, `gap`, `border-radius`, `font-size`, `font-weight`, `z-index`,
   `box-shadow`, `transition` outside `tokens/` (an allow-list for 1 px borders and SVG geometry).
3. Only the four named breakpoints appear in `@media`.
4. No `style:` property and no `h('button'` in `src/ui/views/` and `src/ui/modals/`.
5. Every token used is defined (catches typos such as `var(--space-card-pad)`).
6. `DESIGN.md` front-matter colours equal the values in `tokens/` (the two vocabularies can't drift again).

The test starts in **report mode** (prints counts, passes) and switches to **strict** per rule as each phase finishes,
so `npm run check` stays green throughout.

Visual safety net: a Playwright script `tests/regression/visual.ui.cjs` (Chromium is already used) takes screenshots
of every page and every dialog in light/dark × desktop (1280×800) / phone (390×844, `pointer: coarse`) with a fixed
made-up plan (no real data, per the fixtures rule) and compares them to a baseline with a pixel tolerance.

Catalogue: a dev-only page `#/ds` (registered only when `import.meta.env.DEV`, removed from the build like
`debug.js`) showing every token and every component in every state, with theme and density toggles. It is the
living documentation and the place to check a change before it hits the app.

---

## 8. Migration plan

Each phase is one or more commits on its own branch, `npm run check` green, visual diff reviewed.

| Phase | Work | Exit criteria |
|---|---|---|
| **0. Baseline** | Visual regression script and baseline; `designTokens.test.js` in report mode; record the counts of section 1. | Baseline screenshots committed (made-up data only). |
| **1. Tokens** | Create `tokens/` (primitives, semantic, dark, density) with **today's values**; `legacy.css` aliases old names to new; introduce `@layer`. | Zero visual diff. |
| **2. Literal sweep** | Replace literals with tokens file by file (a script in `scripts/` does the mechanical part: `8px` in `padding` → `var(--space-2)` …). Apply the proposed roundings in a separate, reviewed commit. Fold breakpoints, z-index, durations, weights. | Rules 1–3 and 5 of section 7 strict. Diffs only where a rounding was agreed. |
| **3. Foundations and primitives** | `src/ui/ds/` with Icon, Stack/Cluster/Grid, Button, Chip, Amount, ProgressBar, Switch, Segmented, inputs, Field. Old helpers delegate to them. Catalogue page up. | Every primitive in the catalogue in all states; zero visual diff in the app. |
| **4. Composites** | Card, KpiTile, Row/List, EmptyState, Note, Tabs, Menu, Popover, Dialog, Sheet, Toast, Form, PageHeader, Toolbar, DataTable on the system; overlay strategy of section 4. | Same. |
| **5. Views and domain** | Move views and modals over (one PR per menu group: Money, Plans and goals, Settings, Tools/Forecast/Simulation), removing inline styles and raw buttons. Rebuild domain components on primitives. Dissolve `features.css` into `ds/`, `domain/`, `shell/` and per-page files. | Rule 4 strict; `features.css` gone. `npm run perf` within budget. |
| **6. Clean up** | Delete `legacy.css`, the old helper wrappers and old classes; update `DESIGN.md` (token names), `AGENTS.md` ("Where is…?", recipes: "Add a component", "Add a token") and `src/types.js` if option types are added. | All guard rails strict; no `legacy` names left. |

Order inside phase 5: start with the pages most used on phones (Overview, Month planner, Calendar), because they
prove the density tokens.

---

## 9. Performance

- Custom properties cost nothing measurable at this size; components are plain functions, as today.
- CSS size should **shrink** (duplicated rules in `features.css`, nine reduced-motion blocks, per-view one-offs).
  Track the built file size in phase 0 and report it per phase.
- `npm run perf`, `perf:calendar` run at the end of phases 3, 4 and 5; budget under 50 ms at 4x slowdown stays.
- Charts read series colours once per render through `getComputedStyle`, not per point.

---

## 10. Risks

| Risk | Mitigation |
|---|---|
| Visual regressions from rounding odd values | Rounding is its own commit, checked with screenshots, reverted per value if it hurts. |
| Big-bang churn | Aliases and wrapper helpers let old and new code run side by side; one view at a time. |
| Calendar (1,400 lines of JS, 880 of CSS) is the riskiest piece | Migrated last within phase 5, behind its existing suites (`calendar.ui.cjs`, `calendar.touch.ui.cjs`). |
| `@layer` changes specificity results | Introduced in phase 1 with zero-diff exit criterion. |
| Contrast drift | Rule 6 plus the existing `a11y.ui.cjs` suite; new semantic colours documented with their ratios as today. |
| Accidental logic edits | Changes are limited to `src/ui/` and `src/styles/`; a reviewer checks the diff touches nothing else. |

---

## 11. Decisions needed before phase 1

1. **Prefix**: `rw-` for component classes (recommended), or no prefix?
2. **Roundings**: accept the 4 px scale (button padding 7×13 → 8×12, card padding 18 → 16, toast radius 10 → 12,
   weights 450/500/750 folded)? Recommended yes, each checked by screenshot.
3. **Phone editing**: keep centred dialogs on phones, make them full-height, or move edits into bottom sheets?
   Recommended: full-height dialog first (least change), sheet later if wanted.
4. **Source of truth**: CSS tokens as the source with a test against `DESIGN.md` (recommended, no build step), or a
   `tokens.json` that generates both?
5. **Density setting**: expose "compact / comfortable" to the person later, or keep density automatic?

---

## 12. Why our own, and not an existing library

We looked at ready-made systems first. Each one clashes with a constraint in `AGENTS.md`, or costs more than it saves:

| Option | What it is | Why not |
|---|---|---|
| Bootstrap | CSS framework + JS widgets | ~25 KB of CSS we would mostly override to match `DESIGN.md`; its look is the generic "admin panel" that `DESIGN.md` rejects; its JS needs Popper; nothing for our calendar, month equation or bottom sheet. |
| Tailwind | Utility classes generated at build time | Allowed as a dev tool, but it puts styling into class strings in the views (the opposite of "change a component once"), and it would need rewriting all ~900 class uses for no visual gain. |
| Shoelace / Web Awesome, Material Web, Fluent | Web-component libraries | Runtime JavaScript dependencies (breaks constraint 1), larger file, shadow DOM makes our tokens and the CSP harder, and they bring their own brand. |
| Pico, Water.css | Classless CSS | Too small: styles plain HTML, has no components for a finance app. |
| Open Props | A file of CSS variables only | Closest fit, but we only need the idea: we can write our own scale in the same style, with no extra file to vendor. |

**Most of the work is the same either way.** The cost is moving 5,000 lines of CSS and ~900 class uses onto one
system. With a library we would do that *and* restyle the library to look like Runway.

**What we borrow instead:** Bootstrap's idea of a full component list with a documentation page (our `#/ds`
catalogue), Tailwind's 4 px spacing scale, Open Props' token naming, and the browser's own `<dialog>` and `popover`
features where they can replace custom code.
