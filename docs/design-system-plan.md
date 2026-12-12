# Design system migration plan

The working plan for moving Runway onto the design system described in [`DESIGN_SYSTEM.md`](../DESIGN_SYSTEM.md).
**This is a living document**: tick the boxes, fill in the status table, add notes and decisions as the work lands.
When this plan and `DESIGN_SYSTEM.md` disagree about *what* the system is, `DESIGN_SYSTEM.md` wins; this file says
*how and in what order* we get there.

| Document | Role |
|---|---|
| `DESIGN_SYSTEM.md` | The specification: tokens, palette, components, layout, JSX, rules. |
| **`docs/design-system-plan.md`** (this file) | The plan: phases, checklists, status, decisions, notes. |
| `DESIGN.md` | The brand: what Runway should feel like. |
| `AGENTS.md` | Project rules every step must keep (offline, no runtime dependency, `$t()`, `textContent`, layers). |

## How to use this document

- **Before starting a task**: set its phase to 🔵 in the status table and put the branch name next to it.
- **While working**: tick boxes as they are done (`- [x]` in lists, ⬜ → ✅ in tables), not at the end. Write anything surprising under
  [Notes](#notes) with the date.
- **When a choice is made** that changes the plan or the spec: add a row to the [decision log](#decision-log), and
  update `DESIGN_SYSTEM.md` in the same branch if the spec changed.
- **When a phase ends**: update the "Now" column of the [baseline](#1-baseline) and set the phase to ✅.
- Status marks: ⬜ not started · 🔵 in progress · ✅ done · ⏸ paused · ❌ dropped.

---

## Contents

- [0. Status](#0-status)
- [1. Baseline](#1-baseline)
- [2. Ground rules for every step](#2-ground-rules-for-every-step)
- [Phase 0: Safety net](#phase-0-safety-net)
- [Phase 1: Tooling (JSX and palette)](#phase-1-tooling-jsx-and-palette)
- [Phase 2: Tokens](#phase-2-tokens)
- [Phase 3: Foundations and layout](#phase-3-foundations-and-layout)
- [Phase 4: Primitives](#phase-4-primitives)
- [Phase 5: Composites](#phase-5-composites)
- [Phase 6: App shell](#phase-6-app-shell)
- [Phase 7: Views and modals](#phase-7-views-and-modals)
- [Phase 8: Domain components](#phase-8-domain-components)
- [Phase 9: Clean-up and strict mode](#phase-9-clean-up-and-strict-mode)
- [Templates: done checklists](#templates-done-checklists)
- [Testing the migration](#testing-the-migration)
- [Risks](#risks)
- [Decision log](#decision-log)
- [Open questions](#open-questions)
- [Notes](#notes)

---

## 0. Status

| Phase | What | Visible change? | Status | Branch / PR |
|---|---|---|---|---|
| 0 | Safety net: failing test, screenshots, guard-rail test, perf baseline, test approach | No | ✅ | `feature/design-system` |
| 1 | Tooling: JSX build, palette generator | No | ✅ | `feature/design-system` |
| 2 | Tokens: new token files, literal sweep, palette switch, roundings | **Yes** (2c palette, 2d roundings) | ✅ | `feature/design-system` |
| 3 | Foundations and layout: base styles, `Icon`, text roles, `Page`, `Stack`, `Inline`, `Split`, `Columns`, `Grid`, `Spacer`, catalogue | No | ✅ | `feature/design-system` |
| 4 | Primitives: `Button` … `Field` | Small (phone budget rows, 44px fields on touch) | ✅ | `feature/design-system` |
| 5 | Composites: `Card` … `Toast` | Small (phone dialogs and menus are bottom sheets) | ✅ | `feature/design-system` |
| 6 | App shell | No | ⬜ | |
| 7 | Views and modals to JSX and components | Small | ⬜ | |
| 8 | Domain components: equation, design grid, charts, calendar, lock, QR, sync, simulation | No | ⬜ | |
| 9 | Clean-up: remove old names, strict guard rails, docs | No | ⬜ | |

Phases 0–2 run in order. From Phase 3 on, a component can start as soon as what it uses exists, and a view in Phase 7
can start once the components it needs are done.

---

## 1. Baseline

Measured on 2026-12-11 on `master` at `4324c08` (later commits are documentation only). Update "Now" at the end of
every phase.

| Measure | Baseline | Target | Now |
|---|---|---|---|
| CSS source | 5,053 lines in 19 files, ~929 rule blocks | Smaller; no file ordered by date | 5,053 lines |
| CSS minified (bundled `main.css`) | 68.5 KB | ≤ 68.5 KB | 68.5 KB |
| `dist/index.html` | 572 KB (195 KB gzip) | ≤ baseline | 572 KB |
| `dist/runway-money-planner.html` | 809 KB | ≤ baseline | 809 KB |
| Colour tokens per theme | 31 (64 hex values in `tokens.css`) | 19 interface colours + generated palette | 31 |
| Literal colours outside tokens | 3 (`#fff` in `features.css`; `#fff`, `#000` in `sync.css`); `color-mix()` on tokens in `calendar.css` and `sim.css` | 0 | 3 |
| Distinct spacing values (padding, margin, gap) | 26 (top: 8px ×95, 6px ×79, 10px ×71, 4px ×57, 12px ×43, 2px ×41) | 11 steps | 26 |
| Radius values | 2 tokens + literals (6px ×13, 8px ×10, 99px ×7, 999px ×4, 4px ×6, 3px, 2px, 10px, 14px, 16px) | 6 tokens | |
| Font weights | 9 (400–750), all literal | 4 tokens | 9 |
| `z-index` values | 14 (1 … 3000) | 8 tokens | 14 |
| Media query widths | 8 (520, 600, 640, 860, 900, 901, 1200, 1440) + 3 container queries | 4 named, in `em` | 8 |
| Durations and easings | ~9 | 4 durations + 1 easing | ~9 |
| Inline styles in JS | 83 (74 fixed `style: '…'`, 9 computed `` style: `…` ``) | 0 fixed | 83 |
| Raw `h('button'` | 42 (13 in views and modals, 26 in components, 3 in `lock.js`) | 0 outside `ds/` | 42 |
| `btn()` / `ibtn()` calls | 161 | 0 (all `<Button>`) | 161 |
| Page-specific grids | 8 (`cols`, `cols lead`, `settings-cols`, `audit-grid`, `rgrid`, `lang-grid`, `ov-side`, design grid) | 0 | 8 |
| UI code | `views/` 8,709 lines in 24 files; 22 modals; 23 components | Views a third to a half shorter | |
| Unit tests | 527, **1 failing on master** (Phase 0) | All passing | 527/527 (526 + guard rails) |
| Browser suites | 14 in `tests/regression/` | All passing | 15 (+ `visual.ui.cjs`: 170 screens) |
| CSS selectors used by tests and scripts | 119 distinct (`.cal-d` 53, `.row` 36, `.cal-e` 27, `.card` 22, `.mpop` 20, `.kpi` 17 …) | Roles, labels or `data-test` | 119 |

Largest UI files, where most of the work is:

| File | Lines | Notes |
|---|---|---|
| `components/calendar.js` | 1,403 | plus `calendar.css` 880 lines; 7 raw buttons; riskiest piece |
| `views/overview.js` | 983 | 13 cards, 7 rows, 5 inline styles, arrangeable (Design mode) |
| `views/months.js` | 972 | 16 buttons, 13 chips, 1 raw button |
| `views/simulation.js` | 760 | loaded on demand (`lazySimulation` in `vite.config.js`) |
| `components/designGrid.js` | 747 | Design mode; 3 raw buttons, 3 inline styles |
| `components/charts.js` | 598 | SVG; series colours |
| `modals/qrTransfer.js` | 597 | in the on-demand QR bundle; 3 inline styles |
| `ui/lock.js` | 505 | lock screen; 3 raw buttons |
| `components/calendarData.js` | 492 | data only, builds no DOM: little or no change |
| `modals/trip.js` | 456 | its own form (not `formModal`); 3 inline styles |

---

## 2. Ground rules for every step

- **Branches**: `feature/ds-<topic>` for new pieces, `fix/ds-<topic>` for fixes, `docs/ds-<topic>` for documents,
  `chore/ds-<topic>` for tooling. Never `claude/…`. One step per branch; small pull requests.
- **Commits**: no co-author lines.
- **No logic changes.** Only `src/ui/`, `src/styles/`, `build/`, `design/`, `scripts/`, tests and docs change. A diff
  touching `core/`, `models/`, `logic/`, `services/` or `state/` needs a reason in the PR description.
- **Every step**:
  - [ ] `npm run check` passes (lint, unit tests, build).
  - [ ] Screenshot comparison reviewed: no change, or only the agreed change.
  - [ ] The browser suites for the touched area pass (`npm run test:ui`, or the single suite).
  - [ ] `npm run perf` within budget when a view, the calendar or `h()` changed.
  - [ ] This plan updated (boxes, status, notes); `DESIGN_SYSTEM.md` updated if the spec changed.
- **Old and new side by side.** Old helpers (`btn`, `card`, `row` …) become thin wrappers around the new components
  until Phase 9, so every page keeps working while it waits for its turn.
- **Two themes, two sizes** on every visual change: light and dark, desktop (1280×800) and phone (390×844, touch).

---

## Phase 0: Safety net

Goal: be able to prove that a change looks the same, before changing anything.

- [x] **Fix the failing unit test on master.** `tests/unit/activity.test.js`, "switching plans, clearing the log and
      erasing everything are written down too", fails on every run on Node 22.23: work that continues after the test
      ends reaches `localStorage` ("ReferenceError: localStorage is not defined"). Done: the cause was a real bug in
      `clearCopies()` (`services/storage.js`), which read `localStorage` outside its `try`, so erasing data also threw
      where a browser blocks storage. Now guarded; all unit tests pass.
- [x] **Visual regression suite** `tests/regression/visual.ui.cjs` (`npm run test:visual`, how to use it in
      `docs/testing.md`). Sample plan, fixed clock, animations stopped, no new dependency (PNGs compared on a canvas in
      Chromium):
  - [x] Pages: Welcome, Overview, Month planner (list, Day by day, calendar), My calendar, Accounts, Income and bills,
        Subscriptions, Transactions, Trips, Wishlist, Goals, Loans, Review, Audit, every Forecast, Tools and Settings
        tab (read from the app, so new tabs are covered).
  - [x] Overlays: form dialog (goal), trip dialog, balances, confirm, a row's dialog (keyboard), row menu, add menu,
        search (Ctrl K), toast, the calendar day sheet (phone only).
  - [ ] Still missing: lock screen, PIN, QR and import preview dialogs, Simulation (each needs setup; add them when
        their phase comes, at the latest before Phase 8).
  - [x] Matrix: light/dark × desktop 1280×800 / phone 390×844 with touch: **170 screens, about 80 seconds**.
  - [x] Baseline taken per machine with `--update` from the starting commit, **not committed** (see decision log).
  - [x] Strict comparison: any pixel off by more than 8/255 counts. Verified: two runs of the same code give 170/170
        identical, and a 1px radius change is caught.
- [x] **Guard-rail test** `tests/unit/designTokens.test.js` in **report mode** (prints counts with `npm test`, fails
      only for rules listed in its `STRICT` set, empty for now). First output under Notes.
- [x] **Perf baseline**: `node scripts/perf.cjs heavy 4 <heavy.json> dist-test/index.html` with
      `node scripts/heavy-data.mjs > heavy.json` (the private `real.json` is not needed), and `perf-calendar.cjs heavy 4`.
      Numbers under Notes. Compare later runs on the same machine only.
- [x] **Agree the test approach**: tests are updated together with the code they cover, and every component gets its own design system tests ([Testing the migration](#testing-the-migration)).
- [x] **Dead CSS removed**: `.nowgrid` and `.nav .sep` were styled but never written by any code. The guard rails' "unused CSS classes" and "undefined tokens" rules are **strict** from now on (both at 0).

Exit: screenshots and the guard-rail report each run with one command; all tests green.

---

## Phase 1: Tooling (JSX and palette)

Goal: the two build pieces the system needs, with no visible change.

### 1a. JSX

- [x] `src/ui/dom.js`: `h()` accepts a function as `tag` and calls it with `{ ...props, children }`; add `Fragment`.
      Unit test for both.
- [x] `vite.config.js`: `esbuild: { jsx: 'transform', jsxFactory: 'h', jsxFragment: 'Fragment' }`. Check the built file
      contains only the transformed calls.
- [x] `vite.config.js` `collectTexts()`: read `.jsx` as well as `.js`, or translator texts go missing. Compare
      `dist/i18n-texts.json` before and after.
- [x] `tests/unit/migrations.test.js` ("only services/storage.js touches the browser storage"): walk `.jsx` files too.
- [x] `eslint.config.js`: include `src/**/*.jsx` with `parserOptions.ecmaFeatures.jsx`; decide how nesting depth is
      checked (open question) without adding a plugin unless agreed. *(Our own rule `runway/jsx-max-depth` in
      `build/eslintRules.js`, plus ESLint's `no-nested-ternary`, for `.jsx`; the guard-rail test runs the same rule.)*
- [x] `npm run format` and `npm run lint` globs cover `.jsx`.
- [x] Prove it on one small file with no visible change (`components/info.js`, 39 lines, or `views/subs.js`,
      143 lines). *(`components/info.jsx`.)*
- [x] Unit tests load `.jsx` too: `tests/unit/helpers/jsx.js` registers a Node loader hook that compiles `.jsx` with
      esbuild, the same settings as the build (`npm test` runs with `--import`).
- [x] `AGENTS.md`: a JSX note (where `.jsx` is used, `h` as factory, the safety rules unchanged).

### 1b. Palette generator

- [x] `build/radixColors.js`: Radix Colors 3.0.0 scales (light and dark, steps 1–12, black alpha), copied unchanged,
      with the MIT licence and source at the top. Dev-time only.
- [x] `design/palette.json` as in `DESIGN_SYSTEM.md` §4.1 (Slate, Indigo, Jade, Tomato, Amber; charts Blue, Teal,
      Orange, Violet, Plum; `overrides`).
- [x] `build/palette.js` and `npm run palette`: writes `src/styles/tokens/palette.css` (`--gray-*`, `--accent-*`,
      `--good-*`, `--bad-*`, `--warn-*`, `--accent-contrast`, `--warn-contrast`, `--chart-*`, black alpha; light in
      `:root`, dark in `:root[data-theme='dark']`) with a "generated, do not edit" header.
- [x] `tests/unit/palette.test.js`: the generated file is current, and the contrast pairs of `DESIGN_SYSTEM.md` §11
      pass in both themes (closest expected: amber text on surface 4.61, dark focus ring 3.38).
- [x] `palette.css` is **not imported yet**; step 2c switches to it.

Exit: a `.jsx` file builds and renders; `npm run palette` regenerates an identical file; all tests green.

---

## Phase 2: Tokens

Goal: every value in the CSS comes from a token. Four steps, so each visible change is on its own.

### 2a. New token files with today's values (no visible change)

- [x] `src/styles/tokens/scale.css` (space, size, radius, type, weights, line heights, tracking, borders, shadows,
      z, motion), `semantic.css` (19 colours, layout spacing) and `density.css` (phone, touch, reduced motion), **with
      today's values** (for example `--color-accent: #2457d6` for now).
- [x] `src/styles/tokens/legacy.css`: old names point at new ones (`--accent: var(--color-accent)`,
      `--r: var(--radius-lg)`, `--s-cash: var(--chart-cash)` …), so no rule has to change yet.
- [x] `main.css`: `@layer tokens, base, ds, domain, shell, pages, a11y;` with today's files placed in layers
      (tokens → `tokens`, `a11y.css` → `a11y`, the rest → `pages` for now). Zero screenshot difference.
- [x] Old `tokens.css` emptied into the new files.

### 2b. Literal sweep (no visible change)

A script does the mechanical part (a value that equals a token becomes that token); anything without an exact token
is listed for 2d. The script was a one-off and is not kept (no dead code); the rule it applied is in the Notes.

| File | Lines | Done |
|---|---|---|
| `base.css` | 91 | ✅ |
| `layout.css` | 299 | ✅ |
| `components.css` | 627 | ✅ |
| `forms.css` | 192 | ✅ |
| `pickers.css` | 78 | ✅ |
| `overlays.css` | 123 | ✅ |
| `months.css` | 399 | ✅ |
| `charts.css` | 190 | ✅ |
| `calendar.css` | 880 | ✅ |
| `agenda.css` | 150 | ✅ |
| `sim.css` | 155 | ✅ |
| `features.css` | 1,079 | ✅ |
| `design.css` | 242 | ✅ |
| `pwa.css` | 65 | ✅ |
| `sync.css` | 90 | ✅ |
| `lock.css` | 92 | ✅ |
| `a11y.css` | 186 | ✅ |

- [x] `z-index` → `--z-*`; durations → `--dur-*`; the nine reduced-motion blocks → one. *(The `--dur-*` tokens go to
      0.01ms in `density.css`; the rules that stop movement outright are one block in `a11y.css`, because a rule in
      the `tokens` layer would lose to the page rules.)*
- [x] Media queries → the four named `em` breakpoints (600 and 640 → `sm`; 860 → `md`; 901 → `md` minimum).
- [x] Guard-rail rules "literal colours" and "undefined tokens" switched to **strict**.

### 2c. Palette switch (visible change, own PR)

- [x] Import `palette.css`; point `semantic.css` at palette steps (`--color-accent: var(--accent-9)` …) as in
      `DESIGN_SYSTEM.md` §4.2.
- [x] `--muted` and `--faint` → `--color-text-muted`; calendar tints and edges → `--bad-2/6`, `--warn-2/6`; `--knob`
      → white / `--gray-12`; series → `--chart-*`.
- [x] Chips and notes: text in step 12 on soft fills.
- [x] Review every screenshot in both themes; run `a11y.ui.cjs`; update the `DESIGN.md` front matter colours from
      the palette. *(`palette.test.js` now fails when they differ; `contrast.test.js` removed, the palette test checks
      the same pairs. `config.js` and the `theme-color` tags follow the palette.)*
- [x] Decision log: palette accepted as is, or with overrides. *(Accepted as is, 2026-12-12.)*

### 2d. Roundings and units (visible change, own PR)

- [x] Spacing onto the 11-step `rem` scale. Place by place, 6px → 4 or 8 and 10px → 8 or 12; list under Notes
      anything that looked wrong and how it was settled.
- [x] Radius (6 → 4, 10 → 12, 14 → 16, 99px → pill), weights (450/500 → 550, 600/680 → 650, 750 → 700), font sizes to
      whole pixels in `rem`.
- [x] Sizes in `rem` (controls, icons, sidebar, dialogs); hairlines, focus ring and shadows stay `px`. *(Where today's
      size equals a size token. The rest of the component sizes, such as the phone button's 38px, move with their
      component in Phases 4–8.)*
- [x] Guard-rail rules "literal scale values", "rem not px" and "named breakpoints" switched to **strict**. *(Strict:
      spacing, radius, font sizes, weights, z-index, durations, shadows, breakpoints. "rem not px" for sizes waits
      for the components.)*

Exit: no literal values outside `tokens/`; palette generated; screenshots reviewed and accepted.

---

## Phase 3: Foundations and layout

- [x] `src/styles/base/`: `reset.css`, `type.css` (text roles `.rw-t-*`, `.rw-num`), `focus.css`, `utilities.css`
      (`.rw-visually-hidden`, replacing the two copies in `months.css`; `.rw-truncate`). *(One copy replaced; the
      other hides the Month planner's title on phones only, inside a media query, so it stays. The old text helpers
      `.num`, `.muted`, `.small`, `.tiny`, `.good`, `.bad`, `.warn` moved to `helpers.css` in the `pages` layer, where
      they were: in `base` a page rule could start beating them. `.ico` is in `ds/icon.css`.)*
- [x] `src/ui/ds/index.js` and `assertVariant` (a development-only check, dropped from the normal build).
- [x] `Icon` (wraps `icons.js`, 41 icons).
- [x] `Text`, only for cases a role class can't cover.
- [x] `Page` (heading, width, padding, rhythm, safe areas, `content-visibility`). *(The head, as `.rw-page__head`,
      `__title`, `__subtitle`, `__actions`. Width, padding, safe areas and `content-visibility` stay on `main` and
      `main .card` until the shell moves (Phase 6): until then `Page` returns its parts without a wrapper, so pages
      look the same. The tab row's place in the head stays in `features.css`, beside `.subnav`, until `Tabs`.)*
- [x] `Stack`, `Inline`, `Split`, `Columns`, `Grid`, `Spacer`, using container queries. *(Intrinsic sizing
      instead: `flex-wrap` with `flex-basis`, CSS `columns`, `minmax`. Same result, wherever they sit, with less CSS.)*
- [x] `page()`, `tabbedPage()` and `designPage()` in `components/layout.js` delegate to `Page`.
- [x] `tests/regression/ds.ui.cjs` and `npm run test:ds` set up with the first components; added to `npm run test:ui`.
- [x] Catalogue page `#/ds`, development builds only (dropped from the normal build like `src/debug.js`): tokens
      (swatches, scales), every component in every state, theme and density switches. *(In development and test
      builds; the normal build has none of it, checked on the built file. A theme switch; the density switch waits for
      the density question.)*

Exit: the catalogue shows foundations and layout; existing pages render through `Page` with no screenshot change.

---

## Phase 4: Primitives

Each uses the [component checklist](#component-done). The old helper becomes a wrapper in the same branch.

| Component | Replaces | Notes | Done |
|---|---|---|---|
| `Button`, `IconButton` | `btn`, `ibtn`, `.btn*` | the 188 calls keep working through the wrappers; 35 hand-built buttons use `btnClass()` until Phase 7 | ✅ |
| `Chip` | `chip`, `.chip*` | `acc` → `accent`, `over` → `bad`; filter chips use `chipClass()` | ✅ |
| `Amount` | `amt`, `.amt` | formatting stays in `core/format.js` | ✅ |
| `ProgressBar`, `ProgressRow` | `bar`, `prow` | the width is an allowed runtime style; fixes `.prow .top` taking the phone top bar's rules | ✅ |
| `StatusDot` | save and sync dots | the save dot; the sync state is an icon | ✅ |
| `Switch` | `.switch`, `toggle` field | includes "In plan" on trips and wishes; announced as `switch` | ✅ |
| `Checkbox`, `Tick` | ticks in rows | today's box kept | ✅ |
| `Segmented` | `segc`, `seg` field | `aria-pressed` kept | ✅ |
| `TextInput`, `NumberInput`, `PasswordInput`, `TextArea`, `DateInput`, `TimeInput` | `.inp`, `fieldEl` branches in `form.js` | 16px text and 44px on touch; no `DateInput` (days use `MonthPicker`) | ✅ |
| `MoneyInput` | `moneyInp` | | ✅ |
| `Select` | `select` field, toolbar pills | the field; toolbar pills became `ToolbarSelect` (Phase 5) | ✅ |
| `MonthPicker` | `monthField`, `pickers.js` (4 raw buttons) | opens in `Popover` (Phase 5); arrow keys and a phone sheet come with the picker's own move (Phase 8) | ✅ |
| `Field` | `.fld`, `.fld-l`, `.fld-h` | | ✅ |
| `Spinner`, `Skeleton` | loading texts | not built: no screen waits long enough today (§8.34) | ⏭ |

---

## Phase 5: Composites

| Component | Replaces | Notes | Done |
|---|---|---|---|
| `Card` | `card`, `.card`, `.card-h` | `tone: 'off'` replaces `.card.off`; `main .rw-card` keeps `content-visibility` | ✅ |
| `KpiTile` | `tile`, `.kpi` | and `Tile` (`.tiles`); eight hand-built KPI rows moved too | ✅ |
| `Row`, `List`, `ListGroup` | `row`, `.row`, `.rows`, `.grp-h`, `.grp-toggle` | 55 test selectors moved with them; the month planner's folding group titles are `ListGroup` with `onToggle` | ✅ |
| `EmptyState` | `empty`, `.empty` | | ✅ |
| `Note` | `.note*` | notes built with `h()` take `noteClass()`; the tone also colours the text (the old `.warn` helper did); `monthNotes.js` inline styles left for Phase 7 | ✅ |
| `Tabs` | `tabRow`, `.subnav`, `.sectabs` | levels `page` and `menu`; edges as `data-more` | ✅ |
| `Toolbar` | `listToolbar`, `.lbar*`, `.listchip`, `.lbar-select` | `Toolbar`, `ToolbarSearch`, `ToolbarButton`, `ToolbarSelect`, `ToolbarCount`; Transactions uses them too | ✅ |
| `DataTable` | `dataTable`, global `table`/`th`/`td` rules | scoped to `.rw-table`; `tr.dim` stays a page rule so it still mutes a coloured amount | ✅ |
| `Legend` | `.legend`, `.legend.static` | the cash chart's month range keeps its pill look in `charts.css` | ✅ |
| `Menu`, `Popover` | `ctxMenu`, `popover`, `.mpop*`, `.menu-h`, `.menu-sep` | an action sheet on touch phones (visible change); `moreMenu` and `addMenu.js` go through `ctxMenu`; the month grid's own classes (`.mpop-g`, `.mpop-f`, `.dpop-g`) move with `MonthPicker` in Phase 8 | ✅ |
| `Dialog`, `ConfirmDialog` | `modal`, `confirmModal`, `.modal-h|b|f|e`, `.narrow` | a bottom sheet on phones sized to the form, swipe down to close (visible change); search docks at the top | ✅ |
| `Form`, `FormSection`, rebuilt `formModal` | `form.js` (14 field types), `.form`, `.form-sec`, `.form-err` | `formModal` builds `Dialog` + `Form` + `FormSection` + `FormError`; custom modals use the classes until Phase 7 | ✅ |
| `Sheet` | `sheet.js`, `.sheet*` in `calendar.css` | the calendar's day content keeps its own classes | ✅ |
| `Toast` | `toast`, `.toast*` | a failure is `role="alert"` | ✅ |
| `SortableList` | `sortable`, `grip`, `.grip`, `.drag` | the dragged row is `data-dragging`; the live announcement comes later | ✅ |
| `PageHeader` | heading part of `page()` | for the lock and welcome screens | ✅ |

Results (2026-12-12): unit tests 583 pass; `ds.ui.cjs` 62 checks (lists, tables, menus, popovers, dialogs, toasts,
the phone sheet and its swipe). Screenshots against the Phase 4 commit: 154 same, 16 changed, all on phones and all
intended: the five dialogs and search (bottom sheet; search at the top) and the two menus (action sheet). Every other
browser suite ends exactly as on Phase 4 (same passes, same failures that predate the plan).

---

## Phase 6: App shell

- [ ] `AppShell`, `Sidebar`, `TopBar`, `Drawer`, `NavItem`, `NavGroup`, `SaveState`, `SearchBox`, `AddButton`,
      `Minibar`. Today in `app.js` (492 lines), `menu.js`, `addMenu.js`, `features.css` (`.side`, `.nav*`) and
      `layout.css`.
- [ ] Safe areas only in the shell, `Dialog` and `Sheet`.
- [ ] `overlayHistory.js` stays the single owner of Back; every overlay component registers there.
- [ ] `AppFooter` in the sidebar foot and the phone menu (Privacy, Terms, Licences, Privacy choices, version).
- [ ] `LegalPage`, `Prose`, `Banner`, `ConsentBanner` (DESIGN_SYSTEM.md §8.36), in the catalogue with sample text.
      The pages' texts and the consent step for Drive sync come with the feature that adds them (the owner writes the
      policy); this phase builds the components and the `#/privacy`, `#/terms`, `#/licences` addresses only if a text
      exists by then.

---

## Phase 7: Views and modals

Each view uses the [view checklist](#view-done). Waves go from simple (to prove the pattern) to heavy. "Styles" is
inline styles to remove; "Btn" is raw `h('button')`.

### Wave 1: prove the pattern

| View | Lines | Styles | Btn | Notes | Done |
|---|---|---|---|---|---|
| `subs.js` | 143 | 1 | 0 | list page | ⬜ |
| `goals.js` | 195 | 0 | 0 | tiles and cards → `Grid` and `Split` | ⬜ |
| `recurring.js` | 272 | 1 | 0 | list page, arrangeable | ⬜ |
| `items.js` | 268 | 0 | 2 | Transactions list | ⬜ |

### Wave 2: most used on phones

| View | Lines | Styles | Btn | Notes | Done |
|---|---|---|---|---|---|
| `overview.js` | 983 | 5 | 0 | arrangeable; `ov-side` → `Split`; `overview.ui.cjs` | ⬜ |
| `months.js` | 972 | 0 | 1 | month equation, minibar, many chips | ⬜ |
| `accounts.js` | 380 | 4 | 0 | arrangeable | ⬜ |

### Wave 3: plans, goals, reports

| View | Lines | Styles | Btn | Notes | Done |
|---|---|---|---|---|---|
| `trips.js` | 439 | 2 | 0 | arrangeable; cards and list views | ⬜ |
| `wishes.js` | 409 | 3 | 0 | arrangeable | ⬜ |
| `loans.js` | 324 | 5 | 0 | arrangeable | ⬜ |
| `review.js` | 346 | 4 | 0 | | ⬜ |
| `audit.js` | 214 | 1 | 0 | `audit-grid` → `Split` (side first below `xl`) | ⬜ |
| `forecast.js` | 426 | 6 | 0 | tabs; wide tables | ⬜ |
| `tools.js` | 361 | 5 | 0 | tabs | ⬜ |

### Wave 4: settings and first run

| View | Lines | Styles | Btn | Notes | Done |
|---|---|---|---|---|---|
| `settings.js` | 408 | 5 | 2 | `settings-cols` → `Columns` | ⬜ |
| `calendarSettings.js` | 312 | 0 | 0 | | ⬜ |
| `language.js` | 307 | 2 | 0 | `lang-grid` → `Grid` | ⬜ |
| `security.js` | 402 | 0 | 0 | | ⬜ |
| `storageSettings.js` | 202 | 4 | 0 | | ⬜ |
| `syncSettings.js` | 322 | 5 | 0 | | ⬜ |
| `welcome.js` | 77 | 5 | 0 | `PageHeader`, display type | ⬜ |

### Wave 5: heavy screens (after the Phase 8 pieces they need)

| View | Lines | Styles | Btn | Notes | Done |
|---|---|---|---|---|---|
| `agenda.js` | 156 | 0 | 0 | full page around `Calendar` | ⬜ |
| `simulation.js` | 760 | 2 | 0 | still loaded on demand: check `lazySimulation` still splits it | ⬜ |

### Modals

Modals built on `formModal` moved when `formModal` was rebuilt in Phase 5 (`Dialog` + `Form`). The screenshots cover
the goal, trip, balances and row windows and the question; check each of the others in its Phase 7 pass:

- [ ] `account.js`, `change.js`, `entry.js`, `goal.js`, `item.js`, `loan.js`, `recurring.js`, `wish.js`
- [ ] `simOverride.js`, `backup.js`, `settings.js` (new plan in three steps), `appointment.js`

Custom modals, one by one:

| Modal | Lines | Styles | Btn | Done |
|---|---|---|---|---|
| `trip.js` | 456 | 3 | 1 | ⬜ |
| `balances.js` | 292 | 4 | 1 | ⬜ |
| `qrTransfer.js` | 597 | 3 | 1 | ⬜ (stays in the on-demand QR bundle) |
| `importPreview.js` | 145 | 1 | 1 | ⬜ |
| `agendaSettings.js` | 225 | 0 | 2 | ⬜ |
| `applyDrafts.js` | 210 | 0 | 0 | ⬜ |
| `scenario.js` | 203 | 0 | 0 | ⬜ |
| `search.js` | 199 | 0 | 0 | ⬜ |
| `pin.js`, `pinPicker.js` | 93, 165 | 1, 0 | 1, 0 | ⬜ |

---

## Phase 8: Domain components

| Component | Today | Lines | Notes | Done |
|---|---|---|---|---|
| `MonthEquation` | `monthEquation.js` | 70 | container query at 47.5rem; pulse on change | ⬜ |
| `DesignGrid` | `designGrid.js`, `design.css` | 747 + 242 | 6 arrangeable pages (accounts, loans, overview, recurring, trips, wishes); drag positions are runtime styles | ⬜ |
| Charts | `charts.js`, `charts.css` | 598 + 190 | colours from `--chart-*` read once per render; `Legend` | ⬜ |
| `Calendar` | `calendar.js`, `calendarData.js`, `agendaData.js`, `calendar.css`, `agenda.css` | 1,403 + 880 | last; 7 raw buttons; suites `calendar.ui.cjs`, `calendar.touch.ui.cjs`, `agenda.ui.cjs`; `perf:calendar` | ⬜ |
| Lock screen, `PinPad` | `ui/lock.js`, `lock.css` | 505 + 92 | 3 raw buttons; `lock.ui.cjs` | ⬜ |
| QR screens | `modals/qrTransfer.js`, `ui/qr/` | 597 | on-demand bundle; `qr.ui.cjs` | ⬜ |
| Sync status card | `views/syncSettings.js`, `sync.css` | 322 + 90 | `drive.ui.cjs` | ⬜ |
| Simulation panels | `views/simulation.js`, `sim.css` | 760 + 155 | `simulation.ui.cjs` | ⬜ |
| Install prompt | `ui/pwa.js`, `pwa.css` | 70 + 65 | `pwa.ui.cjs` | ⬜ |

---

## Phase 9: Clean-up and strict mode

- [ ] Delete `tokens/legacy.css` and every old token name.
- [ ] Delete the wrapper helpers (`btn`, `ibtn`, `card`, `row`, `chip`, `tile`, `bar`, `prow`, `segc`, `empty`, `page`,
      `tabbedPage`, `designPage`, `moreMenu`, `ctxMenu` …) once nothing calls them.
- [ ] Delete old classes and files; `features.css` gone; `src/styles/` matches `DESIGN_SYSTEM.md` §2.2.
- [ ] Guard-rail test fully **strict**, including "no hand-built UI in pages" and the nesting rule.
- [ ] Every guard rail strict, including "no old class in tests" and "every component is tested and used".
- [ ] `DESIGN.md`: token names, and front matter from the palette. `AGENTS.md`: the "Where is…?" table and the recipes
      ("Add a new page", "Add a new editing window", "Add a table" …) rewritten for components and JSX. `src/types.js`
      for any new prop types.
- [ ] Baseline "Now" column filled in; perf and `npm run lighthouse` compared with Phase 0.
- [ ] `DESIGN_SYSTEM.md`: the "Status" note at the top updated, because the system is now the code.

---

## Templates: done checklists

### Component done

Copy into the PR description for each component.

- [ ] `src/ui/ds/Name.jsx`: `@file` comment, JSDoc for props, one props object with `children`, `assertVariant`.
- [ ] `src/styles/ds/name.css` in `@layer ds`: `.rw-name`, `data-*` variants, component tokens at the top, tokens
      only.
- [ ] States: hover, focus-visible, active, disabled, plus domain states; light and dark; desktop and phone; touch
      size ≥ 44px.
- [ ] Keyboard and screen reader behaviour checked; names on icon-only controls.
- [ ] Exported from `ds/index.js`; shown in the catalogue.
- [ ] Its block in `tests/regression/ds.ui.cjs` (variants, tokens, touch size, accessibility, keyboard, no errors).
- [ ] Tests that used its old classes rewritten in the same branch (roles, labels, text, or a deliberate `data-test`).
- [ ] Old helper delegates to it; old CSS for it deleted; screenshots unchanged; `npm test` guard rails green.
- [ ] `DESIGN_SYSTEM.md` §8 entry matches what was built.
- [ ] Its row ticked in this plan.

### View done

- [ ] File renamed to `.jsx`; returns one `<Page>`; children in reading order.
- [ ] No inline styles (except runtime geometry), no raw buttons, no page grid classes, no spacing classes.
- [ ] Cards are named components; nesting ≤ 3 levels; no logic in markup.
- [ ] Every text still in `$t()`; `dist/i18n-texts.json` unchanged except texts that were deliberately reworded.
- [ ] Page-only CSS (if any) in `src/styles/pages/<page>.css`, tokens only; the old rules for this page deleted.
- [ ] The page's browser suites updated to the new markup in the same branch and passing; no selector of a removed
      class left.
- [ ] Screenshots in light/dark, desktop/phone.
- [ ] Line count before → after written under Notes.

---

## Testing the migration

Decided 2026-12-11: **no leftover classes for old tests.** A step that changes a component or a page updates the tests
that cover it in the same branch, and every design system component gets tests of its own. Tests run against the real
code (the built app and the real components), never against copies or mocks of them, and the guard rails keep dead
code out.

### 1. Existing suites move with the code

Browser suites and scripts use 119 distinct CSS selectors today. The most used are `.cal-d` (53), `.row` (36),
`.cal-e` (27), `.card` (22), `.mpop` (20), `.kpi` (17), `#main` (13), `.cal-panel` (12), `.toast` (11).

- When a component or page changes, every selector of its old classes in `tests/regression/` and `scripts/` is
  rewritten in the same branch. Find them with `grep -rn "\.card\b" tests/regression scripts`.
- New selectors target what a person perceives: roles and accessible names (`getByRole('button', { name: 'Save' })`),
  labels and text. Only where that is impossible (a calendar day, a chart point) a stable `data-test` attribute,
  which the component sets on purpose.
- A test is never weakened to pass: an assertion that no longer fits is replaced by one that checks the same
  behaviour.
- Per suite, the classes it still uses are tracked here, so it is clear what moves next:

| Suite | Old classes used (most frequent) | Moved |
|---|---|---|
| `calendar.ui.cjs`, `calendar.touch.ui.cjs`, `agenda.ui.cjs` | `.cal-d`, `.cal-e`, `.cal-panel`, `.cal-span`, `.cal-agenda`, `.sheet*`, `.dpop-g` | ⬜ |
| `a11y.ui.cjs` | `.row`, `.row-go`, `.check`, `.strip`, `.navi`, `.skip` | ⬜ |
| `ui.test.cjs`, `smoke.cjs` | `.card`, `.row`, `.kpi`, `.chip`, `.fld`, `.toast`, `.mpop` | ⬜ |
| `overview.ui.cjs` | `.card`, `.kpi`, `.dg-wait` | ⬜ |
| `simulation.ui.cjs` | `.sim-row`, `.card` | ⬜ |
| `lock.ui.cjs` | `.lock-msg` | ⬜ |
| `qr.ui.cjs` | `.qr-code-input` | ⬜ |
| `drive.ui.cjs`, `filesync.ui.cjs`, `storage.ui.cjs`, `pwa.ui.cjs` | `.side-foot`, `.note`, `.form-err`, `.switch` | ⬜ |
| `scripts/perf*.cjs`, `scripts/screenshots.mjs` | `#main`, `.card`, `.row` | ⬜ |

### 2. Design system tests (new)

`tests/regression/ds.ui.cjs` (`npm run test:ds`) drives the **real components** in the test build, where `src/debug.js`
exposes the `ds` modules, on the catalogue page `#/ds` and on the pages that use them. For every component:

| Check | How |
|---|---|
| Renders every variant and size it declares | `data-variant`, `data-size` match the props; an unknown variant throws in the test build |
| Uses the tokens, not literals | computed style equals the resolved token (e.g. a primary `Button`'s background equals `--color-accent`), in light and dark |
| Change once, applied everywhere | set a component token on `:root` in the page (e.g. `--btn-radius`) and every instance on several pages follows |
| Touch size | under a touch context, every interactive part is at least 44×44 px |
| Accessible | name on icon-only controls, roles and ARIA states (`aria-pressed`, `aria-current`, `aria-invalid`), focus ring visible on `:focus-visible` |
| Keyboard | the keys the component documents (arrows in `Segmented` and `Menu`, Escape in `Dialog`, Tab trapped in `Dialog` …) |
| Disabled by colour | disabled text uses `--color-text-disabled`, opacity stays 1 |
| Layout primitives | `Split` stacks below its width, `Grid` reflows, `Stack`/`Inline` gaps equal `--space-*` |
| No errors | no console error or page error while rendering and using it |
| Safety | text props render as text (a `<b>` in a label stays visible text, never markup) |

Pure helpers that need no browser (variant checks, class building, `h()` with components and `Fragment`) get unit
tests in `tests/unit/`.

### 3. Coverage and dead code

The guard rails (`tests/unit/designTokens.test.js`) and `ds.ui.cjs` check:

- [x] **Unused CSS classes** (strict): a class in the CSS that no code writes fails `npm test`.
- [x] **Undefined tokens** (strict): a `var(--x)` with no definition fails `npm test`.
- [ ] **Every component is tested**: each export of `src/ui/ds/index.js` has a block in `ds.ui.cjs` (checked by name).
- [ ] **Every component is used**: each export of `src/ui/ds/` is used outside `ds/` and the catalogue, or listed as
      waiting for its first page in this plan (no component built "just in case").
- [ ] **No orphaned wrappers**: once nothing calls an old helper (`btn`, `card` …), the guard rails fail until it is
      deleted.
- [ ] **No old class in tests**: a selector in `tests/regression/` or `scripts/` naming a class that the CSS no longer
      defines fails `npm test`.

---

## Risks

| Risk | Mitigation |
|---|---|
| Visual regressions | Screenshot matrix once at the end of each phase, diffs checked by the agent; the owner audits the look when the plan is done. |
| Browser tests break when classes are renamed | Tests are rewritten in the same branch as the code; a guard rail flags selectors of classes that no longer exist ([Testing the migration](#testing-the-migration)). |
| `@layer` changes which rule wins | Introduced in 2a with a zero-difference exit. |
| Contrast regressions with the new palette | Palette test (both themes) and `a11y.ui.cjs`. |
| JSX tooling misses texts or storage checks | Text collector and storage test read `.jsx` (Phase 1a); compare `i18n-texts.json`. |
| Performance (more function calls, container queries) | `npm run perf` and `perf:calendar` after Phases 3, 5, 7 and 8. |
| On-demand bundles grow (simulation, QR) | Check the `lazySimulation` and `build/qr.js` output sizes after their screens move. |
| The calendar is large and touch-sensitive | Last, behind its three suites and `perf:calendar`. |
| The migration stalls halfway | Wrappers keep everything working; each wave can ship on its own. |
| Logic touched by accident | Ground rule: UI, styles, build, tests and docs only; reviewers check the file list. |

---

## Decision log

| Date | Decision | Specified in |
|---|---|---|
| 2026-12-11 | Build our own design system; no Bootstrap, Tailwind or component library (runtime dependency, offline single file, generic look). Borrow ideas only. | `DESIGN_SYSTEM.md` §1 |
| 2026-12-11 | Palette from Radix Colors 3.0.0 (Slate, Indigo, Jade, Tomato, Amber; charts Blue, Teal, Orange, Violet, Plum at step 10), defined in one file, `design/palette.json`, and generated into `palette.css`. | §4.1 |
| 2026-12-11 | 19 interface colours; `--muted` and `--faint` merged; calendar tints come from palette steps. | §4.2 |
| 2026-12-11 | Spacing in `rem`, numbered like Bootstrap: `--space-0` … `--space-9` (0, 4, 8, 12, 16, 24, 32, 48, 64, 80 px) plus `--space-half` (2px). | §4.3 |
| 2026-12-11 | Sizes, radius and type in `rem`; hairlines, focus ring and shadows in `px`; breakpoints in `em`. | §4 |
| 2026-12-11 | No utility or spacing classes (`mt-3`, `gap-5`); spacing comes from components, layout `gap` and `Page` rhythm. `gap-*`, `mt-*`, `mb-*` may be added later if needed. | §7.4 |
| 2026-12-11 | Thin `Page` plus the layout primitives `Stack`, `Inline`, `Split`, `Columns`, `Grid`, `Spacer` (a Polaris-style frame, Every Layout-style primitives); no slots, no templates. | §7 |
| 2026-12-11 | Views and components in JSX, compiled by esbuild to our `h()`; no React, no runtime cost. | §2.7 |
| 2026-12-11 | Component classes prefixed `rw-`; variants as `data-*`; states as ARIA attributes. | §3 |
| 2026-12-11 | Readability rules: named cards, at most 3 nesting levels, defaults, a fixed file order, no logic in markup. | §7.5 |
| 2026-12-11 | Branch names `feature/`, `fix/`, `docs/`, `chore/`; no co-author lines in commits. | This plan, §2 |
| 2026-12-11 | Work happens on `feature/design-system`. | This plan, §0 |
| 2026-12-11 | Visual baselines are not committed: screenshots depend on each machine's fonts, and 170 PNGs are about 18 MB. Each machine takes its baseline from the starting commit with `--update`. | `docs/testing.md` |
| 2026-12-11 | Visual comparison is strict (any pixel off by more than 8/255), because identical code gives identical pixels. | `tests/regression/visual.ui.cjs` |
| 2026-12-11 | Tests are updated together with the code they cover (no old classes kept for tests). New tests target roles, labels and text, or a deliberate `data-test`. | [Testing the migration](#testing-the-migration) |
| 2026-12-11 | Every design system component gets its own tests (`tests/regression/ds.ui.cjs`) against the real code: variants, token use, change-once-applies-everywhere, touch size, accessibility, keyboard, no errors. | [Testing the migration](#testing-the-migration) |
| 2026-12-11 | No dead code: unused CSS classes and undefined tokens fail `npm test` from now on; unused components, orphaned wrappers and old classes in tests will too. | `tests/unit/designTokens.test.js` |
| 2026-12-12 | `.jsx` files name their extension in imports (`./info.jsx`), like every other import in the code; unit tests compile `.jsx` with a Node loader hook, not a bundler. | `AGENTS.md`, Styles |
| 2026-12-12 | Nesting depth is checked by our own ESLint rule `runway/jsx-max-depth` (no plugin package), used by `npm run lint` and, strict, by the guard-rail test. Only elements that hold markup count as a level: `Page` › `Split` › `Stack` › `<Card />` passes. | `build/eslintRules.js` |
| 2026-12-12 | Radix Colors are copied into `build/radixColors.js` (dev-time only, MIT licence at the top), not installed from npm: the generator needs no package and no network. | `build/radixColors.js` |
| 2026-12-12 | One commit per phase (not per step or file); Conventional Commits; JSDoc `/** */` comments, never `//` blocks. | `AGENTS.md` |
| 2026-12-12 | Rounding rule for spacing (2d): the nearest step; a tie goes to the 8px grid, and when both are on it, the smaller (6 → 8, 10 → 8, 14 → 16, 20 → 16, 28 → 24). 1px stays px (a hairline). | §4.3 |
| 2026-12-12 | Two colours that are the same in every theme: `--color-white` and `--color-black` (QR code, camera letterbox, text on an avatar). An `hsl()` built from a `var()` (the avatar's colour from a name) is data, not a literal. | §4.2 |
| 2026-12-12 | `--z-top` (3000) for the skip link and the iOS status-bar strip, above the lock screen; levels between tokens are `calc()` of a token (the drawer is `--z-overlay + 1`, above its scrim). | §4.8 |
| 2026-12-12 | Rings and edge lines (a `box-shadow` with no blur) are written in the component; only real shadows must be `--shadow-rest` / `--shadow-float`. `em` font sizes follow their parent and are allowed. | §4.7, §4.6 |
| 2026-12-12 | Phase 2 screenshots reviewed: the palette and the rounding accepted as they are (no overrides; light canvas Slate 2). | §4.1 |
| 2026-12-12 | The shell gets an `AppFooter`, and the system gets `LegalPage`, `Prose`, `Banner` and `ConsentBanner` for a privacy policy, terms, licences and GDPR consent (Phase 6). Consent is a browser preference, asked when a third party is about to be reached (Drive sync), with Accept and Decline of equal weight. | §8.35, §8.36 |
| 2026-12-12 | No screenshot approval per phase: visible changes are checked by the agent (one screenshot run at the end of each phase, diffs looked at, intended ones noted here) and committed; the owner audits the look once the plan is done and lists changes to apply. | This plan |
| 2026-12-12 | Phone editing windows are bottom sheets sized to the form, with a sticky footer above the keyboard; swipe, scrim and Back close at once only without changes (a stray swipe must never lose typed amounts). | §6, §8.29 |
| 2026-12-12 | App icon, Android splash and APK config move to the palette's accent: Indigo 9 `#3e63dd` (dark loader Indigo 11 `#9eb1ff`). | `build/icons.js`, `build/apkConfig.js` |
| 2026-12-12 | Menus are action sheets on touch phones and tablets (up to 56.25em): full-width 44px rows over a dimmed page; a tap on the page only closes the menu. With a mouse they stay at the pointer. | §6.2, §8.27 |
| 2026-12-12 | Search on a phone docks at the top (`place: 'top'`), not at the bottom like the other windows: the keyboard is at the bottom and its results grow downwards. | §8.29 |
| 2026-12-12 | Composites write state words of a page as they were (`done`, `off`, `click`, `dim`…) until the views move (Phase 7); variants and states of the components themselves are `data-*` and ARIA. | §3 |
| 2026-12-12 | Text that used `--accent` now uses `--color-accent-text` (step 11): step 9 is a fill colour, 3.38:1 on a dark card. Chips and calendar marks write their text in step 12 on the soft fill. | §4.2 |

---

## Open questions

- [x] Test approach: decided, tests move with the code and components get their own tests.
- [x] Phone editing: a bottom sheet sized to the form (short ones as tall as they need, long ones nearly full height); never closed by accident with changes. §8.29.
- [x] Light canvas: Radix Slate 2 (`#f9f9fb`), as generated; no override.
- [x] App icon and Android splash: Indigo 9 (`#3e63dd`), the splash loader in dark Indigo 11 (`#9eb1ff`), like the app.
- [ ] A density setting for the person (compact / comfortable), or automatic only?
- [x] JSX nesting check: both, from one rule. `runway/jsx-max-depth` (`build/eslintRules.js`) runs in ESLint and in the
      guard-rail test (strict).

---

## Notes

Dated notes as the work goes: measurements, surprises, anything that looked wrong and how it was settled.

- **2026-12-11**: audit for this plan.
  - `npm run build` passes (`index.html` 572 KB, `runway-money-planner.html` 809 KB). `npm run lint` passes.
    `npm test`: 526 of 527 pass; the activity test above fails on master (Node 22.23).
  - `scripts/screenshots.mjs` and `a11y.ui.cjs` already drive the sample plan with a fixed clock, so the visual suite
    can reuse that setup.
  - Unit tests don't import views, so moving views to `.jsx` doesn't affect them. Two places scan only `.js` files
    and must learn `.jsx`: `collectTexts` in `vite.config.js`, and the storage test in
    `tests/unit/migrations.test.js`.
  - `npm run perf` reads the private `tests/fixtures/real.json`; without it, use the heavy sample from
    `scripts/heavy-data.mjs`.
- **2026-12-11**: Phase 0 work on `feature/design-system`.
  - Guard-rail report, first run (declarations outside the token file): literal colours 4, literal spacing 377,
    literal radius 51, literal font sizes 2, literal font weights 65, literal z-index 19, literal durations 18, literal
    shadows 26, unnamed breakpoints 16, undefined tokens 0, inline styles in pages 72, raw buttons in pages 33. (These
    count declarations, so they differ from the distinct-value counts in the baseline table.)
  - Perf baseline, heavy plan (2,400 transactions, 120 months), CPU slowed 4x, this container: startup 536 ms;
    `project()` 48.7 ms; renders overview 31.5, months 36.0, months:days 30.7, forecast 20.2, review 10.4, audit 29.0,
    accounts 10.0, recurring 15.9, subs 6.2, **items 56.8–62.9**, trips 34.3, wishes 41.8, goals 10.3, loans 11.0
    (ms); a tick (commit and render) 133 ms. `perf.cjs` exits 0.
  - Calendar baseline (`perf-calendar.cjs heavy 4`, 5,000 transactions): overview 41.5, months:list 28.7,
    **months:days 73.4 (over the 50 ms budget, already before any change)**, months:calendar 33.1, agenda 20.1 ms;
    calendar build full 8.4 ms. Existing debt, not caused by this work; keep the numbers from getting worse.
  - Running the browser scripts here needs `CHROMIUM=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome`;
    `perf.cjs` does not read `CHROMIUM` (it calls `chromium.launch()` bare), so it was run with a preload that sets the
    browser path. Worth making `perf.cjs` read `CHROMIUM` like the other scripts.
  - Dead CSS: the new "unused CSS classes" rule found `.nowgrid` (`features.css`) and `.nav .sep` (`layout.css`),
    styled but written by no code. Deleted; screenshots 170/170 unchanged. `AGENTS.md` used `.nowgrid` as an example
    of a specific class name; now `.lbar-search`.
  - Phase 0 done.
- **2026-12-12**: Phase 1 work on `feature/design-system`.
  - JSX: `h()` renders function components (props plus flattened `children`, `null`/`false` dropped) and `Fragment`.
    The built file holds only `h()` calls, no React and no JSX runtime. `components/info.js` became `info.jsx`
    (13 imports updated): screenshots 170/170 unchanged, `i18n-texts.json` the same 2,081 texts (only their order moved).
  - Unit tests reach `.jsx` through view imports (`dataTable.test.js`), so `npm test` now runs with
    `--import ./tests/unit/helpers/jsx.js`, a Node loader hook that compiles `.jsx` with esbuild (same settings as Vite).
  - ESLint 10 already counts components used in JSX; only `h` and `Fragment` (used by the compiled output) needed
    `varsIgnorePattern` in `.jsx` files.
  - Palette: `npm run palette` writes `palette.css`; `node build/palette.js --check` says whether it is current, and
    `tests/unit/palette.test.js` fails when it is not. Closest contrast pairs: light chart orange on cards 3.33 (needs
    3), dark focus ring 3.38 (needs 3), light amber text on cards 4.61 (needs 4.5). Not imported yet (step 2c).
  - `npm run check`: 548 unit tests pass, lint and build pass.
  - Browser suites in this container: 12 of 14 already fail on master (only `drive` and `a11y` pass; the rest stop on
    container issues such as a 404 and timing). Compared failure by failure with the branch, both built fresh
    (`dist` and `dist-test`) and run one at a time: the same failures, none added by Phase 1.
  - Phase 1 done.
- **2026-12-12**: Phase 2 work on `feature/design-system`.
  - 2a: `tokens/scale.css`, `semantic.css`, `density.css` and `legacy.css` with today's values, `palette.css` not
    yet imported, `@layer tokens, base, ds, domain, shell, pages, a11y` in `main.css` (today's files in `pages`,
    `a11y.css` in `a11y`). Vite keeps the `layer()` imports. Screenshots 170/170 unchanged. None of the ten
    `!important`s are in `a11y.css`, so the layers could not turn one around.
  - 2b: the sweep replaced 335 lines (spacing, radius, weights, z-index, durations, five breakpoints, the touch font
    size). Screenshots 170/170 unchanged. Literal colours 4 → 0 (two new fixed colours, one data colour), now strict.
  - 2c: palette imported, `semantic.css` points at palette steps, old names in `legacy.css` follow (`--faint` is
    `--color-text-muted`; tints and edges are `--bad-2/6`, `--warn-2/6`; series are `--chart-*`). Every screen
    changes (the canvas is Slate 2). `DESIGN.md` front matter rewritten from the palette by the same mapping its new
    test uses.
  - 2d: spacing, radius, weights, font sizes and the remaining z-index, durations and breakpoints on the scale (rule
    in the decision log). `main`, cards, rows and dialogs use the layout spacings; the phone rules they replaced are
    gone (`main` and `.card` in the 900px block). Size tokens where today's size equals one.
  - The guard rail's number test skipped every value starting with `0.` (`0.95em`, `0.5rem`); fixed, which is why
    font sizes are counted in px and rem only now. Counts after Phase 2: every scale rule 0 and strict; inline styles
    in pages 72 and raw buttons in pages 33 (Phase 7).
  - Browser suites after Phase 2, compared failure by failure with master (both built fresh, run one at a time): the
    same failures, plus two intermittent ones. `drive.ui.cjs` "B offline: and saved on the phone" fails on master
    too (two runs of three): it reads storage right after an edit, before the coalesced save. `overview.ui.cjs` "the
    page ends exactly as a normal drawing" failed once in 16 runs on the branch and never in 9 on master; no failing
    run printed a difference. Probably timing on this container (heavy plan, 300 ms wait); watch it.
  - `a11y.ui.cjs` checked `--faint` against the old hex; it now checks that the quiet text colour is the palette step
    (gray-11) whose contrast the unit test checks. 27/27 pass.
  - Phase 2 done: screenshots reviewed and accepted.
- **2026-12-12**: Phase 3 work on `feature/design-system`.
  - The screenshot baseline was retaken from the Phase 2 commit (`a1c9ee4`), so the comparison measures this phase
    only: 170/170 unchanged, before and after the catalogue was added.
  - `Page` renders the head every page had (`.head` became `.rw-page__head`, with `__title`, `__subtitle` and
    `__actions`) and no wrapper: `main` keeps the width and padding until Phase 6. The tab row's place in the head
    (`[data-tabs]`) stays in `features.css`, because a `ds`-layer rule would lose to `.subnav` in `pages`.
  - `base.css` split into `base/reset.css`, `type.css`, `focus.css`, `utilities.css`; the old text helpers stay in
    the `pages` layer (`helpers.css`) so no page rule starts beating them. Month planner's hidden "this month" uses
    `.rw-visually-hidden`.
  - The catalogue and the components on `window.DS` exist in development and test builds only; the normal build has
    neither (checked on `runway-money-planner.html`). `tests/regression/ds.ui.cjs`: 28 checks pass. Its first Grid
    check was wrong (two 20rem tiles and a gap do not fit in 40rem); now 18rem.
  - `npm run check`: 560 unit tests pass (12 new in `ds.test.js`; `dom.test.js` uses the new `helpers/fakeDom.js`).
    The unused-class rule needed `.rw-truncate` to be used: the catalogue shows it.
  - Browser suites, compared with the Phase 2 commit (both built fresh): `a11y`, `qr`, `drive` pass; `ui.test`,
    `storage`, `pwa`, `filesync`, `overview` fail with the same failures on both.
  - Phase 3 done.
- **2026-12-12**: Phase 4 work on `feature/design-system`.
  - Each component's CSS reproduces the old rule it replaces, then the old CSS was deleted; the old helpers call the
    components. Buttons and chips still built with `h()` take `btnClass()` / `chipClass()` until their views move.
  - Moving rules into the `ds` layer turned some page rules around: `.legend button` (a page rule) now beat the
    chosen chart range's look; restored in `charts.css`.
  - Found and fixed: `.prow .top` shared its class with the phone top bar, so on phones every goal, loan and budget
    row head took the bar's rules (57px tall, sticky, a line under it). Now `.rw-progress-row__top`. Visible on
    phones (month planner budgets, Overview goals and loans).
  - On touch screens, fields and the month picker are now at least 44px tall, as the spec says (they were 42px).
  - Switches are announced as `switch` (they were `checkbox`); tests updated.
  - Not built, with the reason in DESIGN_SYSTEM.md: `DateInput` (days use `MonthPicker`), `Spinner` and `Skeleton`
    (no screen waits long enough), Button `link`/`lg`/`busy`. Segmented keeps `aria-pressed` buttons.
  - Screenshots per step: buttons 170/170 same; display, choice and input steps 164 same, 6 changed (the month
    planner on phones, the row fix). `npm run check`: 570 unit tests pass; `ds.ui.cjs` 44 checks pass.
  - Committed at the owner's request while the final screenshot run and browser suites were still running. Their
    results: screenshots 138 same, 32 changed, all on phones (the row fix, and 44px fields in dialogs and tools).
    Browser suites still used old classes (`.check`, `.fld`, `.inp`); fixed in a follow-up commit. One a11y check
    passed with nothing to check (`input.inp`); it checks `.rw-input` now. After the fix, `a11y` 27/27 and `ds` 44/44
    pass, and `ui.test`, `storage`, `pwa`, `filesync`, `overview`, `calendar`, `agenda`, `lock` and `simulation` fail
    exactly as on the Phase 3 commit (`pwa.ui.cjs` has a syntax error from before this plan).
