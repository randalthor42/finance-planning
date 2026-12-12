---
name: Runway
description: An offline, private personal finance planner. Calm, exact instruments for your own money.
colors:
  runway-cobalt: "#3e63dd"
  cobalt-ink: "#ffffff"
  cobalt-mist: "#edf2fe"
  overcast-canvas: "#f9f9fb"
  card-white: "#ffffff"
  recessed-gray: "#f0f0f3"
  track-gray: "#e8e8ec"
  ink-navy: "#1c2024"
  slate-muted: "#60646c"
  slate-faint: "#60646c"
  hairline: "#e0e1e6"
  field-line: "#cdced6"
  disabled-ink: "#b9bbc6"
  switch-knob: "#ffffff"
  ledger-green: "#208368"
  ledger-green-soft: "#e6f7ed"
  overdraft-red: "#d13415"
  overdraft-red-soft: "#feebe7"
  overdraft-red-tint: "#fff8f7"
  overdraft-red-edge: "#fdbdaf"
  cushion-amber: "#ab6400"
  cushion-amber-soft: "#fff7c2"
  cushion-amber-tint: "#fefbe9"
  cushion-amber-edge: "#f3d673"
  series-cash: "#0588f0"
  series-savings: "#0d9b8a"
  series-debt: "#ef5f00"
  series-trip: "#654dc4"
  series-wish: "#a144af"
  runway-cobalt-dark: "#3e63dd"
  cobalt-ink-dark: "#ffffff"
  cobalt-mist-dark: "#182449"
  overcast-canvas-dark: "#111113"
  card-white-dark: "#18191b"
  recessed-gray-dark: "#212225"
  track-gray-dark: "#272a2d"
  ink-navy-dark: "#edeef0"
  slate-muted-dark: "#b0b4ba"
  slate-faint-dark: "#b0b4ba"
  hairline-dark: "#2e3135"
  field-line-dark: "#43484e"
  disabled-ink-dark: "#5a6169"
  switch-knob-dark: "#edeef0"
  ledger-green-dark: "#1fd8a4"
  ledger-green-soft-dark: "#0f2e22"
  overdraft-red-dark: "#ff977d"
  overdraft-red-soft-dark: "#391714"
  overdraft-red-tint-dark: "#1f1513"
  overdraft-red-edge-dark: "#6e2920"
  cushion-amber-dark: "#ffca16"
  cushion-amber-soft-dark: "#302008"
  cushion-amber-tint-dark: "#1d180f"
  cushion-amber-edge-dark: "#5c3d05"
  series-cash-dark: "#3b9eff"
  series-savings-dark: "#0eb39e"
  series-debt-dark: "#ff801f"
  series-trip-dark: "#7d66d9"
  series-wish-dark: "#b658c4"
typography:
  headline:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', sans-serif"
    fontSize: "1.5rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.02em"
  figure:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', sans-serif"
    fontSize: "1.5rem"
    fontWeight: 680
    lineHeight: 1.25
    letterSpacing: "-0.02em"
    fontFeature: "'tnum'"
  figure-sm:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', sans-serif"
    fontSize: "1.15rem"
    fontWeight: 650
    fontFeature: "'tnum'"
  title:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', sans-serif"
    fontSize: "1rem"
    fontWeight: 700
    letterSpacing: "-0.005em"
  body:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.5
  body-strong:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', sans-serif"
    fontSize: "15px"
    fontWeight: 550
    lineHeight: 1.5
  small:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', sans-serif"
    fontSize: "0.85rem"
    fontWeight: 400
  headline-sm:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', sans-serif"
    fontSize: "1.3rem"
    fontWeight: 700
  display:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', sans-serif"
    fontSize: "2rem"
    fontWeight: 700
  caption:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', sans-serif"
    fontSize: "0.8rem"
    fontWeight: 400
  label:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', sans-serif"
    fontSize: "0.75rem"
    fontWeight: 650
    letterSpacing: "0.06em"
rounded:
  xs: "6px"
  sm: "8px"
  toast: "10px"
  md: "12px"
  dialog: "14px"
  pill: "999px"
