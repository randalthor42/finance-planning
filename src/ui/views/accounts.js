/**
 * @file Accounts page: balances, credit cards, and the check against real money.
 */
import { D, M } from '../../core/dates.js';
import { fmtNum, money, signed } from '../../core/format.js';
import { $t, plural } from '../../core/i18n.js';
import { Actions } from '../../state/actions.js';
import { Store } from '../../state/store.js';
import { App } from '../app.js';
import { btn, ibtn } from '../components/button.js';
import { info } from '../components/info.jsx';
import { dataTable } from '../components/dataTable.js';
import { bar, card, cardDel, chip, designPage, empty, segc } from '../components/layout.js';
import { fixNote } from '../components/monthNotes.js';
import { monthEquation } from '../components/monthEquation.js';
import { monthPosition as positionOf } from '../../logic/position.js';
import { h } from '../dom.js';
import { ACC_TYPES, accountModal, spendable } from '../modals/account.js';
import { balanceChip, balancesModal } from '../modals/balances.js';
import { recModal } from '../modals/recurring.js';
import { UI, curK, monthAt } from '../state.js';
import { designable } from '../components/designPages.js';
import { V } from './registry.js';

/** What uses an account, as counts ("1 income · 12 bills"); the names are behind the "i". */
function usedChips(account, plan) {
  const incomes = plan.incomes.filter(income => income.account === account.id);
  const bills = plan.bills.filter(bill => bill.account === account.id);
  const payments = plan.bills.filter(bill => bill.payTo === account.id);
  if (!incomes.length && !bills.length && !payments.length) {
    return null;
  }
  const names = [
    ...incomes.map(income => $t('{0} comes in', income.name)),
    ...bills.map(bill => bill.name),
    ...payments.map(bill => $t('paid off by “{0}”, {1} a month', bill.name, money(bill.amount))),
  ].join(', ');
  return h(
    'div',
    { class: 'achips' },
    incomes.length ? chip(plural(incomes.length, 'income')) : null,
    bills.length ? chip(plural(bills.length, 'bill')) : null,
    payments.length ? chip(plural(payments.length, 'card payment'), 'acc') : null,
    info(names),
  );
}
/**
 * One account as a card. A credit card shows the three numbers that used to disagree between pages, side by side:
 * what you owe today (the account), what this month's plan still adds and pays off, and where that leaves the card.
 */
function accountCard(account, plan, projection, monthPosition, allAccounts) {
  const typeName = ACC_TYPES.find(type => type[0] === account.type)[1];
  const isCredit = account.type === 'credit';
  const canBeMain = account.type === 'debit' || account.type === 'cash';
  const used = usedChips(account, plan);

  const actions = h(
    'div',
    { class: 'acts' },
    canBeMain
      ? ibtn(
          account.main ? $t('Main account') : $t('Make it the main account'),
          () => (account.main ? null : Actions.setMain(account.id)),
          'sm ghost' + (account.main ? ' acct-main' : ''),
          'star',
        )
      : null,
    ibtn($t('Edit'), () => accountModal(account.id), 'sm ghost', 'edit'),
    cardDel('accounts', account.id),
  );
  const header = h(
    'div',
    { class: 'card-h' },
    h('div', { class: 'grow', style: 'min-width:0' }, h('h2', { text: account.name }), h('p', { text: typeName })),
    actions,
  );

  if (!isCredit) {
    // the balance, and what uses the account: no share-of-money bar (it read as a warning)
    return h(
      'section',
      { class: 'card acard' },
      header,
      h('div', { class: 'abig ' + (account.balance < 0 ? 'bad' : ''), text: money(account.balance) }),
      used,
      account.note ? h('p', { class: 'small muted', text: account.note }) : null,
    );
  }

  const cardPlan = projection.cards[account.id];
  const owedNow = account.owed;
  const addedThisMonth = cardPlan ? cardPlan.added[monthPosition] : 0;
  const paidThisMonth = cardPlan ? cardPlan.paidOff[monthPosition] : 0;
  const owedAtEnd = cardPlan ? cardPlan.series[monthPosition] : owedNow;
  const line = (label, value) =>
    h('div', { class: 'aline' }, h('span', { class: 'muted', text: label }), h('span', { class: 'num', text: value }));
  return h(
    'section',
    { class: 'card acard' },
    header,
    // a card is a debt: its big number is what is owed today, with how much of the limit is used under it
    h('div', { class: 'abig' }, money(owedNow), h('span', { class: 'abig-l', text: $t('owed') })),
    bar(account.limit ? (owedNow / account.limit) * 100 : 0, owedNow > account.limit * 0.9 ? 'over' : 'warn'),
    h('p', {
      class: 'small muted',
      text: $t('{0} available of {1}', money(Math.max(0, account.limit - owedNow)), money(account.limit)),
    }),
    h(
      'div',
      { class: 'alines' },
      addedThisMonth ? line($t('Still planned on it this month'), signed(addedThisMonth)) : null,
      paidThisMonth ? line($t('Still to pay off this month'), signed(-paidThisMonth)) : null,
      line($t('Owed at the end of the month'), money(owedAtEnd)),
      line($t('Available then'), money(Math.max(0, account.limit - owedAtEnd))),
      account.apr ? line($t('Interest a year'), fmtNum(account.apr) + '%') : null,
    ),
    used,
    account.note ? h('p', { class: 'small muted', text: account.note }) : null,
  );
}

