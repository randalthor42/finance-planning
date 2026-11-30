/**
 * @file A row of tabs that are pages: the pages of one menu item (Income and bills · Subscriptions, Review · Audit)
 * and the parts of a page (Settings, Tools, Forecast). Each tab has its own address (core/route.js), so it is a link in a navigation, not
 * a tab panel: the chosen one is aria-current="page", Back returns to the one before, and the keyboard focus stays on
 * the tab that was chosen when the page is drawn again (data-fk, ui/app.js).
 */
import { h } from '../dom.js';

/**
 * @param {{label: string, tabs: Array<[string, string]>, current: string, go: (key: string) => void, top?: boolean}} o
 *   label names the row for a screen reader ("Review"); tabs are [key, text]; top marks the row of a menu item's
 *   pages, drawn above the page title, where a page's own row sits under it
 * @returns {HTMLElement}
 */
export function tabRow({ label, tabs, current, go, top = false }) {
  const row = h(
    'nav',
    { class: 'subnav' + (top ? ' sectabs' : ''), 'aria-label': label },
    tabs.map(([key, text]) =>
      h('button', {
        type: 'button',
        'aria-current': key === current ? 'page' : null,
        'data-fk': 'tab:' + label + ':' + key,
        text,
        onclick: () => go(key),
      }),
    ),
  );
  // a row wider than the screen scrolls sideways; a fade on a side says there are more tabs that way (styles: .more-*)
  const edges = () => {
    const end = row.scrollWidth - row.clientWidth;
    row.classList.toggle('more-left', row.scrollLeft > 2);
    row.classList.toggle('more-right', end > 2 && row.scrollLeft < end - 2);
  };
  row.addEventListener('scroll', edges, { passive: true });
  // the chosen tab is brought into the row's view (the page itself does not move)
  requestAnimationFrame(() => {
    const chosen = row.querySelector('[aria-current="page"]');
    if (chosen && row.scrollWidth > row.clientWidth) {
      const start = chosen.getBoundingClientRect().left - row.getBoundingClientRect().left + row.scrollLeft;
      if (start < row.scrollLeft || start + chosen.offsetWidth > row.scrollLeft + row.clientWidth) {
        row.scrollLeft = Math.max(0, start - 32);
      }
    }
    edges();
  });
  return row;
}
