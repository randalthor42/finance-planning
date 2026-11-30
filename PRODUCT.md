# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

Runs as one self-contained HTML file opened from disk, as an installable web app (PWA) served over https, and as an Android APK that wraps the same page in Capacitor. The APK is a wrapper; its design language is the web app's, not native Android.

## Users

The general public: anyone who wants to plan their own money privately, without an account, a bank connection or a server. They use it to handle everyday money: spending, rent, bills and subscriptions, cost of living, loans and credit cards. They plan cash ahead, find ways to save, and learn when it is a good time to save for something specific.

The same person may use it on several devices (computer, phone) and moves plans between them with a data file, QR codes, a backup file or opt-in Google Drive sync.

## Product Purpose

Runway is an offline-first personal finance planner. It helps a person see where their money stands this month, plan it ahead, and see how far it will last (their "runway"). Success means the person knows what they can spend, what is still to pay, and what is left. They also know whether a purchase, a trip, a loan or a savings goal fits, and when.

## Positioning

The three claims together are what a bank app or a cloud budgeting service cannot honestly make:

1. **Private by construction.** Fully offline, no server, no account. The data lives on the device and the person owns it completely. The only network contact is Google Drive sync, which the person turns on themselves, and only in a build made with a Google client ID.
2. **Payday-based.** Budget months run from one salary to the day before the next, not by calendar month, so the plan follows the person's real pay cycle.
3. **Forward-looking.** Beyond the monthly plan, it offers projections, forecasts and a simulation of possible futures learned from the person's own history (fan chart, chances of going below zero or under a safety buffer, what-ifs, backtest). This is an extra layer on top of the everyday basics, not the core.

## Operating Context

- Day to day: checking the current month (one sum, `now + coming in − to pay − budgets left = close`), ticking bills as paid, logging spends against budgets, and correcting the balance to the real amount.
- Planning ahead: incomes, recurring bills and subscriptions, one-off purchases, trips that cross a payday, loans, credit cards, savings goals and a wishlist.
- Looking further: Forecast and Simulation, an agenda/calendar of money events, bill reminders (only while the app is open), an activity log and an audit page.
- Multi-device: data file in a synced folder, QR transfer screen to camera, backup files (optionally encrypted), opt-in Drive sync.
- Privacy controls: PIN lock, fingerprint/face where available, on-device encryption, and "hide amounts until tapped".
- Used on desktop and phone (touch), light and dark themes.

## Capabilities and Constraints

- **Zero runtime dependencies** from npm; plain JavaScript (ES modules) and plain CSS, built by Vite. Two vendored QR libraries load only on demand.
- **One offline file** under a strict Content-Security-Policy: no external fonts, no CDN, no request to any other site. Any fonts, icons and imagery must ship inside the build.
- **Money maths and stored data stay compatible.** Every plan ever saved must load and give the same numbers. Format changes need a migration.
- **Offline first:** nothing the person does waits on the network.
- **All user text** goes through `textContent` and is wrapped in `$t()` for translation; the UI must tolerate translated (longer) strings.
- **Terminology in use:** budget month, payday, plan, now / to pay / close, budget ("up to" bill), limit, correction, cover, wishlist, trips, agenda, Design mode (arranging a page's cards).
- Advice: simulations are estimates from past behaviour, not financial advice, and the Simulation page always says so.
- **Undecided:** distribution channel for the public (no app store listing exists; the APK is sideloaded).

## Brand Commitments

Nothing binding yet. The name "Runway", the voice, and the existing icon and splash are current, not committed; future work may revisit them with the user.

## Evidence on Hand

- A sample plan (`src/models/samplePlan.js`) and private regression fixtures (`tests/fixtures/`, not all in the repo).
- App icon and splash generated at build time (`build/icons.js`; preview with `npm run apk:preview`).
- Docs: `README.md`, `AGENTS.md`, `SIMULATION.md`, `docs/`.
- Licence: Apache 2.0.
- **None exist; do not fabricate:** user testimonials, user counts, reviews, press, app store ratings, pricing or business model.

## Product Principles

1. **The person owns their data.** Nothing leaves the device unless they send it; every privacy promise the UI makes must be literally true.
2. **This month first, the future second.** The everyday basics (what's left, what's due, what fits) come before projections and simulation.
3. **One month, one sum.** Every screen that shows where a month stands agrees with the same equation; numbers never contradict each other across pages.
4. **Plan by payday, not by calendar.** Time is counted the way the person is paid.
5. **Honest about uncertainty.** Forecasts and simulations are labelled as estimates, never as advice.

## Accessibility & Inclusion

WCAG 2.2 AA, held by tests (axe-core on every page, light and dark, desktop and phone; `tests/unit/contrast.test.js`, `tests/regression/a11y.ui.cjs`):

- Text colours pass 4.5:1 on every surface; quieter means quieter by colour, never by opacity.
- Touch targets at least 24 px, and 44 px for buttons and icon buttons on touch screens; fields 16 px on touch screens; pinch zoom allowed; nothing needs a long press; safe-area insets respected.
- Rows that open something use a real button stretched over the row; windows are named by their title; full keyboard support in tabs and calendar grids.
- Translatable UI (every string through `$t()`; language follows `<html lang>`).