/** The same accounts as a table that sorts by any column. */
function accountTable(accounts, projection, monthPosition) {
  const typeName = account => ACC_TYPES.find(type => type[0] === account.type)[1];
  const isCredit = account => account.type === 'credit';
  const owedAtEnd = account =>
    projection.cards[account.id] ? projection.cards[account.id].series[monthPosition] : account.owed;
  return dataTable({
    id: 'accounts',
    rows: accounts,
    columns: [
      {
        label: $t('Name'),
        value: account => account.name,
        cell: account => h('b', { text: account.name + (account.main ? ' ★' : '') }),
      },
      { label: $t('Type'), value: typeName, cell: typeName },
      {
        label: $t('You have'),
        value: account => (isCredit(account) ? null : account.balance),
        cell: account => (isCredit(account) ? '–' : money(account.balance)),
      },
      {
        label: $t('Owed today'),
        value: account => (isCredit(account) ? account.owed : null),
        cell: account => (isCredit(account) ? money(account.owed) : '–'),
      },
      {
        label: $t('Available today'),
        value: account => (isCredit(account) ? Math.max(0, account.limit - account.owed) : null),
        cell: account => (isCredit(account) ? money(Math.max(0, account.limit - account.owed)) : '–'),
      },
      {
        label: $t('Owed at the end of the month'),
        value: account => (isCredit(account) ? owedAtEnd(account) : null),
        cell: account => (isCredit(account) ? money(owedAtEnd(account)) : '–'),
      },
      {
        label: '',
        cell: account =>
          h(
            'div',
            { class: 'acts', style: 'justify-content:flex-end' },
            account.type === 'debit' || account.type === 'cash'
              ? ibtn(
                  account.main ? $t('Main account') : $t('Make it the main account'),
                  () => (account.main ? null : Actions.setMain(account.id)),
                  'sm ghost' + (account.main ? ' acct-main' : ''),
                  'star',
                )
              : null,
            ibtn($t('Edit'), () => accountModal(account.id), 'sm ghost', 'edit'),
            cardDel('accounts', account.id),
          ),
      },
    ],
  });
}

/**
 * Under "In your accounts": when it differs from "You have now" in the month's sum, by how much, so two figures for
 * "my money" never sit side by side unexplained; when they agree, when the balances were last checked.
 */
