/**
 * @file Design system tests in a browser (docs/design-system-plan.md, "Testing the migration"): each component
 * against the real code and styles of the test build. Gaps come from the spacing tokens, a token changed once changes
 * every component that uses it, layouts rearrange by their own width (not the screen's), text roles and icon sizes
 * read their tokens, the focus ring shows, wrong props are refused, and the catalogue (#/ds) draws without errors.
 * Run with: npm run test:ds (builds dist-test first). Needs only the sample plan; the clock is fixed.
 */
const path = require('path');
const { chromium } = require('playwright');

const PAGE = 'file://' + path.resolve(__dirname, '../../dist-test/index.html');

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined });
  const problems = [];
  let passed = 0;

  /**
   * Records one check.
   * @param {boolean} condition
   * @param {string} message What should be true.
   * @returns {void}
   */
  const ok = (condition, message) => {
    if (condition) {
      passed++;
      console.log('ok  ', message);
    } else {
      problems.push('FAIL ' + message);
      console.log('FAIL', message);
    }
  };

  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  page.on('pageerror', error => problems.push('PAGE ERROR ' + error.message));
  page.on('console', message => message.type() === 'error' && problems.push('CONSOLE ' + message.text()));
  await page.clock.setFixedTime(new Date('2026-11-05T10:00:00'));
  await page.goto(PAGE);
  await page.getByText('Look around with a sample plan').click();
  await page.waitForSelector('#main h1');

  /**
   * Renders a component into a fresh box of a given width at the end of the page, and returns a measure of it.
   * @param {string} component A name on window.DS.
   * @param {object} props
   * @param {number} children How many labelled children (`div[data-n]`).
   * @param {string} width The box's CSS width.
   * @returns {Promise<{ gap: string, rows: number[], lefts: number[] }>} The row gap, and each child's top and left.
   */
  const render = (component, props, children, width) =>
    page.evaluate(
      ([name, given, count, boxWidth]) => {
        document.getElementById('ds-fixture')?.remove();
        const host = h('div', { id: 'ds-fixture', style: `width: ${boxWidth}` });
        const kids = Array.from({ length: count }, (_, index) =>
          h('div', { 'data-n': index, style: 'height: 2rem' }, String(index)),
        );
        host.append(h(DS[name], given, ...kids));
        document.getElementById('main').append(host);
        const element = host.firstElementChild;
        const boxes = [...element.children].map(child => child.getBoundingClientRect());
        return {
          gap: getComputedStyle(element).rowGap,
          rows: boxes.map(box => Math.round(box.top)),
          lefts: boxes.map(box => Math.round(box.left)),
        };
      },
      [component, props, children, width],
    );

  /* ---------- gaps come from the spacing tokens ---------- */
  ok((await render('Stack', null, 2, '40rem')).gap === '12px', 'Stack: gap 3 by default, 12px from --space-3');
  ok((await render('Stack', { gap: 'half' }, 2, '40rem')).gap === '2px', 'Stack: gap "half" is --space-half (2px)');
  ok((await render('Inline', null, 2, '40rem')).gap === '8px', 'Inline: gap 2 by default (8px)');
  await page.evaluate(() => document.documentElement.style.setProperty('--space-2', '10px'));
  const changedInline = await render('Inline', null, 2, '40rem');
  const changedStack = await render('Stack', { gap: 2 }, 2, '40rem');
  ok(changedInline.gap === '10px' && changedStack.gap === '10px', 'a token changed once changes every component using it');
  await page.evaluate(() => document.documentElement.style.removeProperty('--space-2'));

  /* ---------- layouts follow their own width ---------- */
  const stack = await render('Stack', null, 2, '40rem');
  ok(stack.rows[1] > stack.rows[0] && stack.lefts[0] === stack.lefts[1], 'Stack: children under each other');
  const wide = await render('Split', null, 2, '60rem');
  ok(wide.rows[0] === wide.rows[1] && wide.lefts[1] > wide.lefts[0], 'Split: side by side with room for both');
  const narrow = await render('Split', null, 2, '30rem');
  ok(narrow.rows[1] > narrow.rows[0], 'Split: stacked in a narrow box, on a desktop screen too');
  const sideFirst = await render('Split', { sideFirst: true }, 2, '30rem');
  ok(sideFirst.rows[1] < sideFirst.rows[0], 'Split: with sideFirst the side is on top when stacked');
  const sideStart = await render('Split', { side: 'start' }, 2, '60rem');
  const sideWidths = await page.evaluate(() =>
    [...document.querySelector('#ds-fixture .rw-split').children].map(child => child.getBoundingClientRect().width),
  );
  ok(sideStart.lefts[1] > sideStart.lefts[0] && sideWidths[0] < sideWidths[1], 'Split: side "start" makes the first child the narrow one');
  const twoColumns = await render('Columns', null, 4, '50rem');
  ok(new Set(twoColumns.lefts).size === 2, 'Columns: two columns with room');
  const oneColumn = await render('Columns', null, 4, '25rem');
  ok(new Set(oneColumn.lefts).size === 1, 'Columns: one column in a narrow box');
  const grid = await render('Grid', null, 6, '40rem');
  ok(new Set(grid.lefts).size === 4, 'Grid: as many tiles to a row as fit (4 of 150px in 640px)');
  const smallGrid = await render('Grid', { min: '18rem' }, 6, '40rem');
  ok(new Set(smallGrid.lefts).size === 2, 'Grid: min sets the narrowest tile (2 of 18rem in 40rem)');
  const spacer = await page.evaluate(() => {
    document.getElementById('ds-fixture')?.remove();
    const host = h('div', { id: 'ds-fixture', style: 'width: 40rem' });
    host.append(h(DS.Inline, null, h('span', null, 'a'), h(DS.Spacer), h('span', null, 'end')));
    document.getElementById('main').append(host);
    const end = host.querySelector('span:last-child').getBoundingClientRect();
    return Math.round(host.getBoundingClientRect().right - end.right);
  });
  ok(spacer === 0, 'Spacer: pushes what follows to the end of an Inline');

  /* ---------- tokens behind text and icons ---------- */
  const type = await page.evaluate(() => {
    const read = role => {
      const element = h(DS.Text, { role }, 'x');
      document.getElementById('main').append(element);
      const style = getComputedStyle(element);
      return { size: style.fontSize, weight: style.fontWeight, transform: style.textTransform };
    };
    return { headline: read('headline'), label: read('label'), caption: read('caption') };
  });
  ok(type.headline.size === '24px' && type.headline.weight === '700', 'Text: headline is --fs-figure, bold');
  ok(type.label.size === '12px' && type.label.transform === 'uppercase', 'Text: label is 12px and in capitals');
  ok(type.caption.size === '13px', 'Text: caption is 13px (whole pixels after Phase 2)');
  const icons = await page.evaluate(() =>
    ['sm', 'md', 'lg'].map(size => {
      const element = h(DS.Icon, { name: 'plus', size });
      document.getElementById('main').append(element);
      return Math.round(element.getBoundingClientRect().width);
    }),
  );
  ok(icons.join() === '14,18,24', 'Icon: sizes sm, md, lg are 14, 18 and 24px from the size tokens');

  /* ---------- wrong props are refused in test builds ---------- */
  const refused = await page.evaluate(() =>
    [
      () => h(DS.Stack, { gap: 10 }),
      () => h(DS.Inline, { justify: 'left' }),
      () => h(DS.Icon, { name: 'nope' }),
      () => h(DS.Text, { role: 'huge' }),
      () => h(DS.Split, null, h('div')),
    ].map(make => {
      try {
        make();
        return false;
      } catch {
        return true;
      }
    }),
  );
  ok(refused.every(Boolean), 'a gap, justify, icon, role or child count a component does not have is refused');

  /* ---------- Page on a real page ---------- */
  await page.evaluate(() => App.go('goals'));
  await page.waitForFunction(() => location.hash.startsWith('#/goals'));
  const head = await page.evaluate(() => {
    const element = document.querySelector('#main > .rw-page__head');
    return element && {
      title: element.querySelector('h1').textContent,
      actions: element.querySelectorAll('.rw-page__actions button').length,
      first: document.querySelector('#main').firstElementChild === element,
    };
  });
  ok(head && head.first && head.title === 'Savings goals' && head.actions > 0, 'Page: every page starts with its head, title and buttons');
  await page.evaluate(() => App.go('settings'));
  await page.waitForFunction(() => location.hash.startsWith('#/settings'));
  ok((await page.locator('#main > .rw-page__head[data-tabs] > .subnav').count()) === 1, 'Page: a page with tabs keeps them in its head');

  /* ---------- focus ring and hidden text ---------- */
  await page.evaluate(() => App.go('goals'));
  await page.waitForFunction(() => location.hash.startsWith('#/goals'));
  await page.locator('#main .rw-page__actions button').first().focus();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  const ring = await page.evaluate(() => {
    const style = getComputedStyle(document.activeElement);
    return style.outlineStyle + ' ' + style.outlineWidth;
  });
  ok(ring === 'solid 2px', 'the focus ring shows on a button reached with the keyboard: ' + ring);
  await page.evaluate(() => App.go('months'));
  await page.waitForSelector('.strip .rw-visually-hidden');
  const hidden = await page.evaluate(() => {
    const element = document.querySelector('.strip .rw-visually-hidden');
    const box = element.getBoundingClientRect();
    return { size: box.width <= 1 && box.height <= 1, text: element.textContent };
  });
  ok(hidden.size && hidden.text === 'this month', '"this month" is read aloud and not shown (rw-visually-hidden)');

  /* ---------- the catalogue ---------- */
  await page.evaluate(() => App.go('ds'));
  await page.waitForFunction(() => location.hash.startsWith('#/ds'));
  const catalogue = await page.evaluate(() => ({
    title: document.querySelector('#main h1').textContent,
    sections: [...document.querySelectorAll('#main [data-ds]')].map(section => section.dataset.ds),
    icons: document.querySelectorAll('#main .rw-icon').length,
  }));
  ok(catalogue.title === 'Design system', 'the catalogue opens at #/ds in a test build');
  ok(catalogue.sections.join() === 'Colours,Space and radius,Type,Icons,Layout', 'the catalogue shows colours, scales, type, icons and layouts');
  ok(catalogue.icons >= 41, `the catalogue shows every icon (${catalogue.icons})`);
  const truncated = await page.evaluate(() => {
    const element = document.querySelector('[data-ds-truncate]');
    return element.scrollWidth > element.clientWidth && getComputedStyle(element).textOverflow === 'ellipsis';
  });
  ok(truncated, 'rw-truncate cuts a long line with an ellipsis');
  await page.getByRole('button', { name: 'Dark', exact: true }).click();
  const dark = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  ok(dark === 'rgb(17, 17, 19)', 'the catalogue switches to the dark theme (Slate 1): ' + dark);

  await browser.close();
  const failed = problems.filter(problem => problem.startsWith('FAIL') || problem.startsWith('PAGE') || problem.startsWith('CONSOLE'));
  if (failed.length) {
    console.log('\n' + failed.join('\n'));
    console.log(`${failed.length} FAILED, ${passed} passed`);
    process.exit(1);
  }
  console.log(`DS UI OK (${passed} checks)`);
})();