spacing:
  xs: "6px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  card: "18px"
  page: "28px"
components:
  button:
    backgroundColor: "{colors.card-white}"
    textColor: "{colors.ink-navy}"
    typography: "{typography.body-strong}"
    rounded: "{rounded.sm}"
    padding: "7px 13px"
  button-hover:
    backgroundColor: "{colors.recessed-gray}"
  button-primary:
    backgroundColor: "{colors.runway-cobalt}"
    textColor: "{colors.cobalt-ink}"
    typography: "{typography.body-strong}"
    rounded: "{rounded.sm}"
    padding: "7px 13px"
  button-ghost:
    textColor: "{colors.slate-muted}"
    rounded: "{rounded.sm}"
    padding: "7px 13px"
  button-ghost-hover:
    backgroundColor: "{colors.recessed-gray}"
    textColor: "{colors.ink-navy}"
  button-small:
    rounded: "{rounded.sm}"
    padding: "4px 9px"
  button-disabled:
    textColor: "{colors.disabled-ink}"
  button-primary-disabled:
    backgroundColor: "{colors.track-gray}"
    textColor: "{colors.disabled-ink}"
  chip:
    backgroundColor: "{colors.recessed-gray}"
    textColor: "{colors.slate-muted}"
    rounded: "{rounded.pill}"
    padding: "1px 8px"
  chip-good:
    backgroundColor: "{colors.ledger-green-soft}"
    textColor: "{colors.ledger-green}"
  chip-bad:
    backgroundColor: "{colors.overdraft-red-soft}"
    textColor: "{colors.overdraft-red}"
  chip-warn:
    backgroundColor: "{colors.cushion-amber-soft}"
    textColor: "{colors.cushion-amber}"
  card:
    backgroundColor: "{colors.card-white}"
    rounded: "{rounded.md}"
    padding: "{spacing.card}"
  kpi-tile:
    backgroundColor: "{colors.card-white}"
    typography: "{typography.figure}"
    rounded: "{rounded.md}"
    padding: "14px 16px"
  equation-term:
    backgroundColor: "{colors.recessed-gray}"
    typography: "{typography.figure-sm}"
    rounded: "{rounded.sm}"
    padding: "10px 12px"
  equation-total:
    backgroundColor: "{colors.cobalt-mist}"
    textColor: "{colors.runway-cobalt}"
    typography: "{typography.figure}"
  input:
    backgroundColor: "{colors.card-white}"
    textColor: "{colors.ink-navy}"
    rounded: "{rounded.sm}"
    padding: "8px 10px"
  nav-item:
    textColor: "{colors.slate-muted}"
    rounded: "{rounded.sm}"
    padding: "8px 10px"
  nav-item-active:
    backgroundColor: "{colors.cobalt-mist}"
    textColor: "{colors.runway-cobalt}"
  segmented:
    backgroundColor: "{colors.recessed-gray}"
    rounded: "{rounded.sm}"
    padding: "3px"
  segmented-selected:
    backgroundColor: "{colors.card-white}"
    textColor: "{colors.ink-navy}"
    rounded: "{rounded.xs}"
    padding: "5px 12px"
  dialog:
    backgroundColor: "{colors.card-white}"
    rounded: "{rounded.dialog}"
    width: "min(540px, calc(100vw - 24px))"
  toast:
    backgroundColor: "{colors.card-white}"
    rounded: "{rounded.toast}"
    padding: "10px 12px 10px 14px"
---

# Design System: Runway

## Overview

**Creative North Star: "The Pocket Flight Deck"**

Runway is a flight deck you carry in your pocket, run by a careful personal accountant. Like a cockpit, every screen answers "where am I, and how far does it last?" at a glance: big tabular figures, a month equation that always adds up, and status colours that only light up when something needs you. Like a good accountant, it is calm and plain-spoken. It never shouts, never sells, and puts the person's own numbers ahead of any chrome.

