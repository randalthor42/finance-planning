/**
 * @file Visual regression (design system migration, Phase 0): screenshots of every page, tab and the main overlays, in light
 * and dark, on a desktop and on a phone, compared pixel by pixel with a baseline taken from the code before a change.
 * Uses the sample plan and a fixed clock, so no personal data and the same picture every run. No extra dependency:
 * the PNGs are compared on a canvas inside Chromium.
 *
 *   npm run test:visual -- --update     take the baseline (run it on the commit you start from, e.g. master)
 *   npm run test:visual                 compare the current code with that baseline
 *   npm run test:visual -- --only=overview,dialog-goal --modes=light-desktop
 *
 * Baseline and diff images are kept out of git (tests/regression/visual-baseline/, visual-diff/): screenshots depend on
 * the machine's fonts, so each machine takes its own baseline from the starting commit. A screen counts as changed
 * when more than VISUAL_RATIO (default 0: any pixel) of its pixels differ by more than VISUAL_THRESHOLD (default 8 of
 * 255) in any channel. Exit code 1 when a screen changed, was added or is missing.
 */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const PAGE = 'file://' + path.resolve(__dirname, '../../dist-test/index.html');
const BASE = path.join(__dirname, 'visual-baseline');
const DIFF = path.join(__dirname, 'visual-diff');
const args = process.argv.slice(2);
const UPDATE = args.includes('--update');
/**
 * The value of a `--name=value` argument.
 * @param {string} name
 * @returns {string|undefined}
 */
const option = name => (args.find(a => a.startsWith(`--${name}=`)) || '').split('=')[1];
const ONLY = option('only') ? option('only').split(',') : null;
const THRESHOLD = Number(process.env.VISUAL_THRESHOLD || 8);
const RATIO = Number(process.env.VISUAL_RATIO || 0);

/** The four ways every screen is taken: theme × device. */
const ALL_MODES = [
  { name: 'light-desktop', theme: 'light', context: { viewport: { width: 1280, height: 800 } } },
  { name: 'dark-desktop', theme: 'dark', context: { viewport: { width: 1280, height: 800 } } },
  {
    name: 'light-phone',
    theme: 'light',
    context: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
  },
  {
    name: 'dark-phone',
    theme: 'dark',
    context: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
  },
];
const MODES = option('modes') ? ALL_MODES.filter(m => option('modes').split(',').includes(m.name)) : ALL_MODES;

/** Stops everything that moves, so two runs give the same pixels. */
const STILL = `*, *::before, *::after { transition: none !important; animation: none !important; caret-color: transparent !important; }`;

/**
 * Shows a page (core/route.js) and waits until its address is the current one.
 * @param {import('playwright').Page} pg
 * @param {string} view The view's name, as in `App.go`.
 * @param {object} [extra] More view state (`mview`, `ftab`, `stab` …).
 * @returns {Promise<void>}
 */
const show = async (pg, view, extra = {}) => {
  await pg.evaluate(([v, e]) => App.go(v, e), [view, extra]);
  await pg.waitForFunction(v => location.hash.startsWith('#/' + v), view);
  await pg.waitForTimeout(150);
};

/**
 * A screen that shows a page, as a person following a link would.
 * @param {string} view
 * @param {object} [extra]
 * @returns {(pg: import('playwright').Page) => Promise<void>}
 */
const go = (view, extra = {}) =>
  async function (pg) {
    await show(pg, view, extra);
  };

/**
 * A screen that calls a function the test build puts on window (src/debug.js), to open an overlay.
 * @param {string} view The page to show first.
 * @param {Function|string} code Run in the page.
 * @returns {(pg: import('playwright').Page) => Promise<void>}
 */
const call = (view, code) =>
  async function (pg) {
    await show(pg, view);
    await pg.evaluate(code);
  };

/**
 * A screen that clicks the first element matching a selector, after showing a page.
 * @param {string} view
 * @param {string} selector
 * @returns {(pg: import('playwright').Page) => Promise<void>}
 */
const click = (view, selector) =>
  async function (pg) {
    await show(pg, view);
    await pg.locator(selector).first().click();
  };

/**
 * The screens. Tabs come from the app itself, so a new tab is covered without editing this file.
 * @param {import('playwright').Page} pg
 * @param {{ name: string }} mode One of ALL_MODES (the day sheet is taken on phones only).
 * @returns {Promise<Array<[string, Function]>>} Name and action of each screen.
 */
