/**
 * @file The menu: its groups and pages. A menu item that holds more than one page (Income and bills with
 * Subscriptions, Review with Audit) lists the others under it as links in the menu, and shows them as a row of tabs
 * above the page (ui/app.js). Every page keeps its own address (#/subs, #/audit), so bookmarks work and the search
 * finds each by name.
 */
import { $t } from '../core/i18n.js';

/**
 * @typedef {{label: string, icon: string, views: Array<[string, string]>}} MenuItem
 *   views are [view name (ui/views/registry.js), tab text]; the first one names the item in the menu (data-view)
 */

/** @type {Array<{label: string, items: MenuItem[]}>} the groups; a group without a label has no heading */
export const MENU = [
  {
    label: '',
    items: [
      { label: $t('Overview'), icon: 'home', views: [['overview', $t('Overview')]] },
      { label: $t('Month planner'), icon: 'calendar', views: [['months', $t('Month planner')]] },
      { label: $t('My calendar'), icon: 'agenda', views: [['agenda', $t('My calendar')]] },
    ],
  },
  {
    label: $t('Money'),
    items: [
      { label: $t('Accounts'), icon: 'bank', views: [['accounts', $t('Accounts')]] },
      {
        label: $t('Income and bills'),
        icon: 'repeat',
        views: [
          ['recurring', $t('Income and bills')],
          ['subs', $t('Subscriptions')],
        ],
      },
      { label: $t('Transactions'), icon: 'tag', views: [['items', $t('Transactions')]] },
    ],
  },
  {
    label: $t('Plans and goals'),
    items: [
      { label: $t('Trips and events'), icon: 'plane', views: [['trips', $t('Trips and events')]] },
      { label: $t('Wishlist'), icon: 'star', views: [['wishes', $t('Wishlist')]] },
      { label: $t('Savings goals'), icon: 'target', views: [['goals', $t('Savings goals')]] },
      { label: $t('Loans'), icon: 'copy', views: [['loans', $t('Loans')]] },
    ],
  },
  {
    label: $t('Ahead'),
    items: [
      { label: $t('Forecast'), icon: 'table', views: [['forecast', $t('Forecast')]] },
      {
        label: $t('Review'),
        icon: 'chart',
        views: [
          ['review', $t('Review')],
          ['audit', $t('Audit')],
        ],
      },
      { label: $t('Tools'), icon: 'clock', views: [['tools', $t('Tools')]] },
    ],
  },
  { label: '', items: [{ label: $t('Settings'), icon: 'gear', views: [['settings', $t('Settings')]] }] },
];

/** Every menu item, in menu order. */
export const MENU_ITEMS = MENU.flatMap(group => group.items);

/**
 * The menu item a page belongs to (the Overview's for a page in none).
 * @param {string} view
 * @returns {MenuItem}
 */
export const itemOf = view => MENU_ITEMS.find(item => item.views.some(v => v[0] === view)) || MENU_ITEMS[0];

/**
 * The name of a page, as its tab and the top bar say it.
 * @param {string} view
 * @returns {string}
 */
export function viewName(view) {
  for (const item of MENU_ITEMS) {
    const found = item.views.find(v => v[0] === view);
    if (found) {
      return found[1];
    }
  }
  return '';
}