The mood is **calm, exact and trustworthy**. Density is medium: an Operate surface where one row is one money line, and cards group lines into answers. The chrome stays almost invisible: hairline borders, a whisper of shadow, a cool gray canvas, and the operating system's own typeface. Personality lives in precision: aligned tabular figures, honest muted states for paid lines, and the single cobalt accent marking what you can act on or where you are. Light and dark themes are equal citizens; dark is not an afterthought.

It is a personal tool, not a bank. It explicitly rejects the **bank-app corporate** look: no stock photography, no marketing banners or promo carousels, no heavy brand chrome or logo walls. Everything renders offline from one file, so the whole visual world is built from CSS, inline SVG and the system font.

**Key Characteristics:**
- Numbers are the hero: tabular figures, weight 650–700, slightly tightened tracking.
- One accent (Runway Cobalt) for action and "you are here"; status colours (green, red, amber) only for meaning.
- Flat, quiet surfaces: hairline border plus a near-invisible shadow at rest; strong shadow only for what floats.
- The system font stack and no web fonts, because the build is offline under a strict CSP.
- Accessible by construction: WCAG 2.2 AA contrast in both themes, 44 px touch targets, full keyboard paths.

## Colors

A cool, near-neutral slate world with one confident cobalt accent and a strict traffic-light vocabulary for money status.

### Primary
- **Runway Cobalt** (`runway-cobalt`; dark: `runway-cobalt-dark`): the only accent. Primary buttons, the focus ring, the active menu item, the selected sort column, progress bars, switches that are on, and the current step in a wizard. It marks what you can act on and where you are, never decoration.
- **Cobalt Mist** (`cobalt-mist`): the accent's soft surface. Active menu item background, the month equation's total ("Month-end balance"), form previews, and accent chips.
- **Cobalt Ink** (`cobalt-ink`): text and icons on a cobalt fill.

