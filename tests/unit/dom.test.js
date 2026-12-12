/**
 * @file Unit tests for h() (src/ui/dom.js), the function JSX compiles to: elements, text that never becomes markup,
 * components and Fragment. A tiny fake document stands in for the browser. Run with: npm test
 */
import test from 'node:test';
import assert from 'node:assert/strict';

/** Just enough of the DOM for h(): elements with attributes, listeners, text and children. */
class FakeElement {
  constructor(tag) {
    this.tagName = tag.toUpperCase();
    this.attributes = {};
    this.listeners = {};
    this.childNodes = [];
    this.className = '';
    this.textContent = '';
  }
  setAttribute(name, value) {
    this.attributes[name] = String(value);
  }
  addEventListener(type, fn) {
    this.listeners[type] = fn;
  }
  append(child) {
    this.childNodes.push(child);
  }
}
globalThis.document = { createElement: tag => new FakeElement(tag) };
const { h, Fragment } = await import('../../src/ui/dom.js');

test('h makes an element with its class, attributes, listeners and text', () => {
  const click = () => {};
  const el = h('button', { class: 'tipbtn', 'aria-label': 'More', onclick: click, text: 'i', hidden: false });
  assert.equal(el.tagName, 'BUTTON');
  assert.equal(el.className, 'tipbtn');
  assert.equal(el.attributes['aria-label'], 'More');
  assert.equal(el.listeners.click, click);
  assert.equal(el.textContent, 'i');
  assert.equal('hidden' in el.attributes, false, 'false leaves an attribute out');
});

test('strings stay text: markup in a child is never parsed', () => {
  const el = h('p', null, '<b>bold</b>');
  assert.deepEqual(el.childNodes, ['<b>bold</b>']);
});

test('null, undefined and false children are left out; arrays are flattened', () => {
  const el = h('div', null, null, false, undefined, ['a', ['b', null]], 'c');
  assert.deepEqual(el.childNodes, ['a', 'b', 'c']);
});

test('a component is called with its props and its children', () => {
  const Card = ({ title, children }) => h('section', { 'data-title': title }, ...children);
  const el = h(Card, { title: 'Goals' }, 'one', null, ['two']);
  assert.equal(el.tagName, 'SECTION');
  assert.equal(el.attributes['data-title'], 'Goals');
  assert.deepEqual(el.childNodes, ['one', 'two']);
});

test('a component without props or children still gets an empty children list', () => {
  let seen;
  const Probe = props => {
    seen = props;
    return null;
  };
  h(Probe, null);
  assert.deepEqual(seen, { children: [] });
});

test('Fragment gives its children to the parent, without a wrapper', () => {
  const el = h('ul', null, h(Fragment, null, h('li', null, 'a'), h('li', null, 'b')));
  assert.equal(el.childNodes.length, 2);
  assert.deepEqual(
    el.childNodes.map(child => child.tagName),
    ['LI', 'LI'],
  );
});
