/**
 * @file A row of tabs that are pages: the pages of one menu item (Income and bills · Subscriptions, Review · Audit)
 * and the parts of a page (Settings, Tools, Forecast). The row itself is the design system's Tabs (ui/ds/Tabs.jsx);
 * this keeps the shape the pages call it with.
 */
import { h } from '../dom.js';
import { Tabs } from '../ds/Tabs.jsx';

/**
 * @param {{label: string, tabs: Array<[string, string]>, current: string, go: (key: string) => void, top?: boolean}} o
 *   label names the row for a screen reader ("Review"); tabs are [key, text]; top marks the row of a menu item's
 *   pages, drawn above the page title, where a page's own row sits under it
 * @returns {HTMLElement}
 */
export function tabRow({ label, tabs, current, go, top = false }) {
  return h(Tabs, {
    label,
    items: tabs.map(([id, text]) => ({ id, label: text })),
    value: current,
    onChange: go,
    level: top ? 'menu' : 'page',
  });
}
