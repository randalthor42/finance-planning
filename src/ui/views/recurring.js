/**
 * @file Income and bills page.
 */
import { M } from '../../core/dates.js';
import { money, signed } from '../../core/format.js';
import { $t, ordinal, plural } from '../../core/i18n.js';
import { recurs } from '../../logic/projection.js';
import { CAT_NAME, EVERY } from '../../models/categories.js';
import { Actions } from '../../state/actions.js';
import { Store } from '../../state/store.js';
import { btn } from '../components/button.js';
import { info } from '../components/info.jsx';
import { listState, listToolbar } from '../components/listToolbar.js';
import { applyQuery, isFiltered } from '../../logic/listQuery.js';
import { card, chip, designPage, empty, row } from '../components/layout.js';
import { designable } from '../components/designPages.js';
import { grip, sortable } from '../components/sortable.js';
import { h } from '../dom.js';
import { find, remove } from '../helpers.js';
import { changeModal } from '../modals/change.js';
import { recModal } from '../modals/recurring.js';
import { curK } from '../state.js';
import { V } from './registry.js';

/** For something paid off in instalments (it has an end month): how many payments and how much are left. */
function leftToPay(r) {
  const t = M.parse(r.to);
  const currentMonth = curK();
  const s0 = Store.proj.summary.s0;
  if (t === null || t < currentMonth) {
    return '';
  }
  let n = 0;
  for (let x = currentMonth; x <= t; x++) {
    if (recurs(r, x, s0)) {
      n++;
    }
  }
  return n ? $t('{0} left, {1} to go', plural(n, 'payment'), money(n * r.amount)) : '';
}
export function recStatus(r, k) {
  const f = M.parse(r.from);
  const t = M.parse(r.to);
  const L = r.untilLoan && find('loans', r.untilLoan);
  const takeover = L && L.on && Store.proj.loans[L.id];
  if (t !== null && t < k) {
    return [$t('ended {0}', M.label(t)), '', true];
  }
  if (takeover && takeover.f0 <= k) {
    return [$t('paid off by “{0}”', L.name), '', true];
  }
  if (f !== null && f > k) {
    return [$t('starts {0}', M.label(f)), 'acc', false, true];
  }
  if (takeover) {
    return [$t('until “{0}” starts, {1}', L.name, M.label(takeover.f0)), 'acc', false];
  }
  if (t !== null) {
    return [$t('until {0}', M.label(t)), 'acc', false];
  }
  return null;
}
/**
 * "Copy" opens the editor on a copy instead of saving one silently: an unnoticed copy is counted twice in every month.
 * Nothing is added until the copy is saved.
 */
function copyInEditor(list, record) {
  const fields = { ...record, name: $t('{0} copy', record.name).slice(0, 80) };
  delete fields.id; // the editor gives the copy its own id
  recModal(list, null, fields);
}

