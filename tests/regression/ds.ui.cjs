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
      () => h(DS.Button, { label: 'x', variant: 'link' }),
      () => h(DS.Chip, { text: 'x', tone: 'acc' }),
      () => h(DS.ProgressBar, { value: 1, tone: 'over' }),
      () => h(DS.Field, { span: 'third' }, h('input')),
      () => h(DS.MonthPicker, { onChange() {}, size: 'lg' }),
    ].map(make => {
      try {
        make();
        return false;
      } catch {
        return true;
      }
    }),
  );
  ok(refused.every(Boolean), 'a gap, justify, icon, role, child count, variant, tone, span or size a component does not have is refused: ' + refused.join());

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
  ok((await page.locator('#main > .rw-page__head[data-tabs] > .rw-tabs').count()) === 1, 'Page: a page with tabs keeps them in its head');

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

  /* ---------- primitives: look from their tokens, behaviour, accessibility ---------- */
  /**
   * Renders components into a fixture and reads computed styles from them.
   * @param {string} code The body of a function of (DS, h, host) that appends what to measure and returns a result.
   * @returns {Promise<*>}
   */
  const probe = code =>
    page.evaluate(body => {
      document.getElementById('ds-fixture')?.remove();
      const host = h('div', { id: 'ds-fixture', style: 'width: 40rem' });
      document.getElementById('main').append(host);
      return new Function('DS', 'h', 'host', body)(DS, h, host);
    }, code);
  const buttons = await probe(`
    const read = props => {
      const element = h(DS.Button, { label: 'Go', ...props });
      host.append(element);
      const style = getComputedStyle(element);
      return { pad: style.padding, bg: style.backgroundColor, fg: style.color, border: style.borderColor, fs: style.fontSize };
    };
    const token = name => {
      const probe = h('i', { style: 'color: var(' + name + ')' });
      host.append(probe);
      return getComputedStyle(probe).color;
    };
    return {
      md: read({}), sm: read({ size: 'sm' }), primary: read({ variant: 'primary' }), ghost: read({ variant: 'ghost' }),
      danger: read({ danger: true }), disabled: read({ disabled: true }),
      accent: token('--color-accent'), bad: token('--color-bad'), off: token('--color-text-disabled'),
      icon: getComputedStyle(host.appendChild(h(DS.IconButton, { label: 'Edit', icon: 'edit' }))).padding,
    };
  `);
  ok(buttons.md.pad === '8px 12px' && buttons.sm.pad === '4px 8px', `Button: padding from --space-2/3, smaller when sm (${buttons.md.pad}, ${buttons.sm.pad})`);
  ok(buttons.primary.bg === buttons.accent && buttons.primary.border === buttons.accent, 'Button primary: the accent fill and border');
  ok(buttons.ghost.border === 'rgba(0, 0, 0, 0)' && buttons.ghost.bg === 'rgba(0, 0, 0, 0)', 'Button ghost: no fill, no border');
  ok(buttons.danger.fg === buttons.bad && buttons.disabled.fg === buttons.off, 'Button: danger text in the bad colour, disabled quieter by colour');
  ok(buttons.icon === '8px', 'IconButton: square padding (--space-2)');
  const spaced = await probe(`
    document.documentElement.style.setProperty('--space-3', '1rem');
    const element = h(DS.Button, { label: 'Go' });
    host.append(element);
    const pad = getComputedStyle(element).paddingLeft;
    document.documentElement.style.removeProperty('--space-3');
    return pad;
  `);
  ok(spaced === '16px', 'a spacing token changed once changes the button too: ' + spaced);
  const status = await probe(`
    const chip = tone => { const element = h(DS.Chip, { text: 'x', tone }); host.append(element); return getComputedStyle(element).backgroundColor; };
    const bar = h(DS.ProgressBar, { value: 1, max: 4, label: 'Saved' });
    host.append(bar);
    const amount = h(DS.Amount, { value: 5, format: 'signed', tone: 'auto' });
    host.append(amount);
    const good = h('i', { style: 'color: var(--color-good)' });
    host.append(good);
    return {
      tones: new Set(['neutral', 'good', 'bad', 'warn', 'accent'].map(chip)).size,
      fill: bar.firstChild.getBoundingClientRect().width / bar.getBoundingClientRect().width,
      bar: [bar.getAttribute('role'), bar.getAttribute('aria-valuenow'), bar.getAttribute('aria-label')].join(),
      amount: getComputedStyle(amount).color === getComputedStyle(good).color,
    };
  `);
  ok(status.tones === 5, 'Chip: five tones, five fills');
  ok(Math.abs(status.fill - 0.25) < 0.01 && status.bar === 'progressbar,1,Saved', 'ProgressBar: a quarter full, read aloud with its label');
  ok(status.amount, 'Amount: money coming in is green where the sign means something');
  await probe(`
    window.dsChanges = [];
    host.append(
      h(DS.Switch, { label: 'Autosave', onChange: on => dsChanges.push('switch ' + on) }),
      h(DS.Segmented, {
        label: 'Kind',
        value: 'a',
        options: [{ value: 'a', label: 'Alpha' }, { value: 'b', label: 'Beta' }],
        onChange: value => dsChanges.push('seg ' + value),
      }),
      h(DS.Field, { label: 'Amount', hint: 'What it costs' }, h(DS.MoneyInput, { onChange: n => dsChanges.push('money ' + n) })),
      h(DS.Field, { label: 'Month', group: true }, h(DS.MonthPicker, { value: '2026-11', onChange() {} })),
    );
  `);
  const fixture = page.locator('#ds-fixture');
  await fixture.getByRole('switch', { name: 'Autosave' }).focus();
  await page.keyboard.press('Space');
  await fixture.getByRole('button', { name: 'Beta' }).click();
  await fixture.getByRole('textbox', { name: 'Amount' }).click();
  await page.keyboard.type('1234+6');
  const changes = await page.evaluate(() => dsChanges.join('|'));
  ok(/^switch true\|seg b\|money 1\|.*money 1240$/.test(changes), 'Switch toggles with Space, Segmented reports the pick, MoneyInput adds 1234+6: ' + changes.slice(-40));
  const knob = await fixture.locator('.rw-switch input').evaluate(input => getComputedStyle(input, '::after').transform);
  ok(knob !== 'none', 'Switch: the knob slides when on');
  const described = await fixture.getByRole('textbox', { name: 'Amount' }).evaluate(input =>
    document.getElementById(input.getAttribute('aria-describedby'))?.textContent,
  );
  ok(described === 'What it costs', 'Field: the hint describes its control');
  ok(/1[.,]234/.test(await fixture.getByRole('textbox', { name: 'Amount' }).inputValue()), 'MoneyInput: thousands separated as it is typed');
  await fixture.locator('.rw-monthpicker').click();
  ok((await page.locator('.rw-popover .mpop-g button').count()) === 12, 'MonthPicker: opens a year of months');
  await page.keyboard.press('Escape');

  /* ---------- the catalogue ---------- */
  await page.evaluate(() => App.go('ds'));
  await page.waitForFunction(() => location.hash.startsWith('#/ds'));
  const catalogue = await page.evaluate(() => ({
    title: document.querySelector('#main h1').textContent,
    sections: [...document.querySelectorAll('#main [data-ds]')].map(section => section.dataset.ds),
    icons: document.querySelectorAll('#main .rw-icon').length,
  }));
  ok(catalogue.title === 'Design system', 'the catalogue opens at #/ds in a test build');
  ok(catalogue.sections.join() === 'Colours,Space and radius,Type,Icons,Layout,Buttons,Status,Forms,Cards,Lists,Overlays', 'the catalogue shows colours, scales, type, icons, layouts, buttons, status, forms, cards, lists and overlays: ' + catalogue.sections.join());
  ok(catalogue.icons >= 41, `the catalogue shows every icon (${catalogue.icons})`);
  const truncated = await page.evaluate(() => {
    const element = document.querySelector('[data-ds-truncate]');
    return element.scrollWidth > element.clientWidth && getComputedStyle(element).textOverflow === 'ellipsis';
  });
  ok(truncated, 'rw-truncate cuts a long line with an ellipsis');

  /* ---------- composites (Phase 5): lists, tables and overlays ---------- */
  const lists = await page.evaluate(() => {
    const section = document.querySelector('[data-ds="Lists"]');
    const sorted = section.querySelector('th[aria-sort="ascending"]');
    return {
      rows: section.querySelectorAll('.rw-list > .rw-row').length,
      firstBorder: getComputedStyle(section.querySelector('.rw-list > .rw-row')).borderTopWidth,
      fold: section.querySelector('button.rw-group')?.getAttribute('aria-expanded'),
      tabs: section.querySelector('.rw-tabs [aria-current="page"]')?.textContent,
      sorted: sorted ? sorted.textContent.trim() : null,
      amountAlign: getComputedStyle(section.querySelector('.rw-table td:last-child')).textAlign,
      headSticky: getComputedStyle(section.querySelector('.rw-table th')).position,
      legendOff: getComputedStyle(section.querySelector('.rw-legend > button[aria-pressed="false"]')).textDecorationLine,
      clear: section.querySelector('.rw-toolbar__clear')?.textContent,
    };
  });
  ok(lists.rows === 3 && lists.firstBorder === '1px', 'List: rows under each other, a hairline above each row that follows a group title');
  ok(lists.fold === 'true', 'ListGroup: a group that folds says whether its rows show');
  ok(lists.tabs === 'Calendar', 'Tabs: the chosen tab is aria-current="page"');
  ok(lists.sorted && lists.sorted.startsWith('Amount') && lists.amountAlign === 'right' && lists.headSticky === 'sticky', 'DataTable: the sorted column says so, amounts are right-aligned, the header sticks');
  ok(lists.legendOff === 'line-through', 'Legend: a hidden series is struck through');
  ok(lists.clear === 'Clear', 'Toolbar: a narrowed list offers Clear');

  await page.locator('[data-ds-open="menu"]').click();
  const menu = await page.evaluate(() => {
    const open = document.querySelector('body > .rw-menu[role="menu"]');
    return open && {
      items: open.querySelectorAll('[role="menuitem"]').length,
      title: open.querySelector('.rw-menu__title')?.textContent,
      danger: getComputedStyle(open.querySelector('[data-danger]')).color !== getComputedStyle(open.querySelector('[role="menuitem"]')).color,
      locked: document.documentElement.classList.contains('pop-lock'),
    };
  });
  ok(menu && menu.items === 3 && menu.title === 'Section' && menu.danger && menu.locked, 'Menu: opens at the pointer with its items, a section title and a red delete; the page stops scrolling');
  await page.keyboard.press('Escape');
  ok((await page.locator('body > .rw-menu').count()) === 0, 'Menu: Escape closes it');
  await page.locator('[data-ds-open="popover"]').click();
  ok((await page.locator('.rw-popover[role="dialog"][aria-label="Explanation"]').count()) === 1, 'Popover: a named panel opens by its button');
  await page.mouse.click(5, 5);
  ok((await page.locator('.rw-popover').count()) === 1, 'Popover: a press outside it closes it (only the in-place menu sample is left)');

  await page.locator('[data-ds-open="dialog"]').click();
  const dialog = await page.evaluate(() => {
    const open = document.querySelector('dialog.rw-dialog[open]');
    return open && {
      named: document.getElementById(open.getAttribute('aria-labelledby'))?.textContent,
      section: open.querySelector('.rw-form__section')?.textContent,
      handle: getComputedStyle(open.querySelector('.rw-dialog__handle')).display,
    };
  });
  ok(dialog && dialog.named === 'Add a savings goal', 'Dialog: opens as a modal named by its title');
  ok(dialog && dialog.section === 'Optional', 'Form: a FormSection divides the form');
  ok(dialog && dialog.handle === 'none', 'Dialog: no grab bar on a desktop');
  await page.keyboard.press('Escape');
  ok((await page.locator('dialog[open]').count()) === 0, 'Dialog: Escape closes it');
  await page.locator('[data-ds-open="confirm"]').click();
  ok((await page.locator('dialog[open] .rw-dialog__foot .rw-btn[data-danger]', { hasText: 'Delete' }).count()) === 1, 'ConfirmDialog: the yes button is red');
  await page.locator('dialog[open]').getByRole('button', { name: 'Cancel' }).click();
  await page.locator('[data-ds-open="toast"]').click();
  ok((await page.locator('#toasts .rw-toast[role="status"]', { hasText: 'Saved' }).count()) === 1, 'Toast: a notice shows, announced politely');

  await page.getByRole('button', { name: 'Dark', exact: true }).click();
  const dark = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  ok(dark === 'rgb(17, 17, 19)', 'the catalogue switches to the dark theme (Slate 1): ' + dark);

  /* ---------- touch: every control is at least 44px to tap ---------- */
  const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const touchPage = await phone.newPage();
  await touchPage.clock.setFixedTime(new Date('2026-11-05T10:00:00'));
  await touchPage.goto(PAGE);
  await touchPage.getByText('Look around with a sample plan').click();
  await touchPage.waitForSelector('#main h1');
  await touchPage.evaluate(() => App.go('ds'));
  await touchPage.waitForSelector('[data-ds="Forms"]');
  const small = await touchPage.evaluate(() =>
    [...document.querySelectorAll('#main :is(.rw-btn, .rw-segmented button, .rw-switch, .rw-input, .rw-monthpicker)')]
      .filter(element => element.getBoundingClientRect().height < 44)
      .map(element => element.className || element.textContent),
  );
  ok(small.length === 0, 'touch: buttons, segments, switches and fields are 44px or taller' + (small.length ? ': ' + small.slice(0, 4).join(' | ') : ''));
  const inputText = await touchPage.evaluate(() => getComputedStyle(document.querySelector('#main .rw-input')).fontSize);
  ok(inputText === '16px', 'touch: fields use 16px text, so iOS does not zoom: ' + inputText);

  /* a dialog on a phone is a bottom sheet as tall as its form; a swipe down on its head closes it */
  await touchPage.locator('[data-ds-open="confirm"]').click();
  await touchPage.waitForFunction(() => document.querySelector('dialog[open]').getAnimations().every(animation => animation.playState !== 'running'));
  const sheet = await touchPage.evaluate(() => {
    const open = document.querySelector('dialog.rw-dialog[open]');
    const rect = open.getBoundingClientRect();
    return { bottom: Math.round(rect.bottom), height: Math.round(rect.height), handle: getComputedStyle(open.querySelector('.rw-dialog__handle')).display };
  });
  ok(sheet.bottom === 844 && sheet.height < 400 && sheet.handle === 'block', `phone: a short dialog is a bottom sheet as tall as its content, with a grab bar (${sheet.height}px)`);
  const sheetHead = await touchPage.locator('dialog[open] .rw-dialog__head h2').boundingBox();
  const start = { x: sheetHead.x + sheetHead.width / 2, y: sheetHead.y + sheetHead.height / 2 };
  const client = await touchPage.context().newCDPSession(touchPage);
  await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [start] });
  for (let step = 1; step <= 6; step++) {
    await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: start.x, y: start.y + step * 30 }] });
  }
  await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await touchPage.waitForTimeout(100);
  ok((await touchPage.locator('dialog[open]').count()) === 0, 'phone: a swipe down on the head closes a dialog with no changes');
  await phone.close();

  await browser.close();
  const failed = problems.filter(problem => problem.startsWith('FAIL') || problem.startsWith('PAGE') || problem.startsWith('CONSOLE'));
  if (failed.length) {
    console.log('\n' + failed.join('\n'));
    console.log(`${failed.length} FAILED, ${passed} passed`);
    process.exit(1);
  }
  console.log(`DS UI OK (${passed} checks)`);
})();