function accountsNote(month, inAccounts) {
  const difference = inAccounts - positionOf(month, Store.day).now;
  if (Math.abs(difference) >= 0.5) {
    if (difference > 0) {
      return $t('{0} more than “You have now”: update your balances to match', money(difference));
    }
    return $t('{0} less than “You have now”: update your balances to match', money(-difference));
  }
  if (month.fix && month.fix.d !== null) {
    return $t('checked on {0}', D.label(month.fix.d));
  }
  return $t('not checked this month yet');
}
/** This page offers Design mode (see components/designPages.js). */
const DESIGN = designable('accounts', $t('Accounts'));
V.accounts = () => {
  const plan = Store.plan;
  const projection = Store.proj;
  const a = plan.accounts;
  const m = monthAt(curK());
  const monthPosition = m.k - projection.summary.s0;
  const spend = spendable(a);
  // credit that is really free: what the card allows, minus what is owed and what this month's plan still puts on it
  const freeCredit = x => {
    const cardPlan = projection.cards[x.id];
    return Math.max(0, x.limit - x.owed - (cardPlan ? cardPlan.added[monthPosition] : 0));
  };
  const emergency = a.reduce(
    (s, x) => s + (x.type === 'credit' ? freeCredit(x) : x.type === 'savings' ? x.balance : 0),
    0,
  );
  const owed = a.reduce((s, x) => s + x.owed, 0);
  // the same sum as the Overview and the month planner, with the balance check status under "You have now"
  const checkCard = card(
    $t('Balance check'),
    null,
    btn($t('Open the month'), () => App.go('months', { month: m.k }), 'sm'),
    monthEquation(positionOf(m, Store.day), {
      endLabel: plan.settings.payDay ? $t('Left by payday') : $t('Month-end balance'),
      endClass: m.close < 0 ? 'bad' : '',
      status: balanceChip(m),
    }),
    fixNote(m),
    m.fix
      ? h(
          'div',
          { class: 'acts', style: 'margin-top:10px' },
          btn($t('Remove the correction'), () => Actions.clearFix(m.key), 'sm danger ghost'),
        )
      : null,
  );
  const cards = a.filter(x => x.type === 'credit');
  const noPay = cards.filter(c => c.owed > 0 && !plan.bills.some(b => b.payTo === c.id));
  const payCard = noPay.length
    ? card(
        $t('Paying off {0}', noPay[0].name),
        null,
        null,
        h('p', {
          class: 'muted',
          text: $t('Nothing pays this card down yet.'),
        }),
        h(
          'div',
          { class: 'acts', style: 'margin-top:10px' },
          btn(
            $t('Add card payment'),
            () => recModal('bills', null, { name: $t('{0} payment', noPay[0].name), cat: 'debt', payTo: noPay[0].id }),
            'sm',
            'plus',
          ),
        ),
      )
    : null;
  const kpi = (label, value, sub) => h('div', { class: 'kpi' }, label, value, sub);
  const listView = UI.accountView === 'list';
  /** The grid cards for the accounts: the table, one card per account, or the empty state. */
  const accountItems = () => {
    if (a.length && listView) {
      return [
        {
          id: 'table',
          title: $t('Your accounts'),
          el: card(null, null, null, accountTable(a, projection, monthPosition)),
          w: 12,
          minW: 6,
        },
      ];
    }
    if (a.length) {
      return a.map(x => ({
        id: 'acc-' + x.id,
        title: x.name,
        el: accountCard(x, plan, projection, monthPosition, a),
        w: 4,
        minW: 3,
        item: true,
      }));
    }
    return emptyAccounts;
  };
  const emptyAccounts = [
    {
      id: 'empty',
      title: $t('Your accounts'),
      el: card(
        $t('Your accounts'),
        null,
        null,
        empty(
          $t('No accounts yet'),
          $t(
            'Add your bank account, your cash and your credit card. You can also skip this and enter one total with “Update balances”.',
          ),
          $t('Add an account'),
          () => accountModal(),
        ),
      ),
      w: 12,
    },
  ];
  const accountCards = accountItems();
  // The cards of the page, in their usual order. Design mode lets the person move them and change their size;
  // the Cards and List views each keep their own layout.
  return designPage(
    DESIGN,
    $t('Accounts'),
    $t('Your balances. Update them and the month recalculates.'),
    [
      segc(
        [
          ['cards', $t('Cards')],
          ['list', $t('List')],
        ],
        UI.accountView,
        view => {
          UI.accountView = view;
          App.render();
        },
      ),
      btn($t('Add an account'), () => accountModal(), '', 'plus'),
      btn($t('Update balances'), balancesModal, 'primary', 'edit'),
    ],
    [
      {
        id: 'kpi-spend',
        title: $t('In your accounts'),
        w: 4,
        minW: 2,
        el: kpi(
          h(
            'div',
            { class: 'l' },
            $t('In your accounts'),
            info(
              $t(
                'Bank accounts plus cash, as you last entered them. Ticking something as paid takes it out of the account it was paid from. “You have now” in the sum below is what the plan works out from this month’s paid lines; updating your balances makes the two the same.',
              ),
            ),
          ),
          h('div', { class: 'v ' + (spend < 0 ? 'bad' : ''), text: money(spend) }),
          h('div', { class: 's', text: accountsNote(m, spend) }),
        ),
      },
      {
        id: 'kpi-available',
        title: $t('Available if needed'),
        w: 4,
        minW: 2,
        el: kpi(
          h('div', { class: 'l' }, $t('Available if needed'), info($t('Savings + unused credit after this month.'))),
          h('div', { class: 'v', text: money(emergency) }),
          h('div', {
            class: 's',
            text: owed ? $t('{0} owed on cards', money(owed)) : $t('savings and available credit'),
          }),
        ),
      },
      {
        id: 'kpi-end',
        title: $t('{0} ends at', M.label(m.k)),
        w: 4,
        minW: 2,
        el: kpi(
          h('div', { class: 'l', text: $t('{0} ends at', M.label(m.k)) }),
          h('div', { class: 'v ' + (m.close < 0 ? 'bad' : ''), text: money(m.close) }),
          h('div', { class: 's', text: m.fix ? $t('after your balance check') : $t('from the plan only') }),
        ),
      },
      ...accountCards,
      // side by side with the card-payment note; on its own, across the page
      { id: 'check', title: $t('Balance check'), el: checkCard, w: payCard ? 6 : 12, minW: 4 },
      { id: 'payoff', title: $t('Paying off a credit card'), el: payCard, w: 6, minW: 3 },
    ],
    { layoutKey: listView ? 'accounts-list' : 'accounts' },
  );
};