async function screens(pg, mode) {
  const tabs = await pg.evaluate(() => ({
    settings: (window.STABS || []).map(t => t[0]),
    tools: (window.TOOLS || []).map(t => t[0]),
    forecast: (window.FTABS || []).map(t => t[0]),
  }));
  const list = [
    ['overview', go('overview')],
    ['months', go('months', { mview: 'list' })],
    ['months-days', go('months', { mview: 'days' })],
    ['months-calendar', go('months', { mview: 'calendar' })],
    ['agenda', go('agenda')],
    ['accounts', go('accounts')],
    ['recurring', go('recurring')],
    ['subs', go('subs')],
    ['items', go('items')],
    ['trips', go('trips')],
    ['wishes', go('wishes')],
    ['goals', go('goals')],
    ['loans', go('loans')],
    ['review', go('review')],
    ['audit', go('audit')],
    ...tabs.forecast.map(tab => [`forecast-${tab}`, go('forecast', { ftab: tab })]),
    ...tabs.tools.map(tab => [`tools-${tab}`, go('tools', { ttab: tab })]),
    ...tabs.settings.map(tab => [`settings-${tab}`, go('settings', { stab: tab })]),
    /** overlays */
    ['dialog-goal', call('goals', () => goalModal())],
    ['dialog-trip', call('trips', () => tripModal())],
    ['dialog-balances', call('overview', () => balancesModal())],
    ['dialog-confirm', call('overview', () => confirmModal('Delete this?', 'This cannot be undone.', 'Delete', () => {}))],
    [
      'dialog-row',
      async function (pg2) {
        await show(pg2, 'months', { mview: 'list' });
        await pg2.locator('#main .rw-row.click .row-go').first().focus();
        await pg2.keyboard.press('Enter');
      },
    ],
    ['menu-row', click('trips', '#main [aria-haspopup="menu"]')],
    ['menu-add', click('overview', 'button.addbtn:visible, button[aria-label="Add"]:visible')],
    [
      'search',
      async function (pg2) {
        await show(pg2, 'overview');
        await pg2.keyboard.press('Control+k');
      },
    ],
    ['toast', call('overview', () => toast('Saved'))],
  ];
  if (mode.context.isMobile) {
    /** the day sheet of the calendar is a phone-only overlay */
    list.push([
      'sheet-day',
      async function (pg2) {
        await show(pg2, 'months', { mview: 'calendar' });
        await pg2.locator('#main .cal-d').nth(10).click();
      },
    ]);
  }
  return ONLY ? list.filter(([name]) => ONLY.includes(name)) : list;
}

/**
 * Compares two PNGs inside the browser.
 * @param {import('playwright').Page} cmp A blank page used as the canvas.
 * @param {Buffer} before
 * @param {Buffer} after
 * @returns {Promise<{ ratio: number, changed: number, sizeChanged: boolean, png: Buffer }>} The share and count of
 *   pixels that differ, whether the size changed, and a diff image (changed pixels red over a faded copy).
 */
async function compare(cmp, before, after) {
  const result = await cmp.evaluate(
    async ([a, b, threshold]) => {
      const load = src =>
        new Promise((resolve, reject) => {
          const img = new Image();
          img.onload = () => resolve(img);
          img.onerror = reject;
          img.src = 'data:image/png;base64,' + src;
        });
      const [ia, ib] = await Promise.all([load(a), load(b)]);
      const width = Math.max(ia.width, ib.width);
      const height = Math.max(ia.height, ib.height);
      const pixels = img => {
        const c = document.createElement('canvas');
        c.width = width;
        c.height = height;
        const x = c.getContext('2d');
        x.drawImage(img, 0, 0);
        return x.getImageData(0, 0, width, height).data;
      };
      const pa = pixels(ia);
      const pb = pixels(ib);
      const out = document.createElement('canvas');
      out.width = width;
      out.height = height;
      const ox = out.getContext('2d');
      const od = ox.createImageData(width, height);
      let changed = 0;
      for (let i = 0; i < pa.length; i += 4) {
        const diff = Math.max(
          Math.abs(pa[i] - pb[i]),
          Math.abs(pa[i + 1] - pb[i + 1]),
          Math.abs(pa[i + 2] - pb[i + 2]),
          Math.abs(pa[i + 3] - pb[i + 3]),
        );
        const grey = (pb[i] + pb[i + 1] + pb[i + 2]) / 3;
        if (diff > threshold) {
          changed++;
          od.data.set([230, 30, 60, 255], i);
        } else {
          od.data.set([grey, grey, grey, 70], i);
        }
      }
      ox.putImageData(od, 0, 0);
      return {
        ratio: changed / (width * height),
        changed,
        sizeChanged: ia.width !== ib.width || ia.height !== ib.height,
        png: out.toDataURL('image/png').split(',')[1],
      };
    },
    [before.toString('base64'), after.toString('base64'), THRESHOLD],
  );
  return { ...result, png: Buffer.from(result.png, 'base64') };
}

