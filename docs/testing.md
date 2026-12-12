# Testing

Write the test first, then the code; adjust the test when the scope changes. Every feature here has unit tests in
plain Node and, when it touches the page, a browser test that uses it the way a person does.

## Commands

```
npm test                 # unit tests (node --test tests/unit/*.test.js; .jsx compiled by tests/unit/helpers/jsx.js)
npm run lint             # ESLint on src, tests/unit, build
npm run check            # lint + unit tests + build: before every commit
npm run test:file        # the data file, two computers                      tests/regression/filesync.ui.cjs
npm run test:drive       # Google Drive sync, a computer and a phone          tests/regression/drive.ui.cjs
npm run test:qr          # QR transfers and the import preview                tests/regression/qr.ui.cjs
npm run test:pwa         # installable app, service worker, offline, CSP      tests/regression/pwa.ui.cjs
npm run test:storage     # migration, backup, record index, device id        tests/regression/storage.ui.cjs
npm run test:overview    # the Overview's first drawing with a heavy plan     tests/regression/overview.ui.cjs
npm run test:visual      # screenshots of every page, compared with a baseline tests/regression/visual.ui.cjs
npm run test:ds          # design system components at several widths, catalogue tests/regression/ds.ui.cjs
```

### Visual regression (`npm run test:visual`)

Takes every page, tab and the main overlays in light and dark, on a desktop (1280×800) and a phone (390×844, touch),
with the sample plan and a fixed clock, and compares them pixel by pixel with a baseline. Screenshots depend on the
machine's fonts, so the baseline is taken on your machine from the commit you start from, and is never committed
(`tests/regression/visual-baseline/`, `visual-diff/` are in `.gitignore`):

```
git switch master && npm run test:visual -- --update      # baseline from the starting point
git switch my-branch && npm run test:visual               # what changed: list, and red diff images in visual-diff/
npm run test:visual -- --only=overview,dialog-goal --modes=light-phone   # a few screens while working
```

A screen counts as changed when any pixel differs by more than 8 of 255 in a channel (`VISUAL_THRESHOLD`; `VISUAL_RATIO` allows a share of pixels); a 1px change of a radius is caught.
It is the safety net of the design system migration (`docs/design-system-plan.md`): a step that should not change the
look must show 0 changed screens.


The browser tests build the test bundle first (`vite build --mode test --outDir dist-test`). In that build
`src/debug.js` puts every module's exports on `window` (`Store`, `Actions`, `Drive`, `IO`, `loadQr`…), so a test can
check the state behind what it clicks. `.env.test` gives it a made-up Google client ID, so Drive sync is built in.
They use Playwright's Chromium (`PLAYWRIGHT_BROWSERS_PATH` if the browsers live elsewhere) and write screenshots to
`tests/regression/shots/` (not in git).

## Test doubles (`tests/unit/helpers/`)

| Helper | Stands in for |
|---|---|
| `fakeFiles.js` | the File System Access API (a disk shared by "devices", like a synced folder), the handle store, localStorage, the sync state and key-value storage |
| `fakeDrive.js` | Google Drive's REST API as a `fetch` (list, metadata, download with ETag, create, update with `If-Match`, delete, tokens, offline) and Google's sign-in |
| `fakeServiceWorker.js` | a service worker's global scope, to run the generated `sw.js` |
| `fakeDom.js` | a small `document` (elements with attributes, children and listeners) for `h()` and the design system components |

`FakeDrive` is also what the Drive browser test answers Google's addresses with (Playwright `route`), so the unit and
browser tests agree on how Drive behaves.

## "Devices" in tests

Sync is tested with several devices at once. In unit tests a device is a `PlanStore` with its own storage and its own
sync object; in browser tests it is a Playwright browser context (its own localStorage, IndexedDB and private file
system), a computer (1360×900) or a phone (390×844, touch). After each change the tests compare, **text for text**, the
plans of every device and of the shared copy (the data file, or the Drive file).

## Suites that need more

`ui.test.cjs`, `smoke.cjs` and `calendar.ui.cjs` need private fixtures (`tests/fixtures/real*.json`, not in git) or
fixed dates; they are not part of `npm run check`. `tests/regression/engine.test.mjs` uses made-up plans only. The engine
checks against the private fixtures are in `tests/regression/engine.private.test.mjs` (`npm run test:private`), which is
gitignored with them because it names real amounts.
