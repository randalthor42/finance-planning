/**
 * @file Tabs (DESIGN_SYSTEM.md §8.23): a row of tabs that are pages. Each tab has its own address (core/route.js), so
 * the row is a navigation, not a tab panel: the chosen tab is aria-current="page" and Back returns to the one before.
 * A row wider than the screen scrolls sideways, and a fade on a side says there are more tabs that way.
 */
import { h } from '../dom.js';
import { assertVariant } from './assert.js';

/**
 * The levels a row of tabs has: `page` for the parts of a page (Settings, Tools, Forecast), under its title; `menu`
 * for the pages of one menu item (Income and bills · Subscriptions), above the title and a step larger.
 */
export const TAB_LEVELS = Object.freeze(['page', 'menu']);

/**
 * Marks the sides of a row that have more tabs past them (data-more: left, right or both), so that side fades.
 * @param {HTMLElement} row
 * @returns {void}
 */
function markEdges(row) {
  const end = row.scrollWidth - row.clientWidth;
  const left = row.scrollLeft > 2;
  const right = end > 2 && row.scrollLeft < end - 2;
  if (left && right) {
    row.setAttribute('data-more', 'both');
  } else if (left || right) {
    row.setAttribute('data-more', left ? 'left' : 'right');
  } else {
    row.removeAttribute('data-more');
  }
}

/**
 * Brings the chosen tab into the row's view (the page itself does not move), then marks the edges.
 * @param {HTMLElement} row
 * @returns {void}
 */
function showChosen(row) {
  const chosen = row.querySelector('[aria-current="page"]');
  if (chosen && row.scrollWidth > row.clientWidth) {
    const start = chosen.getBoundingClientRect().left - row.getBoundingClientRect().left + row.scrollLeft;
    if (start < row.scrollLeft || start + chosen.offsetWidth > row.scrollLeft + row.clientWidth) {
      row.scrollLeft = Math.max(0, start - 32);
    }
  }
  markEdges(row);
}

/**
 * A row of tabs.
 * @param {{ label: string, items: Array<{ id: string, label: string }>, value: string,
 *   onChange: function(string): void, level?: 'page'|'menu' }} props `label` names the row for a screen reader
 *   ("Review"). Each tab keeps the keyboard focus when the page is drawn again (data-fk, ui/app.js).
 * @returns {HTMLElement}
 */
export function Tabs({ label, items, value, onChange, level = 'page' }) {
  assertVariant('Tabs', 'level', level, TAB_LEVELS);
  const row = (
    <nav class="rw-tabs" data-level={level === 'page' ? null : level} aria-label={label}>
      {items.map(item => (
        <button
          type="button"
          aria-current={item.id === value ? 'page' : null}
          data-fk={'tab:' + label + ':' + item.id}
          onclick={() => onChange(item.id)}
        >
          {item.label}
        </button>
      ))}
    </nav>
  );
  row.addEventListener('scroll', () => markEdges(row), { passive: true });
  if (typeof requestAnimationFrame === 'function') {
    requestAnimationFrame(() => showChosen(row));
  }
  return row;
}
