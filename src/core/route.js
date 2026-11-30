/**
 * @file The address of a page: which page, month, menu tab and planner layout, written as a hash ("#/months/2026-12/days")
 * and read back. Pure. A hash works from a file on disk too, so the browser's Back and Forward (and Android's back
 * button) move between pages without a server (ui/router.js keeps the address in step with the page).
 */
import { M } from './dates.js';

/** Pages with a sub-menu of tabs, and the view-state key that holds the tab (ui/app.js SUBS). */
const TAB_KEY = { settings: 'stab', tools: 'ttab', forecast: 'ftab' };
/** Pages that show one chosen month (ui/state.js selK); without a month in the address they show the current one. */
const MONTH_PAGES = new Set(['months', 'review']);
/** The Month planner's layouts; 'list' (by type) is the default and is left out of the address. */
const PLANNER_VIEWS = new Set(['list', 'days', 'calendar']);
const MONTH_KEY = /^\d{4}-(0[1-9]|1[0-2])$/;
const NAME = /^[a-z][a-z0-9-]*$/i;

/**
 * The address of the page the view state describes.
 * @param {{view: string, month: ?number, mview?: string, stab?: string, ttab?: string, ftab?: string}} ui
 * @returns {string} a hash, such as "#/overview", "#/months/2026-12/days" or "#/settings/storage"
 */
export function routeOf(ui) {
  const parts = [ui.view];
  if (MONTH_PAGES.has(ui.view) && ui.month !== null && ui.month !== undefined) {
    parts.push(M.key(ui.month));
  }
  if (ui.view === 'months' && ui.mview && ui.mview !== 'list') {
    parts.push(ui.mview);
  }
  const tabKey = TAB_KEY[ui.view];
  if (tabKey && ui[tabKey]) {
    parts.push(ui[tabKey]);
  }
  return '#/' + parts.join('/');
}

/**
 * Reads an address back into view state. Anything it does not recognise is left out, so a mistyped address opens
 * the nearest page that makes sense, or nothing at all (null) when the page itself is unknown.
 * @param {string} hash location.hash, with or without the "#"
 * @param {(view: string) => boolean} isView whether a page of that name exists
 * @returns {?{view: string, month?: ?number, mview?: string, stab?: string, ttab?: string, ftab?: string}}
 *   for a month page, month is null (the current month) when the address has none, and the planner's layout
 *   is 'list' when it has none, so going back to "#/months" really shows the current month by type
 */
export function readRoute(hash, isView) {
  const parts = String(hash || '')
    .replace(/^#?\/?/, '')
    .split('/')
    .filter(Boolean)
    .map(part => decodeURIComponent(part));
  const view = parts.shift();
  if (!view || !NAME.test(view) || !isView(view)) {
    return null;
  }
  const route = { view };
  if (MONTH_PAGES.has(view)) {
    route.month = parts.length && MONTH_KEY.test(parts[0]) ? M.parse(parts.shift()) : null;
  }
  if (view === 'months') {
    route.mview = parts.length && PLANNER_VIEWS.has(parts[0]) ? parts.shift() : 'list';
  }
  const tabKey = TAB_KEY[view];
  if (tabKey && parts.length && NAME.test(parts[0])) {
    route[tabKey] = parts.shift();
  }
  return route;
}

/**
 * Whether two view states are on the same page (same address).
 * @returns {boolean}
 */
export const sameRoute = (a, b) => routeOf(a) === routeOf(b);