### Neutral
- **Overcast Canvas** (`overcast-canvas`): the page background behind cards.
- **Card White** (`card-white`): cards, dialogs, toasts, inputs, the sidebar and top bar.
- **Recessed Gray** (`recessed-gray`): hover fills, equation terms, notes, switched-off cards, and the segmented control's track. It reads as one step into the page.
- **Track Gray** (`track-gray`): empty progress tracks and the deepest recessed fills.
- **Ink Navy** (`ink-navy`): primary text and figures.
- **Slate Muted** (`slate-muted`): secondary text, descriptions, paid lines, inactive menu items.
- **Slate Faint** (`slate-faint`): the quietest text (uppercase labels, table headers, hints, the save state). It still passes 4.5:1 on every surface.
- **Hairline** (`hairline`): card borders, row dividers, table rules.
- **Field Line** (`field-line`): input and button outlines, the off state of switches.
- **Disabled Ink** (`disabled-ink`): text and icons of disabled controls (buttons, month arrows, days outside a date picker's range). WCAG exempts disabled controls from text contrast, so this is the one text colour allowed under 4.5:1.
- **Switch Knob** (`switch-knob`): the sliding knob of a switch, on Field Line (off) or Runway Cobalt (on).
- The **Scrim** behind dialogs, drawers and sheets is the `--scrim` token (see Elevation & Depth); never a hard-coded rgba.

### Status (money meaning)
- **Ledger Green** (`ledger-green`, `ledger-green-soft`): money in, safe to spend, paid ticks, "saved" state, success toasts.
- **Overdraft Red** (`overdraft-red`, `overdraft-red-soft`): below zero, errors, destructive actions. `overdraft-red-tint` and `overdraft-red-edge` mark a calendar day that goes below zero.
- **Cushion Amber** (`cushion-amber`, `cushion-amber-soft`): under the safety cushion, warnings, "not checked this month". `cushion-amber-tint` and `cushion-amber-edge` mark a calendar day under the cushion.

### Data series (charts and calendar only)
- **Cash Blue** (`series-cash`), **Savings Green** (`series-savings`), **Debt Orange** (`series-debt`), **Trip Violet** (`series-trip`), **Wishlist Magenta** (`series-wish`): chart lines, legends, and calendar layers. Each `-dark` key is its dark-theme counterpart.

### Named Rules
**The Meaning-Only Colour Rule.** Green, red and amber mean money status and nothing else. If a colour doesn't tell the person something about their money or their place in the app, it is a neutral.

**The One Accent Rule.** Runway Cobalt is the only accent hue. A new screen never introduces a second brand colour; series colours stay inside charts and the calendar.

**The Quieter-by-Colour Rule.** Something less important is quieter by colour (Slate Muted, Slate Faint, Recessed Gray), never by opacity, because opacity breaks text contrast.

**The Two-Theme Rule.** Every colour is a token with a light and a dark value. Never hard-code a colour that only works in one theme.

## Typography

**Display Font:** none. Runway has no display face.
**Body Font:** the system UI stack (`system-ui`, -apple-system, Segoe UI, Roboto, Helvetica Neue, sans-serif)
**Label/Mono Font:** the same stack; figures use tabular numerals rather than a mono face.

**Character:** the device's own interface font, so Runway feels native on every phone and computer and costs nothing offline. Hierarchy comes from weight (variable steps 550, 650, 680, 700), size and tabular alignment, not from a second family.

### Hierarchy
- **Headline** (700, 1.5rem, 1.2, −0.02em): the page title, one per page ("Overview").
- **Figure** (680, 1.5rem, 1.25, −0.02em, tabular): the headline number in a KPI tile ("Safe to spend", "Debt") and account balances.
- **Figure small** (650, 1.15rem, tabular): the terms of the month equation.
- **Title** (700, 1rem, −0.005em): card titles.
- **Body** (400, 15px, 1.5): everything by default. Row titles and buttons step up to 550; amounts in rows to 600.
- **Small** (400, 0.85rem): card subtitles, small buttons, notes under a figure.
- **Caption** (400, 0.8rem, Slate Muted): row details, KPI sub-lines, hints.
- **Label** (650, 0.75rem, +0.06em, uppercase, Slate Faint): group headers in lists, table headers, form section dividers, menu section names. Also the size of chips and calendar marks.
- **Headline small** (700, 1.3rem): the page title on phones and the lock screen. **Display** (700, 2rem): the welcome page only.

Every size is a token (`--fs-label`, `--fs-caption`, `--fs-small`, `--fs-body`, `--fs-title`, `--fs-figure-sm`, `--fs-headline-sm`, `--fs-figure`, `--fs-display` in `tokens/scale.css`); styles never write a literal size. 12px (Label) is the floor for anything a person has to read. The exceptions are functional: 16px on touch-screen fields (iOS zooms into smaller ones), `em` sizes that follow their parent, and chart text in SVG units.

### Named Rules
**The Tabular Figures Rule.** Every amount, date column and count uses tabular numerals, so columns line up and a changing balance doesn't jitter.

**The No-Webfont Rule.** Only the system stack. The offline single-file build and its CSP forbid external fonts, and a bundled font would cost every start.

## Layout

**Desktop (over 900px):** a two-column app shell. A sticky 236px sidebar holds the logo, plan picker, search, grouped menu and the save state. The main area is padded 26px 28px and grows with the screen, `clamp(1180px, 88vw, 1480px)`, so wide monitors don't get empty gutters. Wide tables (Forecast, Audit) take the full width.

**Grids:** pages compose cards in a two-column grid (16px gap), often with a lead column (1.7fr / 1fr). KPI tiles sit in an auto-fit row (minimum 150px, 12px gap). Some pages let the person arrange cards themselves in Design mode.

**Phone and tablet (900px and under):** the sidebar becomes a sticky top bar with the logo and a menu; the main area is padded 16px 12px; card grids fall to one column at 860px; paired form fields stack at 520px. The month equation uses a container query: under 640px wide it becomes two terms per row, with each operator moving in front of its label.

**Rhythm:** spacing steps of 6, 8, 12, 16 and 18px. 16px between cards, 18px inside a card, 12px between a card's head and body, 9px vertical padding per row. Long pages render cheaply: cards below the fold skip layout until scrolled to.

**Safe areas:** the shell keeps clear of notches and home bars with `env(safe-area-inset-*)`.

## Elevation & Depth

A hybrid that is flat at heart. Surfaces at rest are defined by a hairline border plus a near-invisible shadow. Depth is mostly tonal: Recessed Gray sinks things into the page, Card White lifts them. A real shadow appears only on things that float above the page (dialogs, toasts, menus and sheets). In dark mode, tonal steps between the four surface tokens carry almost all the depth.

### Shadow Vocabulary
- **Whisper** (`box-shadow: 0 1px 2px rgba(16,24,40,0.05), 0 1px 3px rgba(16,24,40,0.06)`; dark `0 1px 2px rgba(0,0,0,0.3)`): cards, KPI tiles, and the selected segment of a segmented control.
- **Float** (`box-shadow: 0 12px 32px rgba(16,24,40,0.18)`; dark `0 12px 32px rgba(0,0,0,0.5)`): dialogs, toasts, popovers.
- **Scrim** (`rgba(10,15,22,0.45)`; dark `rgba(0,0,0,0.55)`): behind a bottom sheet or a drawer.

### Named Rules
**The Hairline-and-Whisper Rule.** At rest, a surface gets a 1px Hairline border and at most the Whisper shadow. Float is reserved for layers that sit above the page.

## Shapes

Gently rounded and consistent. Containers use 12px (cards, KPI tiles); controls use 8px (buttons, inputs, notes, menu items, equation terms, segmented track); inner pieces use 6px (rows on hover, segments, filter options). Dialogs are slightly softer at 14px, toasts 10px. Chips, list-toolbar controls, wizard steps and progress bars are full pills (999px), and status dots and switch knobs are circles. Icons are drawn line icons (18px, 1.8 stroke, round caps and joins) in `currentColor`.

## Components

### Buttons
Quiet and solid: outlined by default, filled only for the one main action.
- **Shape:** gently rounded (8px).
- **Default:** Card White with a Field Line outline, Ink Navy text at weight 550, padding 7px 13px; hover fills Recessed Gray.
- **Primary:** Runway Cobalt fill and border with Cobalt Ink text; hover brightens slightly (`filter: brightness(1.08)`). At most one per area.
- **Ghost:** no border or fill, Slate Muted text; hover gets a Recessed Gray fill and Ink Navy text. Used for secondary actions in card heads and footers.
- **Danger:** default button with Overdraft Red text.
- **Small / Icon:** padding 4px 9px at 0.85rem; icon-only 6px. On touch screens, buttons and icon buttons are at least 44px.
- **Disabled:** text and icons turn Disabled Ink and hover does nothing; a disabled primary loses its cobalt and becomes a Track Gray fill. Never faded with opacity.
- **Focus:** 2px Runway Cobalt outline, 2px offset, on every interactive element.

### Chips
- **Style:** pill (999px), 0.75rem, Recessed Gray with Slate Muted text by default.
- **State:** status chips use the soft fill with the strong text of their colour (good, bad, warn, accent); for example "Not checked this month" in amber.

### Cards / Containers
- **Corner Style:** 12px.
- **Background:** Card White; switched-off cards drop to Recessed Gray with muted text, and their charts are greyed.
- **Shadow Strategy:** Whisper (see Elevation & Depth).
- **Border:** 1px Hairline.
- **Internal Padding:** 18px; the head row (title, subtitle, actions) has a 12px gap below.

### KPI tiles
The instrument readouts at the top of a page. Card styling with 14px 16px padding: a caption label, a Figure-sized tabular value (coloured only when it carries meaning, such as green for safe to spend), and a caption sub-line.

### Month equation (signature)
The core instrument: `You have now + Coming in − Still to pay − Budgets left = Left by payday` (or "Month-end balance" without a payday). Terms are Recessed Gray tiles (8px) with a caption label, a Figure-small value and a caption note. The total is the peak: a Cobalt Mist tile, its label in Runway Cobalt and its value in the Figure style. Operators sit between tiles in Slate Muted. When a figure changes after a tick it pulses once (a 2px cobalt ring fading over 1.2s). Every month uses this one component. Only the first term is renamed for where the month stands: "You have now" in the current month, "Starts with" for a month not yet started, "In your balance" otherwise. Five terms sit in one row from a 760px-wide card; narrower cards put two per row, and a chip under a term wraps inside its tile. On phones, once the equation scrolls away, a bar under the top bar keeps its answer in sight.

### Rows (lists of money lines)
One line per row: icon, title (550, truncated) and detail caption, then a right-aligned tabular amount (600). Rows are separated by Hairline dividers and have 9px 6px padding; a clickable row has a real button stretched over it and a Recessed Gray hover. Paid lines step back: title and amount go Slate Muted and the tick turns slate, never struck through. A line past its date and still unticked gets an amber "overdue, paid?" chip. Group headers use the uppercase Label style; their count covers only lines that can be ticked and settles to a green "all paid". Row and card menus use the three-dot "more" icon, never the page menu's ≡.

### Inputs / Fields
- **Style:** Card White, 1px Field Line outline, 8px radius, padding 8px 10px; the label above in 0.82rem, weight 600, Slate Muted; a hint below in Slate Faint.
- **Focus:** the global cobalt focus ring; hover darkens the outline to Slate Faint.
- **Error:** an Overdraft Red message line under the form.
- **Touch:** fields are 16px on touch screens, so iOS doesn't zoom.
- **Segmented control:** a Recessed Gray track (3px padding); the selected segment becomes Card White with Ink Navy text and the Whisper shadow.
- **Switch:** a 36×20 pill track, Field Line when off and Runway Cobalt when on, with a sliding Switch Knob (0.15s).

### Navigation
- **Desktop:** sidebar items are 8px-rounded, Slate Muted at weight 500 with an 18px line icon. Hover gives a Recessed Gray fill and Ink Navy text; the current page gets Cobalt Mist with Runway Cobalt text. Uppercase Label headings group the sections (Money, Plans and goals).
- **Phone:** a sticky Card White top bar with a Hairline bottom border and a 24px logo inside a 44px tap area.
- **Save state:** a small status dot (green saved, amber attention, red error) with caption text at the foot of the sidebar. It becomes a button when the data file needs the person.

### Dialogs and toasts
- **Dialog:** Card White, 14px radius, Hairline border, Float shadow, 540px wide (720px wide variant). Head, scrolling body and a footer with a Hairline top rule; named by its title.
- **Toast:** bottom-right, Card White with a 4px left edge in the meaning colour (green done, cobalt undo, red error), Float shadow, a 0.18s rise-in. Undo is an underlined bold text button.

## Do's and Don'ts

### Do:
- **Do** use a token for every colour, with both a light and a dark value.
- **Do** keep Runway Cobalt for action, focus and "you are here"; keep green, red and amber for money status only.
- **Do** set every amount in tabular figures and right-align amount columns.
- **Do** make quieter things quieter by colour (Slate Muted, Slate Faint), never by opacity; disabled controls use Disabled Ink.
- **Do** show a paid line as muted, not struck through.
- **Do** give touch targets at least 44px on touch screens and keep the 2px cobalt focus ring.
- **Do** respect `prefers-reduced-motion`: every transition and animation has a reduced or static fallback.
- **Do** show where a month stands with the month equation component, so every screen adds up the same way.

### Don't:
- **Don't** make Runway look like a corporate bank app: no stock photography, marketing banners, promo carousels or heavy brand chrome.
- **Don't** load web fonts, icon fonts, CDN assets or remote images; everything ships inside the offline build.
- **Don't** add a second accent hue, or use series colours (cash, savings, debt, trip, wish) outside charts and the calendar.
- **Don't** use red, green or amber as decoration. In calendars, bills are marked in ink, not red.
- **Don't** put the Float shadow on resting surfaces.
- **Don't** need a long press for anything; every menu has a visible button.