/** The kind of a bill as the bill window names it. */
const billKindName = r => {
  if (r.budget) {
    return r.reserve === false ? $t('Tracked budget') : $t('Reserved budget');
  }
  return r.vary ? $t('Estimate') : $t('Fixed');
};
/** What the toolbar of an income or bill list can search, filter and sort by. */
function recurringFields(records, inc) {
  const cats = [...new Set(records.map(r => r.cat))].map(cat => [cat, CAT_NAME[cat] || $t('Other')]);
  const fields = [
    { key: 'name', label: $t('Name'), type: 'text', value: r => r.name },
    { key: 'amount', label: $t('Amount'), type: 'money', value: r => r.amount / r.every },
    { key: 'day', label: $t('Day'), type: 'number', value: r => r.day || null },
    { key: 'cat', label: $t('Category'), type: 'enum', value: r => r.cat, options: cats },
  ];
  if (!inc) {
    const kinds = ['Fixed', 'Estimate', 'Budget', 'Limit'];
    fields.push({
      key: 'kind',
      label: $t('Type'),
      type: 'enum',
      value: billKindName,
      options: kinds.map(k => [$t(k), $t(k)]),
    });
  }
  return fields;
}
/** This page offers Design mode (see components/designPages.js). */
const DESIGN = designable('recurring', $t('Income and bills'));
V.recurring = () => {
  const plan = Store.plan;
  const currentMonth = curK();
  const totals = {};
  const block = (list, title, sub, addLabel) => {
    const rows = plan[list];
    const inc = list === 'incomes';
    let total = 0;
    let tracked = 0;
    // the totals always cover the whole list; search, filters and sort only change what is shown
    for (const r of rows) {
      const st = recStatus(r, currentMonth);
      const live = !st || (!st[2] && !st[3]);
      // a tracked budget sets nothing aside, so its limit is not part of the regular bills
      const notCounted = !inc && r.budget && r.reserve === false;
      if (notCounted) {
        tracked++;
      }
      if (live && !notCounted) {
        total += r.amount / r.every;
      }
    }
    const fields = recurringFields(rows, inc);
    const query = listState('rec:' + list);
    const result = applyQuery(rows, query, fields);
    // dragging sets the custom order, so it only makes sense when the list shows that order in full
    const canDrag = !query.sort && !isFiltered(query);
    const els = result.rows.map(r => {
      const st = recStatus(r, currentMonth);
      const notCounted = !inc && r.budget && r.reserve === false;
      return row({
        left: canDrag ? grip() : null,
        title: r.name,
        cls: 'srow ' + (st && st[2] ? 'off' : ''),
        chips: [
          r.note ? info(r.note) : null,
          r.budget
            ? chip(r.reserve === false ? $t('tracked budget') : $t('reserved budget'), 'acc')
            : r.vary
              ? chip($t('estimate'))
              : null,
          st ? chip(st[0], st[1]) : null,
        ],
        desc: [
          CAT_NAME[r.cat],
          EVERY.find(e => e[0] === r.every)[1].toLowerCase(),
          r.budget
            ? r.reserve === false
              ? $t('counts only when spent')
              : $t('spent bit by bit')
            : r.day
              ? $t('on the {0}', ordinal(r.day))
              : '',
          leftToPay(r),
          (plan.accounts.find(a => a.id === r.account) || {}).name,
        ]
          .filter(Boolean)
          .join(' · '),
        right: h(
          'div',
          { class: 'rw-amount' },
          money(r.amount),
          notCounted
            ? h('div', { class: 'd', text: $t('tracked, not counted') })
            : r.every > 1
              ? h('div', { class: 'd', text: $t('≈ {0} a month', money(r.amount / r.every)) })
              : null,
        ),
        onclick: () => recModal(list, r.id),
        del: () => remove(list, r.id),
        menu: [
          [$t('Amount changes from…'), () => changeModal(list, r.id)],
          [$t('Copy'), () => copyInEditor(list, r)],
        ],
      });
    });
    totals[list] = total;
    const box = h('div', { class: 'rows' }, els);
    if (canDrag) {
      sortable(box, '.srow', (a, b) => Actions.move(list, a, b), list);
    }
    const bar =
      rows.length > 1
        ? listToolbar({
            id: 'rec:' + list,
            query,
            fields,
            result,
            rows,
            filters: inc ? ['cat'] : ['kind', 'cat'],
            sorts: ['name', 'amount', 'day', 'cat'],
            customSort: $t('Custom (drag)'),
          })
        : null;
    return card(
      title,
      sub,
      btn(addLabel, () => recModal(list), 'primary sm', 'plus'),
      rows.length
        ? [
            bar,
            box,
            h(
              'div',
              { class: 'row', style: 'font-weight:650' },
              h('span', { class: 'grow', text: inc ? $t('Total income per month') : $t('Total bills per month') }),
              tracked ? h('span', { class: 'muted', text: $t('without tracked budgets') }) : null,
              h('span', { class: 'rw-amount', text: money(total) }),
            ),
          ]
        : empty(
            inc ? $t('No income yet') : $t('No bills yet'),
            inc
              ? $t('Add your salary and anything else that comes in regularly.')
              : $t('Add rent, groceries, phone, subscriptions and other regular costs.'),
            addLabel,
            () => recModal(list),
          ),
    );
  };
  const a = block('incomes', $t('Income'), $t('Money you receive regularly.'), $t('Add income'));
  const b = block(
    'bills',
    $t('Bills and living costs'),
    $t('Money that goes out regularly. In Custom order, drag the dots to reorder.'),
    $t('Add a bill'),
  );
  const left = totals.incomes - totals.bills;
  /** One summary figure as its own small card, so Design mode can place it anywhere. */
  const kpi = (id, label, value, valueClass, sub) => ({
    id,
    title: label,
    w: 4,
    minW: 2,
    el: h(
      'div',
      { class: 'kpi' },
      h('div', { class: 'l', text: label }),
      h('div', { class: 'v ' + valueClass, text: value }),
      h('div', { class: 's', text: sub }),
    ),
  });
  // The cards of the page, in their usual order: the three totals, then income above bills, each across the page
  // (income is short and bills are long, so side by side they never lined up). Design mode can move and resize them.
  return designPage(DESIGN, $t('Income and bills'), $t('Regular money in and out.'), null, [
    kpi(
      'kpi-income',
      $t('Regular income per month'),
      money(totals.incomes),
      '',
      $t('as of {0}', M.label(currentMonth)),
    ),
    kpi(
      'kpi-bills',
      $t('Regular bills per month'),
      money(totals.bills),
      '',
      $t('yearly bills are spread over 12 months'),
    ),
    kpi(
      'kpi-left',
      $t('Left after regular bills'),
      signed(left),
      left < 0 ? 'bad' : 'good',
      $t('before one-offs, trips, loans and savings'),
    ),
    { id: 'incomes', title: $t('Income'), el: a, w: 12, minW: 4 },
    { id: 'bills', title: $t('Bills and living costs'), el: b, w: 12, minW: 4 },
  ]);
};