(async () => {
  if (!fs.existsSync(PAGE.replace('file://', ''))) {
    console.error('dist-test/index.html is missing: run "npm run test:visual" (it builds the test build first).');
    process.exit(1);
  }
  fs.mkdirSync(BASE, { recursive: true });
  fs.rmSync(DIFF, { recursive: true, force: true });
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined });
  const cmp = await (await browser.newContext()).newPage();
  const report = { same: [], changed: [], added: [], missing: [], failed: [] };

  for (const mode of MODES) {
    const ctx = await browser.newContext({ ...mode.context, deviceScaleFactor: 1, reducedMotion: 'reduce' });
    const pg = await ctx.newPage();
    pg.setDefaultTimeout(5000);
    await pg.clock.setFixedTime(new Date('2026-11-05T10:00:00'));
    await pg.goto(PAGE);
    await pg.addStyleTag({ content: STILL });
    /** the first screen: the welcome page, before any plan exists */
    const shots = [['welcome', null]];
    await pg.getByText('Look around with a sample plan').waitFor();
    const welcome = await pg.screenshot({ fullPage: true });
    await pg.getByText('Look around with a sample plan').click();
    await pg.waitForSelector('#main h1');
    await pg.evaluate(theme => {
      Store.setPref('theme', theme);
      App.render();
    }, mode.theme);
    const list = await screens(pg, mode);
    shots.push(...list);
    for (const [name, show] of shots) {
      if (ONLY && !ONLY.includes(name)) {
        continue;
      }
      const id = `${name}.${mode.name}`;
      let png;
      try {
        if (show) {
          await pg.keyboard.press('Escape');
          await pg.keyboard.press('Escape');
          await pg.evaluate(() => {
            document.querySelectorAll('dialog[open]').forEach(d => d.close());
            document.querySelectorAll('.rw-toast').forEach(t => t.remove());
            document.activeElement?.blur();
            window.scrollTo(0, 0);
          });
          /** closing an overlay goes Back in history a moment later (ui/overlayHistory.js): let it land first */
          await pg.waitForTimeout(250);
          await show(pg);
          await pg.waitForTimeout(250);
          await pg.addStyleTag({ content: STILL });
          png = await pg.screenshot({ fullPage: !/^(dialog|menu|search|toast|sheet)/.test(name) });
        } else {
          png = welcome;
        }
      } catch (e) {
        report.failed.push(`${id}: ${e.message.split('\n')[0]}`);
        continue;
      }
      const file = path.join(BASE, id + '.png');
      if (UPDATE) {
        fs.writeFileSync(file, png);
        report.added.push(id);
        continue;
      }
      if (!fs.existsSync(file)) {
        report.added.push(id);
        continue;
      }
      const result = await compare(cmp, fs.readFileSync(file), png);
      if (result.sizeChanged || result.ratio > RATIO) {
        fs.mkdirSync(DIFF, { recursive: true });
        fs.writeFileSync(path.join(DIFF, id + '.diff.png'), result.png);
        fs.writeFileSync(path.join(DIFF, id + '.now.png'), png);
        const size = result.sizeChanged ? ', size changed' : '';
        report.changed.push(`${id}: ${(result.ratio * 100).toFixed(2)} % of pixels${size}`);
      } else {
        report.same.push(id);
      }
    }
    await ctx.close();
  }
  if (!UPDATE && !ONLY) {
    const taken = new Set([...report.same, ...report.changed.map(s => s.split(':')[0]), ...report.added]);
    for (const file of fs.readdirSync(BASE)) {
      const id = file.replace(/\.png$/, '');
      if (MODES.some(m => id.endsWith('.' + m.name)) && !taken.has(id)) {
        report.missing.push(id);
      }
    }
  }
  await browser.close();

  const section = (title, items) => {
    if (items.length) {
      console.log(`\n${title} (${items.length})`);
      items.forEach(item => console.log('  ' + item));
    }
  };
  if (UPDATE) {
    section('Baseline taken', report.added);
  } else {
    section('Changed', report.changed);
    section('New (no baseline yet)', report.added);
    section('Missing (in the baseline, not taken now)', report.missing);
  }
  section('Could not be taken', report.failed);
  console.log(`\n${report.same.length} same, ${report.changed.length} changed, ${UPDATE ? report.added.length + ' taken, ' : ''}${report.failed.length} failed.`);
  if (report.changed.length) {
    console.log(`Diff images: ${path.relative(process.cwd(), DIFF)}/ (red: changed pixels; *.now.png: the new screen)`);
  }
  const bad = report.failed.length || (!UPDATE && (report.changed.length || report.added.length || report.missing.length));
  process.exit(bad ? 1 : 0);
})();
