/**
 * @file Unit tests for the design system's foundation and layout components (src/ui/ds): what each one renders for
 * its props and defaults, that page() is Page, and the variant check. Their looks are tested in the browser
 * (tests/regression/ds.ui.cjs). Run with: npm test
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { installFakeDom } from './helpers/fakeDom.js';

installFakeDom();
const { h } = await import('../../src/ui/dom.js');
const ds = await import('../../src/ui/ds/index.js');
const { page, tabbedPage } = await import('../../src/ui/components/layout.js');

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
