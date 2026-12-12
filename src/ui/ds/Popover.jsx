/**
 * @file Popover and Menu (DESIGN_SYSTEM.md §8.27, §8.28): a small floating panel by what opened it (a picker, an
 * explanation, a filter), and a menu of actions at the pointer or under its button. Only one is open at a time;
 * closePop() removes it and its listeners. While one is open nothing behind it scrolls (wheel, touch, keys, the
 * scroll bar): the panel is placed where it was opened and would otherwise float away from what it belongs to. A list
 * inside the panel still scrolls.
 */
import { clamp } from '../../core/util.js';
import { h } from '../dom.js';

/** The open panel, or null. It carries `anchor`, the element that opened it (a second click on it closes it). */
export let POP = null;

/** The dimmed page under a menu drawn as an action sheet; a tap on it closes the menu and reaches nothing else. */
let SCRIM = null;

/**
 * Whether a menu is drawn as an action sheet: on a phone or tablet held by touch (DESIGN_SYSTEM.md §6.2).
 * @returns {boolean}
 */
function menuAsSheet() {
  return matchMedia('(max-width: 56.25em) and (pointer: coarse)').matches;
}

/**
 * Closes the open panel when a press lands outside it and outside what opened it.
 * @param {MouseEvent} event
 * @returns {void}
 */
const popOutside = event => {
  if (POP && !POP.contains(event.target) && !POP.anchor.contains(event.target)) {
    closePop();
  }
};

/**
 * Closes the open panel, if any, and removes its listeners.
 * @returns {void}
 */
export function closePop() {
  if (SCRIM) {
    SCRIM.remove();
    SCRIM = null;
  }
  if (POP) {
    POP.remove();
    POP = null;
    document.removeEventListener('mousedown', popOutside, true);
    lockScroll(false);
  }
}

/** Keys that scroll the page when the focus is not in a text box. */
const SCROLL_KEYS = new Set([
  ' ',
  'PageUp',
  'PageDown',
  'Home',
  'End',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
]);

/**
 * Whether a wheel or touch over `target` can scroll something inside the open panel (a long menu, a list).
 * @param {EventTarget} target
 * @returns {boolean}
 */
function scrollsInPop(target) {
  for (let el = target instanceof Element ? target : null; el && POP && POP.contains(el); el = el.parentElement) {
    if (el.scrollHeight > el.clientHeight + 1) {
      return true;
    }
  }
  return false;
}

/**
 * Stops a wheel or touch scroll that would move the page behind the panel.
 * @param {Event} event
 * @returns {void}
 */
const stopScroll = event => {
  if (!scrollsInPop(event.target)) {
    event.preventDefault();
  }
};

/**
 * Stops a key that would scroll the page behind the panel (not while typing, not inside the panel).
 * @param {KeyboardEvent} event
 * @returns {void}
 */
const stopKeys = event => {
  const target = event.target instanceof Element ? event.target : null;
  const typing = target && target.closest('input, textarea, select, [contenteditable]');
  if (SCROLL_KEYS.has(event.key) && !typing && !(target && POP && POP.contains(target))) {
    event.preventDefault();
  }
};

/** Listener options of the scroll lock: it must be able to cancel, and it runs before the page's own listeners. */
const LOCK = { passive: false, capture: true };

/**
 * Stops (or lets again) every way of scrolling the page and the panels behind the open panel. The scroll bar of the
 * page cannot be dragged either; its gutter stays so nothing shifts (html.pop-lock).
 * @param {boolean} on
 * @returns {void}
 */
function lockScroll(on) {
  const method = on ? 'addEventListener' : 'removeEventListener';
  document[method]('wheel', stopScroll, LOCK);
  document[method]('touchmove', stopScroll, LOCK);
  document[method]('keydown', stopKeys, true);
  document.documentElement.classList.toggle('pop-lock', on);
}

/**
 * Makes `pop` the open panel and starts listening for a press outside it.
 * @param {HTMLElement} pop
 * @returns {void}
 */
function setOpen(pop) {
  POP = pop;
  document.addEventListener('mousedown', popOutside, true);
  lockScroll(true);
}

/**
 * One item of a menu: a button that closes the menu, then acts.
 * @param {{ item: [string, function(): void, string?] }} props The label, the action, and an old class word:
 *   `danger` (writes it in the bad colour), `on` (the current choice) or a page's own class.
 * @returns {HTMLButtonElement}
 */
