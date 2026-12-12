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
  const tabs = h('nav', { class: 'subnav' });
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
  const tabs = h('nav', { class: 'subnav' });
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
