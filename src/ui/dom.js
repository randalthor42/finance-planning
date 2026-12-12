/**
 * @file DOM helpers. All user text goes through textContent, never innerHTML.
 */
/* --- 6.1 DOM helpers. All user text goes through textContent, never innerHTML. --- */
export const $ = (s, r = document) => r.querySelector(s);
const PROPS = new Set(['value', 'checked', 'disabled', 'hidden', 'open', 'selected']);
/**
 * Creates a DOM element, or renders a component. JSX compiles to calls of this function (vite.config.js: esbuild's
 * jsxFactory), so `<Card title="x">…</Card>` is `h(Card, { title: 'x' }, …)`.
 * @param {string | function(Object): (Node | Node[] | string | null)} tag A tag name, or a component: a function
 *   called with the props and `children` (the children flattened, empty ones left out).
 * @param {?Object} attrs Attributes and properties. `text` sets textContent, `class` the class name, `on…` adds a
 *   listener; `null`, `undefined` and `false` are left out.
 * @param {...*} kids Children: nodes, strings (added as text, never as markup), arrays, or null/false (left out).
 * @returns {*} The element, or what the component returns.
 */
export function h(tag, attrs, ...kids) {
  if (typeof tag === 'function') {
    return tag({ ...attrs, children: kids.flat(Infinity).filter(child => child != null && child !== false) });
  }
  const e = document.createElement(tag);
  for (const k in attrs || {}) {
    const v = attrs[k];
    if (v == null || v === false) {
      continue;
    }
    if (k === 'text') {
      e.textContent = v;
    } else if (k === 'class') {
      e.className = v;
    } else if (k.startsWith('on')) {
      e.addEventListener(k.slice(2), v);
    } else if (PROPS.has(k)) {
      e[k] = v;
    } else {
      e.setAttribute(k, v === true ? '' : v);
    }
  }
  for (const c of kids.flat(Infinity)) {
    if (c != null && c !== false) {
      e.append(c);
    }
  }
  return e;
}
/**
 * JSX's `<>…</>`: its children, as they are (h() flattens them into the parent). Lets a component return several
 * siblings without a wrapping element.
 * @param {{children: Array}} props
 * @returns {Array} The children.
 */
export const Fragment = ({ children }) => children;
/** The namespace every SVG element is made in. */
const SVG = 'http://www.w3.org/2000/svg';

/**
 * Creates an SVG element (charts, icons). Unlike `h()`, every prop is an attribute and there are no listeners.
 * @param {string} tag An SVG tag (`'path'`, `'rect'` …).
 * @param {Record<string, string|number|null|undefined>} [attrs] Attributes; `null` and `undefined` are left out.
 * @param {...(Node|string|Array|null|undefined)} kids Children; arrays are flattened, `null` and `undefined` skipped.
 * @returns {SVGElement}
 */
export function sv(tag, attrs, ...kids) {
  const e = document.createElementNS(SVG, tag);
  for (const k in attrs || {}) {
    if (attrs[k] != null) {
      e.setAttribute(k, attrs[k]);
    }
  }
  for (const c of kids.flat()) {
    if (c != null) {
      e.append(c);
    }
  }
  return e;
}