function MenuItem({ item }) {
  const [label, action, className] = item;
  const words = String(className || '').split(/\s+/);
  const rest = words.filter(word => word && word !== 'danger' && word !== 'on').join(' ');
  return (
    <button
      type="button"
      role="menuitem"
      class={rest ? `rw-menu__item ${rest}` : 'rw-menu__item'}
      data-danger={words.includes('danger') ? 'true' : null}
      data-current={words.includes('on') ? 'true' : null}
      onclick={() => {
        closePop();
        action();
      }}
    >
      {label}
    </button>
  );
}

/**
 * One entry of a menu.
 * @param {{ entry: '-'|string|[string, function(): void, string?] }} props `'-'` is a dividing line, any other string
 *   a section title over the items that follow, an array an item.
 * @returns {HTMLElement}
 */
function MenuEntry({ entry }) {
  if (entry === '-') {
    return <hr class="rw-menu__sep" role="separator" />;
  }
  if (typeof entry === 'string') {
    return (
      <div class="rw-menu__title" role="presentation">
        {entry}
      </div>
    );
  }
  return <MenuItem item={entry} />;
}

/**
 * The panel of a menu, not yet placed.
 * @param {{ items: Array<'-'|string|[string, function(): void, string?]|null> }} props null entries are skipped.
 * @returns {HTMLDivElement}
 */
export function Menu({ items }) {
  return (
    <div class="rw-popover rw-menu" role="menu">
      {items.filter(Boolean).map(entry => (
        <MenuEntry entry={entry} />
      ))}
    </div>
  );
}

/**
 * Opens a menu at the pointer, or under the control when it was opened from the keyboard (Enter, Space, the menu
 * key: the event has no pointer position), and moves the focus to its first item in that case. On a phone held by
 * touch it is an action sheet instead: the items rise from the bottom over the dimmed page, each a full-width row.
 * @param {MouseEvent} event The click or contextmenu that opens it.
 * @param {Array<'-'|string|[string, function(): void, string?]|null>} items See Menu.
 * @returns {void}
 */
export function ctxMenu(event, items) {
  event.preventDefault();
  closePop();
  const pop = h(Menu, { items });
  pop.anchor = pop;
  const host = event.target.closest('dialog') || document.body;
  if (menuAsSheet()) {
    pop.setAttribute('data-place', 'sheet');
    SCRIM = <div class="rw-menu__scrim" />;
    host.append(SCRIM, pop);
    setOpen(pop);
    return;
  }
  host.append(pop);
  let x = event.clientX;
  let y = event.clientY;
  const owner = event.currentTarget instanceof Element ? event.currentTarget : event.target;
  if (event.detail === 0 && owner instanceof Element && !x && !y) {
    const rect = owner.getBoundingClientRect();
    x = rect.left;
    y = rect.bottom + 4;
  }
  pop.style.left = clamp(x, 8, Math.max(8, innerWidth - pop.offsetWidth - 8)) + 'px';
  pop.style.top = clamp(y, 8, Math.max(8, innerHeight - pop.offsetHeight - 8)) + 'px';
  const first = pop.querySelector('button');
  if (event.detail === 0 && first) {
    first.focus();
  }
  setOpen(pop);
}

/**
 * Opens a panel under `anchor` (above it when there is no room below), kept on screen.
 * @param {HTMLElement} anchor What opened it; a press on it does not count as outside.
 * @param {string} label What a screen reader calls the panel (role="dialog").
 * @param {function(HTMLDivElement): void} setup Fills the panel (and may add a class to it) before it is placed.
 * @returns {void}
 */
export function popover(anchor, label, setup) {
  closePop();
  const pop = <div class="rw-popover" role="dialog" aria-label={label} />;
  pop.anchor = anchor;
  setup(pop);
  (anchor.closest('dialog') || document.body).append(pop);
  const rect = anchor.getBoundingClientRect();
  const height = pop.offsetHeight;
  pop.style.top =
    (rect.bottom + 6 + height > innerHeight - 8 ? Math.max(8, rect.top - height - 6) : rect.bottom + 6) + 'px';
  pop.style.left = clamp(rect.left, 8, Math.max(8, innerWidth - pop.offsetWidth - 8)) + 'px';
  setOpen(pop);
}
