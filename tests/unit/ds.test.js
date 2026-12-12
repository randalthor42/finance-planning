/**
 * @file Unit tests for the design system's components (src/ui/ds): what each one renders for
 * its props and defaults, that page() is Page, and the variant check. Their looks are tested in the browser
 * (tests/regression/ds.ui.cjs). Run with: npm test
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { installFakeDom } from './helpers/fakeDom.js';

installFakeDom();
const { h } = await import('../../src/ui/dom.js');
const ds = await import('../../src/ui/ds/index.js');
const { amt, bar, chip, page, segc, tabbedPage } = await import('../../src/ui/components/layout.js');
const { btn, btnClass, buttonProps, ibtn } = await import('../../src/ui/components/button.js');
const { setFmt } = await import('../../src/core/format.js');
setFmt({ currency: 'EUR', numFmt: 'us', dateFmt: 'dmy', cents: true });

test('checkVariant accepts an allowed value and names the component, prop and choices otherwise', () => {
  assert.equal(ds.checkVariant('Stack', 'gap', 3, ds.GAPS), null);
  const problem = ds.checkVariant('Stack', 'gap', 10, ds.GAPS);
  assert.match(problem, /^Stack: gap 10 is not one of 0, "half", 1, 2/);
});

test('Stack: a column of its children, gap 3 by default, no align attribute when it stretches', () => {
  const el = h(ds.Stack, null, 'a', 'b');
  assert.equal(el.className, 'rw-stack');
  assert.equal(el.attributes['data-gap'], '3');
  assert.equal('data-align' in el.attributes, false);
  assert.deepEqual(el.childNodes, ['a', 'b']);
  assert.equal(h(ds.Stack, { gap: 'half', align: 'center' }).attributes['data-align'], 'center');
});

test('Inline: gap 2, wrapping, centred by default; only what differs is written', () => {
  const plain = h(ds.Inline, null, 'x');
  assert.equal(plain.className, 'rw-inline');
  assert.equal(plain.attributes['data-gap'], '2');
  assert.deepEqual(Object.keys(plain.attributes).sort(), ['data-gap']);
  const set = h(ds.Inline, { justify: 'between', align: 'baseline', wrap: false });
  assert.equal(set.attributes['data-justify'], 'between');
  assert.equal(set.attributes['data-align'], 'baseline');
  assert.equal(set.attributes['data-wrap'], 'false');
});

test('Split: the last child is the side by default; its width and "side first" are set only when asked', () => {
  const el = h(ds.Split, null, 'main', 'side');
  assert.equal(el.attributes['data-side'], 'end');
  assert.equal('style' in el.attributes, false);
  assert.equal('data-side-first' in el.attributes, false);
  const set = h(ds.Split, { side: 'start', sideWidth: '16rem', sideFirst: true }, 'side', 'main');
  assert.equal(set.attributes['data-side'], 'start');
  assert.equal(set.attributes.style, '--split-side: 16rem');
  assert.equal(set.attributes['data-side-first'], 'true');
});

test('Columns: two by default, three when asked', () => {
  assert.equal(h(ds.Columns).attributes['data-count'], '2');
  assert.equal(h(ds.Columns, { count: 3 }).attributes['data-count'], '3');
});

test('Grid: the narrowest tile is set only when it is not the default', () => {
  assert.equal('style' in h(ds.Grid).attributes, false);
  assert.equal(h(ds.Grid, { min: '12rem' }).attributes.style, '--grid-min: 12rem');
});

test('Spacer is hidden from screen readers', () => {
  const el = h(ds.Spacer);
  assert.equal(el.className, 'rw-spacer');
  assert.equal(el.attributes['aria-hidden'], 'true');
});

test('Text: the role class, a span by default, figures of one width with num', () => {
  const el = h(ds.Text, { role: 'caption' }, 'note');
  assert.equal(el.tagName, 'SPAN');
  assert.equal(el.className, 'rw-t-caption');
  assert.deepEqual(el.childNodes, ['note']);
  const figure = h(ds.Text, { role: 'figure', as: 'p', num: true }, '€1,775');
  assert.equal(figure.tagName, 'P');
  assert.equal(figure.className, 'rw-t-figure rw-num');
});

test('Icon: decoration by default, announced with a label, a size only when it is not medium', () => {
  const plain = h(ds.Icon, { name: 'plus' });
  assert.equal(plain.attributes.class, 'ico rw-icon');
  assert.equal(plain.attributes['aria-hidden'], 'true');
  assert.equal('data-size' in plain.attributes, false);
  const labelled = h(ds.Icon, { name: 'alert', size: 'lg', label: 'Warning' });
  assert.equal(labelled.attributes['data-size'], 'lg');
  assert.equal(labelled.attributes.role, 'img');
  assert.equal(labelled.attributes['aria-label'], 'Warning');
  assert.equal('aria-hidden' in labelled.attributes, false);
});

test('Page: the head (title, subtitle, actions) and then the children, in order', () => {
  const action = h('button', { text: 'Add' });
  const [head, ...rest] = h(ds.Page, { title: 'Goals', subtitle: 'What you save for.', actions: action }, 'one', 'two');
  assert.equal(head.className, 'rw-page__head');
  const [titleBlock, actions] = head.childNodes;
  const [heading, subtitle] = titleBlock.childNodes;
  assert.equal(heading.tagName, 'H1');
  assert.deepEqual(heading.childNodes, ['Goals']);
  assert.equal(subtitle.className, 'rw-page__subtitle');
  assert.equal(actions.className, 'rw-page__actions');
  assert.deepEqual(actions.childNodes, [action]);
  assert.deepEqual(rest, ['one', 'two']);
  assert.equal('data-tabs' in head.attributes, false);
});

test('Page: no subtitle element without a subtitle; tabs go last in the head and mark it', () => {
  const tabs = h('nav', { class: 'rw-tabs' });
  const [head] = h(ds.Page, { title: 'Settings', tabs });
  assert.equal(head.childNodes[0].childNodes.length, 1);
  assert.equal(head.childNodes.at(-1), tabs);
  assert.equal(head.attributes['data-tabs'], 'true');
});

test('page() and tabbedPage() give what Page gives', () => {
  const [head, body] = page('Loans', 'What you owe.', null, 'card');
  assert.equal(head.className, 'rw-page__head');
  assert.equal(head.childNodes[0].childNodes[1].className, 'rw-page__subtitle');
  assert.equal(body, 'card');
  const tabs = h('nav', { class: 'rw-tabs' });
  const [tabbedHead] = tabbedPage('Tools', null, null, tabs, 'tab');
  assert.equal(tabbedHead.attributes['data-tabs'], 'true');
});

test('Button: rw-btn with only what differs from the default written as data attributes', () => {
  const plain = h(ds.Button, { label: 'Save' });
  assert.equal(plain.tagName, 'BUTTON');
  assert.equal(plain.className, 'rw-btn');
  assert.equal(plain.attributes.type, 'button');
  assert.deepEqual(plain.childNodes, ['Save']);
  const set = h(ds.Button, { label: 'Delete', variant: 'ghost', size: 'sm', danger: true, pressed: false });
  assert.equal(set.attributes['data-variant'], 'ghost');
  assert.equal(set.attributes['data-size'], 'sm');
  assert.equal(set.attributes['data-danger'], '');
  assert.equal(set.attributes['aria-pressed'], 'false');
});

test('IconButton: square, ghost by default, its label read aloud and shown as a tooltip', () => {
  const el = h(ds.IconButton, { label: 'Edit', icon: 'edit' });
  assert.equal(el.className, 'rw-btn rw-iconbtn');
  assert.equal(el.attributes['data-variant'], 'ghost');
  assert.equal(el.attributes['aria-label'], 'Edit');
  assert.equal(el.attributes.title, 'Edit');
});

test('btn and ibtn read the old class words as props and keep the rest as classes', () => {
  assert.deepEqual(buttonProps('sm danger ghost wizard-adv'), {
    variant: 'ghost',
    size: 'sm',
    danger: true,
    class: 'wizard-adv',
  });
  const old = btn('Save', null, 'primary sm', 'plus');
  assert.equal(old.attributes['data-variant'], 'primary');
  assert.equal(old.attributes['data-size'], 'sm');
  assert.equal(ibtn('Edit', null, 'sm', 'edit').attributes['data-variant'], undefined);
  assert.deepEqual(btnClass('ghost icon navx'), { class: 'rw-btn rw-iconbtn navx', 'data-variant': 'ghost' });
});

test('Chip: a span, a button with an action; old tone names map to the new ones', () => {
  assert.equal(h(ds.Chip, { text: 'Paid', tone: 'good' }).attributes['data-tone'], 'good');
  assert.equal(h(ds.Chip, { text: 'x', onClick: () => {} }).tagName, 'BUTTON');
  assert.equal(chip('tracked', 'acc').attributes['data-tone'], 'accent');
  assert.equal(chip('over', 'over').attributes['data-tone'], 'bad');
  assert.equal(chip('plain').attributes['data-tone'], undefined);
});

test('Amount: coloured only with tone auto and above zero; amt keeps its two old forms', () => {
  assert.equal(h(ds.Amount, { value: 5, tone: 'auto' }).attributes['data-tone'], 'good');
  assert.equal(h(ds.Amount, { value: -5, tone: 'auto' }).attributes['data-tone'], undefined);
  assert.equal(amt(5).attributes['data-tone'], 'good');
  assert.equal(amt(5, true).attributes['data-tone'], undefined);
  assert.equal(amt(5).className, 'rw-amount');
  assert.match(h(ds.Amount, { value: 1250 }).childNodes[0], /1,250\.00/);
});

test('ProgressBar: the fill is clamped to 0–100%; a labelled bar is a progressbar', () => {
  const full = h(ds.ProgressBar, { value: 150 });
  assert.equal(full.childNodes[0].attributes.style, 'width:100%');
  assert.equal(full.attributes.role, undefined);
  const named = h(ds.ProgressBar, { value: 3, max: 4, label: 'Saved', tone: 'good' });
  assert.equal(named.attributes.role, 'progressbar');
  assert.equal(named.attributes['aria-valuemax'], '4');
  assert.equal(named.childNodes[0].attributes.style, 'width:75%');
  assert.equal(h(ds.ProgressBar, { value: 0, min: 2 }).childNodes[0].attributes.style, 'width:2%');
  assert.equal(bar(50, 'over').attributes['data-tone'], 'bad');
});

test('Switch: a checkbox announced as a switch, inside its label', () => {
  const sw = h(ds.Switch, { label: 'Autosave', checked: true });
  assert.equal(sw.tagName, 'LABEL');
  assert.equal(sw.className, 'rw-switch');
  const box = sw.childNodes[0];
  assert.equal(box.attributes.role, 'switch');
  assert.equal(box.checked, true);
  const own = h('input', { type: 'checkbox' });
  assert.equal(h(ds.Switch, { input: own }).childNodes[0], own);
});

test('Segmented: the chosen option is pressed, the others not', () => {
  const seg = h(ds.Segmented, {
    options: [
      { value: 'a', label: 'A' },
      { value: 'b', label: 'B' },
    ],
    value: 'b',
    onChange: () => {},
    label: 'Pick',
  });
  assert.deepEqual(
    seg.childNodes.map(button => button.attributes['aria-pressed']),
    ['false', 'true'],
  );
  assert.equal(seg.attributes.role, 'group');
  assert.equal(segc([[1, 'One']], 1, () => {}).className, 'rw-segmented');
});

test('Field: a label around its control, half width when asked, the hint linked to the control', () => {
  const input = h(ds.TextInput, { value: 'x' });
  const field = h(ds.Field, { label: 'Name', hint: 'As on the bill', span: 'half' }, input);
  assert.equal(field.tagName, 'LABEL');
  assert.equal(field.attributes['data-span'], 'half');
  const hint = field.childNodes[2];
  assert.equal(hint.className, 'rw-field__hint');
  assert.equal(input.attributes['aria-describedby'], hint.attributes.id);
  assert.equal(h(ds.Field, { label: 'Kind', group: true }, h('div')).tagName, 'DIV');
});

test('inputs: one class, tabular digits for numbers and times', () => {
  assert.equal(h(ds.TextInput, {}).className, 'rw-input');
  assert.equal(h(ds.NumberInput, { value: 3 }).className, 'rw-input num');
  assert.equal(h(ds.TimeInput, {}).attributes.type, 'time');
  assert.equal(h(ds.PasswordInput, {}).attributes.autocomplete, 'new-password');
  assert.equal(h(ds.Select, { options: [{ value: 1, label: 'One' }], value: 1 }).value, '1');
});

test('Card: a section with its head; switched off it says so as a tone', () => {
  const card = h(ds.Card, { title: 'Loans', subtitle: 'What you owe.', tone: 'off' }, 'body');
  assert.equal(card.tagName, 'SECTION');
  assert.equal(card.className, 'rw-card');
  assert.equal(card.attributes['data-tone'], 'off');
  assert.equal(card.childNodes[0].className, 'rw-card__head');
  assert.equal(card.childNodes.at(-1), 'body');
});

test('KpiTile: label, value and sub-line, the value coloured only with a tone', () => {
  const tile = h(ds.KpiTile, { label: 'Debt', value: '€7,139', sub: 'Not paid off', tone: 'bad' });
  assert.equal(tile.className, 'rw-kpi');
  const [label, value, sub] = tile.childNodes.filter(Boolean);
  assert.equal(label.className, 'rw-kpi__label');
  assert.equal(value.attributes['data-tone'], 'bad');
  assert.equal(sub.className, 'rw-kpi__sub');
});

test('Note: a tone, and info by default', () => {
  assert.equal(h(ds.Note, { text: 'Hello' }).attributes['data-tone'], 'info');
  assert.equal(h(ds.Note, { tone: 'warn', text: 'Careful' }).attributes['data-tone'], 'warn');
  assert.match(ds.checkVariant('Note', 'tone', 'red', ds.NOTE_TONES), /^Note: tone "red"/);
});

test('Row: an opening row has a real button for its title and a delete button named after it', () => {
  const row = h(ds.Row, { title: 'Rent', detail: 'Housing', onOpen: () => {}, onDelete: () => {} });
  assert.equal(row.className, 'rw-row click');
  const body = row.childNodes.find(child => child && child.className === 'rw-row__body');
  const go = body.childNodes[0].childNodes[0];
  assert.equal(go.tagName, 'BUTTON');
  assert.equal(go.className, 'row-go');
  const del = row.childNodes.at(-1);
  assert.equal(del.className, 'rw-row__delete');
  assert.equal(del.attributes['aria-label'], 'Delete Rent');
  assert.equal(h(ds.List, null, row).className, 'rw-list');
});

test('ListGroup: a plain title, or a button that says whether its rows show and whether all are done', () => {
  assert.equal(h(ds.ListGroup, { title: 'Bills' }).tagName, 'DIV');
  const fold = h(ds.ListGroup, {
    title: 'Bills',
    count: '3 of 3 paid',
    allDone: true,
    open: false,
    onToggle: () => {},
  });
  assert.equal(fold.tagName, 'BUTTON');
  assert.equal(fold.attributes['aria-expanded'], 'false');
  assert.equal(fold.attributes['data-fold'], 'closed');
  const count = fold.childNodes.find(child => child && child.className === 'rw-group__count');
  assert.equal(count.attributes['data-all'], 'true');
});

test('Tabs: a named navigation; the chosen tab is the current page; a menu row says its level', () => {
  const chosen = [];
  const tabs = h(ds.Tabs, {
    label: 'Settings',
    items: [
      { id: 'a', label: 'One' },
      { id: 'b', label: 'Two' },
    ],
    value: 'b',
    onChange: id => chosen.push(id),
  });
  assert.equal(tabs.tagName, 'NAV');
  assert.equal(tabs.attributes['aria-label'], 'Settings');
  assert.equal('data-level' in tabs.attributes, false);
  assert.deepEqual(
    tabs.childNodes.map(tab => tab.attributes['aria-current'] ?? null),
    [null, 'page'],
  );
  tabs.childNodes[0].listeners.click();
  assert.deepEqual(chosen, ['a']);
  const menu = h(ds.Tabs, { label: 'Pages', items: [], value: null, onChange: () => {}, level: 'menu' });
  assert.equal(menu.attributes['data-level'], 'menu');
});

test('Legend: switches for series that can be hidden, quiet text for one that only explains', () => {
  const toggles = h(ds.Legend, {
    items: [
      { label: 'Cash', color: '--s-cash', fixed: true },
      { label: 'Debt', color: '--s-debt', on: false, onToggle: () => {} },
      null,
    ],
  });
  assert.equal('data-static' in toggles.attributes, false);
  const [cash, debt] = toggles.childNodes;
  assert.equal(cash.attributes['aria-pressed'], 'true');
  assert.equal(cash.disabled, true);
  assert.equal(debt.attributes['aria-pressed'], 'false');
  assert.equal(debt.childNodes[0].attributes.style, 'background:var(--s-debt)');
  const plain = h(ds.Legend, { items: [{ label: 'Below zero', color: '--bad' }] });
  assert.equal(plain.attributes['data-static'], 'true');
  assert.equal(plain.childNodes[0].tagName, 'SPAN');
});

test('Toolbar: a search pill, pill buttons and selects, and Clear only when there is something to clear', () => {
  const search = h(ds.ToolbarSearch, { value: 'gym', label: 'Search this list', onInput: () => {} });
  assert.equal(search.className, 'rw-toolbar__search');
  assert.equal(search.childNodes[1].attributes['aria-label'], 'Search this list');
  const filter = h(ds.ToolbarButton, { menu: true, active: true, onClick: () => {} }, 'Category: 2');
  assert.equal(filter.attributes['data-active'], 'true');
  assert.match(filter.childNodes.at(-1).getAttribute('class'), /rw-toolbar__arrow/);
  const select = h(ds.ToolbarSelect, {
    label: 'Order',
    value: 'old',
    options: [
      ['new', 'Newest'],
      ['old', 'Oldest'],
    ],
    onChange: () => {},
  });
  assert.equal(select.className, 'rw-toolbar__button rw-toolbar__select');
  assert.deepEqual(
    select.childNodes.map(option => Boolean(option.selected)),
    [false, true],
  );
  assert.equal(h(ds.ToolbarCount, { text: '3 of 17' }).childNodes.filter(Boolean).length, 1);
  assert.equal(h(ds.ToolbarCount, { text: '3 of 17', onClear: () => {} }).childNodes[1].className, 'rw-toolbar__clear');
});

test('DataTable: a sortable column says how it is sorted; text columns are marked left; more rows offer a button', () => {
  const sorts = [];
  const table = h(ds.DataTable, {
    rows: [{ name: 'Rent', amount: 950 }],
    columns: [
      { label: 'Name', value: row => row.name, cell: row => row.name },
      { label: 'Note', align: 'left', cell: () => 'monthly' },
      { label: 'Amount', value: row => row.amount, cell: row => String(row.amount) },
    ],
    sort: { column: 2, descending: true },
    onSort: position => sorts.push(position),
    more: { shown: 1, total: 5, step: 200, onMore: () => {} },
  });
  assert.equal(table.className, 'rw-table');
  const [thead, tbody] = table.childNodes[0].childNodes;
  const heads = thead.childNodes[0].childNodes;
  assert.deepEqual(
    heads.map(cell => cell.attributes['aria-sort'] ?? null),
    ['none', null, 'descending'],
  );
  heads[0].childNodes[0].listeners.click();
  assert.deepEqual(sorts, [0]);
  assert.equal(tbody.childNodes[0].childNodes[1].attributes.class ?? tbody.childNodes[0].childNodes[1].className, 'tl');
  assert.equal(table.childNodes[1].className, 'rw-table__more');
});

test('Toast: a tone, a failure announced at once, Undo as its action', () => {
  const done = h(ds.Toast, { text: 'Saved', onDismiss: () => {} });
  assert.equal(done.className, 'rw-toast');
  assert.equal('data-tone' in done.attributes, false);
  assert.equal(done.attributes.role, 'status');
  const failed = h(ds.Toast, { text: 'Could not save', tone: 'bad', onDismiss: () => {} });
  assert.equal(failed.attributes.role, 'alert');
  const undo = h(ds.Toast, {
    text: 'Deleted',
    tone: 'accent',
    action: { label: 'Undo', onClick: () => {} },
    onDismiss: () => {},
  });
  assert.equal(undo.childNodes[2].className, 'rw-toast__action');
});

test('Form: two columns by default, one when asked; not validated by the browser; a section title', () => {
  const form = h(ds.Form, null, 'field');
  assert.equal(form.tagName, 'FORM');
  assert.equal(form.className, 'rw-form');
  assert.equal('novalidate' in form.attributes, true);
  assert.equal('data-columns' in form.attributes, false);
  const group = h(ds.Form, { columns: 1, as: 'div' });
  assert.equal(group.tagName, 'DIV');
  assert.equal(group.attributes['data-columns'], '1');
  assert.equal(h(ds.FormSection, { title: 'Optional' }).className, 'rw-form__section');
  assert.equal(h(ds.FormError, {}).attributes.role, 'alert');
});

test('Dialog: a dialog named by its title, with its size and place written only when they differ', () => {
  const dialog = h(ds.Dialog, {
    title: 'Add a goal',
    titleId: 'dlg-1',
    size: 'wide',
    body: 'body',
    footer: 'foot',
    onClose: () => {},
  });
  assert.equal(dialog.tagName, 'DIALOG');
  assert.equal(dialog.attributes['aria-labelledby'], 'dlg-1');
  assert.equal(dialog.attributes['data-size'], 'wide');
  assert.equal('data-place' in dialog.attributes, false);
  const [head, body] = dialog.childNodes[0].childNodes;
  assert.equal(head.childNodes[1].attributes.id, 'dlg-1');
  assert.equal(body.className, 'rw-dialog__body');
  assert.equal(
    h(ds.Dialog, { title: 'Search', titleId: 'x', place: 'top', onClose: () => {} }).attributes['data-place'],
    'top',
  );
  assert.match(ds.checkVariant('Dialog', 'size', 'huge', ds.DIALOG_SIZES), /^Dialog: size "huge"/);
});

test('Grip: a button named for screen readers and keyboards', () => {
  const grip = h(ds.Grip, {});
  assert.equal(grip.className, 'rw-grip');
  assert.match(grip.attributes['aria-label'], /arrow keys/);
  const list = ['a', 'b', 'c'];
  ds.moveIn(list, 0, 2);
  assert.deepEqual(list, ['b', 'c', 'a']);
});
