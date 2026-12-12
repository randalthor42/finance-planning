/**
 * @file Global search window: type a few letters, pick a result, and its editing window opens.
 */
import { money } from '../../core/format.js';
import { $t } from '../../core/i18n.js';
import { D, M } from '../../core/dates.js';
import { normaliseText, searchPlan } from '../../logic/search.js';
import { Store } from '../../state/store.js';
import { chip } from '../components/layout.js';
import { modal } from '../components/modal.js';
import { h } from '../dom.js';
import { inDrafts } from '../helpers.js';
import { accountModal } from './account.js';
import { appointmentModal } from './appointment.js';
import { goalModal } from './goal.js';
import { itemModal } from './item.js';
import { loanModal } from './loan.js';
import { recModal } from './recurring.js';
import { tripModal } from './trip.js';
import { wishModal } from './wish.js';
import { App } from '../app.js';
import { MENU } from '../menu.js';
import { STABS } from '../views/settings.js';
import { TOOLS } from '../views/tools.js';
import { FTABS } from '../views/forecast.js';

/**
 * Every page and part of a page, to be found by name: "loans", "language", "backup". Built when searched (the lists
 * come from other UI modules, which must not be used while this one loads).
 * @returns {Array<{name: string, where: string, go: () => void}>}
 */
function pages() {
  const found = [];
  for (const group of MENU) {
    for (const entry of group.items) {
      for (const [view, name] of entry.views) {
        // where it is: its menu group, or the item it is a tab of (Audit: Review)
        const where = entry.views.length > 1 && view !== entry.views[0][0] ? entry.label : group.label || $t('Menu');
        found.push({ name, where, go: () => App.go(view) });
      }
    }
  }
  const parts = [
    [STABS, $t('Settings'), 'settings', 'stab'],
    [TOOLS, $t('Tools'), 'tools', 'ttab'],
    [FTABS, $t('Forecast'), 'forecast', 'ftab'],
  ];
  for (const [tabs, where, view, key] of parts) {
    for (const [tab, name] of tabs) {
      found.push({ name, where, go: () => App.go(view, { [key]: tab }) });
    }
  }
  return found;
}

/** The pages whose name (or section) contains the search, the page names first. */
function findPages(query) {
  const wanted = normaliseText(query);
  if (!wanted) {
    return [];
  }
  const all = pages();
  const byName = all.filter(page => normaliseText(page.name).includes(wanted));
  const bySection = all.filter(page => !byName.includes(page) && normaliseText(page.where).includes(wanted));
  return [...byName, ...bySection];
}

/** The label shown on a result, by type. */
const typeLabel = type =>
  ({
    income: $t('Income'),
    bill: $t('Bill'),
    budget: $t('Budget'),
    subscription: $t('Subscription'),
    purchase: $t('Purchase'),
    trip: $t('Trip'),
    wish: $t('Wishlist'),
    goal: $t('Savings goal'),
    loan: $t('Loan'),
    account: $t('Account'),
    appointment: $t('Appointment'),
    draft: $t('Draft'),
  })[type] || type;

/** Opens the editing window that belongs to a result. */
function openResult(result) {
  const openers = {
    incomes: () => recModal('incomes', result.id),
    bills: () => recModal('bills', result.id),
    items: () => itemModal(result.id),
    trips: () => tripModal(result.id),
    wishes: () => wishModal(result.id),
    goals: () => goalModal(result.id),
    loans: () => loanModal(result.id),
    accounts: () => accountModal(result.id),
    agenda: () => appointmentModal(result.id),
    'drafts:items': () => itemModal(result.id, null, null, inDrafts),
    'drafts:trips': () => tripModal(result.id, null, inDrafts),
  };
  openers[result.list]();
}

/** When a result happens: its day (an appointment, a draft), else its month. */
const whenOf = result => {
  const day = D.parse(result.date);
  if (day !== null) {
    return D.label(day, { weekday: 'short', year: 'numeric' });
  }
  return result.month ? M.label(M.parse(result.month), true) : '';
};

export function searchModal() {
  if (!Store.plan) {
    return;
  }
  const list = h('div', { class: 'rw-list searchres' });
  const input = h('input', {
    class: 'rw-input',
    type: 'search',
    placeholder: $t('Rent, Lisbon, Loans, Backup…'),
    'aria-label': $t('Search your plan'),
    autocomplete: 'off',
  });
  let dialog = null;

  const choose = result => {
    dialog.close();
    openResult(result);
  };
  const resultRow = result =>
    h(
      'button',
      { type: 'button', class: 'rw-row click searchrow', onclick: () => choose(result) },
      h(
        'span',
        { class: 'grow' },
        h('span', { class: 'rw-row__title', text: result.name }),
        whenOf(result) ? h('span', { class: 'rw-row__detail', text: whenOf(result) }) : null,
      ),
      chip(typeLabel(result.type)),
      result.amount !== null ? h('span', { class: 'rw-amount', text: money(result.amount) }) : null,
    );
  const pageRow = page =>
    h(
      'button',
      {
        type: 'button',
        class: 'rw-row click searchrow',
        onclick: () => {
          dialog.close();
          page.go();
        },
      },
      h('span', { class: 'grow' }, h('span', { class: 'rw-row__title', text: page.name })),
      chip(page.where),
    );
  /** Pages first (there are few), then what is in the plan. */
  const resultsFor = query => [
    ...findPages(query).map(page => ({ page })),
    ...searchPlan(Store.plan, query).map(record => ({ record })),
  ];
  const draw = () => {
    const query = input.value.trim();
    if (!query) {
      list.replaceChildren(
        h('p', {
          class: 'muted small',
          text: $t('Searches the pages and settings, and the names, notes and trip costs in this plan.'),
        }),
      );
      return;
    }
    const results = resultsFor(query);
    list.replaceChildren(
      ...(results.length
        ? results.map(result => (result.page ? pageRow(result.page) : resultRow(result.record)))
        : [h('p', { class: 'muted', text: $t('Nothing found for “{0}”.', query) })]),
    );
  };
  input.addEventListener('input', draw);
  // Enter opens the first result, so search-and-open works without the mouse
  input.addEventListener('keydown', event => {
    if (event.key === 'Enter') {
      const first = resultsFor(input.value.trim())[0];
      if (first) {
        event.preventDefault();
        if (first.page) {
          dialog.close();
          first.page.go();
        } else {
          choose(first.record);
        }
      }
    }
  });
  draw();
  dialog = modal({ title: $t('Search'), place: 'top', body: h('div', { class: 'searchbox' }, input, list) });
  input.focus();
}
