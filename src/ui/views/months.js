/**
 * @file Month planner: every line of one month, grouped by type or day by day, with ticks and budgets.
 */
import { D, M } from '../../core/dates.js';
import { compact, fmtNum, money, signed } from '../../core/format.js';
import { $t, plural } from '../../core/i18n.js';
import { r2 } from '../../core/util.js';
import { CAT_NAME } from '../../models/categories.js';
import { Actions } from '../../state/actions.js';
import { Store } from '../../state/store.js';
import { App } from '../app.js';
import { btn, btnClass, ibtn } from '../components/button.js';
import { calendar } from '../components/calendar.js';
import { dayBalances, quiet } from '../../logic/calendar.js';
import { planCalendar } from '../components/calendarData.js';
import { info } from '../components/info.jsx';
import { amt, bar, budgetText, card, chip, empty, page, row, segc } from '../components/layout.js';
import { moneyInp } from '../components/moneyInput.js';
import { coverNote, fixNote } from '../components/monthNotes.js';
import { ctxMenu } from '../components/popover.js';
import { toast } from '../components/toast.js';
import { h } from '../dom.js';
import { accName, remove, tickOf, tickOverdue } from '../helpers.js';
import { icon } from '../icons.js';
import { balanceChip, balancesModal } from '../modals/balances.js';
import { monthEquation } from '../components/monthEquation.js';
import { isTickable, monthPosition, overdueLines } from '../../logic/position.js';
import { entryModal } from '../modals/entry.js';
import { itemModal, logPurchase, logSpend } from '../modals/item.js';
import { loanModal } from '../modals/loan.js';
import { recModal } from '../modals/recurring.js';
import { tripModal } from '../modals/trip.js';
import { UI, monthAt, nowK, rangeLabel, selK } from '../state.js';
import { FTABS, forecastCloses, forecastInputs } from './forecast.js';
import { V } from './registry.js';

/** ‹ This month › as one control. At the first or last month the arrow is disabled, not hidden, so nothing shifts. */
function monthNav(k, summary) {
  const previous = ibtn($t('Previous month'), () => App.go('months', { month: k - 1 }), '', 'left');
  const next = ibtn($t('Next month'), () => App.go('months', { month: k + 1 }), '', 'right');
  previous.disabled = k <= summary.s0;
  next.disabled = k >= summary.s0 + summary.n - 1;
  return h(
    'div',
    { class: 'monthnav', role: 'group', 'aria-label': $t('Month') },
    previous,
    btn($t('This month'), () => App.go('months', { month: null }), ''),
    next,
  );
}
/** Watches the sum of the last drawn month planner (one at a time: a new drawing lets go of the old one). */
let sumWatcher = null;
/**
 * On a phone the sum scrolls away long before the lines you tick. This small bar under the top bar keeps its answer
 * ("Left by payday €1,775") in sight once the sum is above the screen. It repeats what the sum says, so it is hidden
 * from screen readers. Wider screens never show it (months.css).
 */
function followSum(equation, label, value, className) {
  const bar = h(
    'div',
    { class: 'mp-mini', 'aria-hidden': 'true' },
    h('span', { text: label }),
    h('b', { class: 'num ' + className, text: value }),
  );
  if (sumWatcher) {
    sumWatcher.disconnect();
    sumWatcher = null;
  }
  if (typeof IntersectionObserver === 'function') {
    const watcher = new IntersectionObserver(([entry]) => {
      if (!equation.isConnected) {
        watcher.disconnect();
        return;
      }
      bar.classList.toggle('on', !entry.isIntersecting && entry.boundingClientRect.bottom < 0);
    });
    sumWatcher = watcher;
    requestAnimationFrame(() => {
      if (sumWatcher === watcher && equation.isConnected) {
        watcher.observe(equation);
      }
    });
  }
  return bar;
}
/**
 * The name of the sum's first term. In the month you are living in it is what you have now; a month that has not
 * started and has nothing ticked starts with the end of the month before; otherwise it is what the ticked lines put
 * in your balance.
 */
function startLabel(month, inMonth) {
  if (inMonth) {
    return $t('You have now');
  }
  const anyPaid = month.entries.some(e => e.paid && !e.fix);
  return Store.day < month.start && !anyPaid ? $t('Starts with') : $t('In your balance');
}
/** Under "Budgets left": what that is a day for the days left, or that today is the last of them. */
function perDayText(position) {
  if (!(position.budgetsLeft > 0) || !position.daysLeft) {
    return null;
  }
  if (position.daysLeft === 1) {
    return $t('last day of the month');
  }
  return $t('{0}/day for {1}', money(position.perDay), plural(position.daysLeft, 'day'));
}
/** "3/8 paid" next to a group title; once every line is ticked, a short "all paid" (or "all received" for income). */
function tickCountText(group, paidCount, total) {
  if (paidCount < total) {
    return $t('{0}/{1} paid', paidCount, total);
  }
  return group === 'inc' ? $t('all received') : $t('all paid');
}
/**
 * Day by day: the quiet line that stands for a run of empty days, from `firstDay` to `lastDay`. It opens and folds
 * them again; its `data-fk` names it across the redraw, so the keyboard focus stays on it either way.
 */
function dayRunToggle(runKey, isOpen, firstDay, lastDay) {
  return h(
    'button',
    {
      type: 'button',
      class: 'day-run',
      'data-fk': 'run:' + runKey,
      'aria-expanded': String(isOpen),
      onclick: () => {
        if (isOpen) {
          UI.openDayRuns.delete(runKey);
        } else {
          UI.openDayRuns.add(runKey);
        }
        App.render();
      },
    },
    icon('right'),
    h('span', {
      text: $t(
        '{0} to {1}: nothing planned',
        D.label(firstDay, { weekday: 'short' }),
        D.label(lastDay, { weekday: 'short' }),
      ),
    }),
  );
}
/** The figures to flash once after a tick in month `monthKey` (then forgotten, so a later redraw does not flash again). */
function takePulse(monthKey) {
  const pulse = UI.pulse;
  UI.pulse = null;
  return pulse && pulse.month === monthKey ? pulse.terms : [];
}
V.months = () => {
  const plan = Store.plan;
  const settings = plan.settings;
  const projection = Store.proj;
  const summary = projection.summary;
  const k = selK();
  const m = monthAt(k);
  const now = nowK();
  const monthKey = M.key(k);
  const days = UI.mview === 'days';
  const calView = UI.mview === 'calendar';
  // a forecast chosen on the Forecast page can be shown here; it changes what is displayed, never the plan
  const overlay = forecastCloses(UI.overlay);
  const shownClose = month => (overlay && overlay.closes.has(month.k) ? overlay.closes.get(month.k) : month.close);
  const overlayBanner = overlay
    ? h(
        'div',
        { class: 'note info mp-note' },
        icon('info'),
        h(
          'div',
          { class: 'grow' },
          h('div', {
            text: $t(
              'Forecast view: “{0}”. {1} ends at {2} (plan: {3}). Your plan is unchanged.',
              overlay.name,
              M.label(k),
              money(shownClose(m)),
              money(m.close),
            ),
          }),
          h(
            'div',
            { class: 'acts mp-acts' },
            h(
              'select',
              {
                class: 'rw-input mp-auto',
                'aria-label': $t('Forecast to show'),
                onchange: event => {
                  UI.overlay = event.target.value;
                  App.render();
                },
              },
              FTABS.filter(tab => tab[0] !== 'plan').map(tab =>
                h('option', { value: tab[0], text: tab[1], selected: tab[0] === UI.overlay }),
              ),
            ),
            // the same inputs as on the Forecast page: change a value and the numbers below update at once
            forecastInputs(UI.overlay, change => {
              Object.assign(UI.forecast, change);
              App.render();
            }),
            btn(
              $t('Back to the plan'),
              () => {
                UI.overlay = null;
                App.render();
              },
              'sm primary',
            ),
          ),
        ),
      )
    : null;
  // the months are tabs: one Tab stop (the chosen month), arrow keys, Home and End move between them; "+ Month" is an
  // action, so it sits next to the tab list, not in it
  const stripKeys = event => {
    const to = { ArrowLeft: k - 1, ArrowRight: k + 1, Home: summary.s0, End: summary.s0 + summary.n - 1 }[event.key];
    if (to === undefined) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    if (to >= summary.s0 && to < summary.s0 + summary.n) {
      App.go('months', { month: to });
      const tab = document.querySelector('.strip [role="tab"][aria-selected="true"]');
      if (tab) {
        tab.focus();
      }
    }
  };
  const strip = h(
    'div',
    { class: 'strip' },
    h(
      'div',
      { class: 'strip-tabs', role: 'tablist', 'aria-label': $t('Months'), onkeydown: stripKeys },
      projection.months.map(x =>
        h(
          'button',
          {
            type: 'button',
            role: 'tab',
            tabindex: x.k === k ? 0 : -1,
            'aria-selected': String(x.k === k),
            'aria-current': x.k === now ? 'date' : null,
            class: [
              overlay ? (shownClose(x) < 0 ? 'neg' : '') : x.status,
              x.k === k ? 'sel' : '',
              x.k === now ? 'cur' : '',
            ].join(' '),
            onclick: () => App.go('months', { month: x.k }),
          },
          h(
            'b',
            { text: M.label(x.k) },
            x.k === now ? h('span', { class: 'rw-visually-hidden', text: $t('this month') }) : null,
          ),
          h('span', { text: compact(shownClose(x)) }),
        ),
      ),
    ),
    summary.n < 120
      ? h(
          'button',
          {
            type: 'button',
            title: $t('Extends the plan by one month.'),
            onclick: () => {
              Actions.addMonth();
              App.go('months', { month: summary.s0 + summary.n });
            },
          },
          h('b', { text: $t('+ Month') }),
          h('span', { text: M.label(summary.s0 + summary.n) }),
        )
      : null,
  );
  requestAnimationFrame(() => {
    const element = strip.querySelector('.sel');
    if (element) {
      strip.scrollLeft = element.offsetLeft - strip.offsetLeft - strip.clientWidth / 2 + element.offsetWidth / 2;
    }
  });
  // a tick moves money between "You have now" and "Still to pay" / "Coming in": the two figures flash after the redraw
  const togglePaid = e => {
    UI.pulse = { month: m.key, terms: ['now', e.amount > 0 ? 'comingIn' : 'toPay'] };
    Actions.setPaid(m.key, tickOf(e), !e.paid);
  };
  /** Row actions of a budget: log a spend, change it for this month, close it (or reopen it). */
  const budgetActions = e => [
    e.budget.done || e.budget.closed ? null : [$t('Log a spend'), () => logSpend(e.id, m)],
    [$t('Adjust this month'), () => entryModal(e, m)],
    e.budget.done ? [$t('Reopen budget'), () => togglePaid(e)] : null,
    !e.budget.done && !e.budget.closed ? [$t('Close budget'), () => togglePaid(e)] : null,
  ];
  const budgetMenuButton = e =>
    h(
      'button',
      {
        type: 'button',
        ...btnClass('icon ghost sm'),
        'aria-label': $t('Actions for {0}', e.label),
        'aria-haspopup': 'menu',
        title: $t('More actions'),
        onclick: event => {
          event.stopPropagation();
          ctxMenu(event, budgetActions(e));
        },
      },
      icon('more'),
    );
  /** What a budget line shows on its right: Day by day lists the logged spends on their own days, so there it shows
   * only what the budget still holds (the lines then add up to the day's total); By type folds the spends under the
   * budget, so it shows the whole budget. */
  const budgetAmount = (b, e, dayView) => {
    if (dayView) {
      return e.amount;
    }
    return -(b.closed || !b.reserve ? b.spent : Math.max(b.planned, b.spent));
  };
  /** One ledger line. Budgets show a progress bar; spends logged against a budget are always "paid". */
  const line = (e, showDate, sub, dayView) => {
    const adj = e.group === 'adjust';
    const b = e.budget;
    // a budget has no tick box: closing it ("done for this month, release the rest") is a row action of its own
    const box =
      adj || b
        ? null
        : h('input', {
            type: 'checkbox',
            class: 'rw-checkbox',
            checked: e.paid,
            disabled: !!e.of,
            'aria-label': e.amount > 0 ? $t('Received: {0}', e.label) : $t('Paid: {0}', e.label),
            onchange: () => togglePaid(e),
          });
    // the tick box sits in a larger click area of its own, so ticking never opens the row
    const cb =
      adj || b
        ? h('span', { class: 'ck-gap' })
        : h(
            'label',
            {
              class: 'ck',
              title: e.of ? $t('Logged spends are always counted as paid') : e.amount > 0 ? $t('Received') : $t('Paid'),
              onclick: ev => ev.stopPropagation(),
            },
            box,
          );
    const description = [
      showDate && e.date !== null ? D.label(e.date, { weekday: 'short' }) : '',
      // inside its budget a spend does not repeat "From “budget”"
      b ? budgetText(b) : e.fix ? $t('What you really had, compared with the paid lines') : sub && e.of ? '' : e.sub,
      !b && !e.of && (e.group === 'inc' || e.group === 'bill' || e.group === 'item') ? CAT_NAME[e.cat] : '',
    ]
      .filter(Boolean)
      .join(' · ');
    return row({
      left: cb,
      title: e.label,
      desc: description,
      del: e.key.startsWith('item:') ? () => remove('items', e.id) : null,
      cls: (e.paid && !b && !e.of && !e.fix ? 'done ' : '') + (e.skipped ? 'off ' : '') + (sub ? 'subrow' : ''),
      chips: [
        e.note ? info(e.note) : null,
        isOverdue(e) ? chip(e.amount > 0 ? $t('overdue, received?') : $t('overdue, paid?'), 'warn') : null,
        e.onCard
          ? chip($t('on {0}', accName(e.onCard)), 'warn')
          : e.paid && e.paidFrom && !e.of && !Store.plan.accounts.find(a => a.id === e.paidFrom && a.main)
            ? chip($t('from {0}', accName(e.paidFrom)))
            : null,
        e.vary && !e.over ? chip($t('estimate')) : null,
        // the bar already says "budget"; a chip only for what the bar cannot say
        b && (b.closed || b.done) ? chip($t('closed')) : null,
        b && !b.closed && !b.done && !b.reserve ? chip($t('tracked'), 'acc') : null,
        b && b.left < 0 ? chip($t('over budget'), 'bad') : null,
        e.skipped
          ? chip($t('skipped this month'), 'warn')
          : e.over || (b && b.reserveOver)
            ? chip($t('changed this month'), 'acc')
            : null,
      ],
      extra: b
        ? h('div', { class: 'mini' }, bar(b.planned ? (b.spent / b.planned) * 100 : 100, b.left < 0 ? 'over' : 'good'))
        : null,
      right: [
        b && !b.closed && !b.done
          ? btn(
              $t('Log'),
              ev => {
                ev.stopPropagation();
                logSpend(e.id, m);
              },
              'sm',
              'plus',
            )
          : null,
        b ? budgetMenuButton(e) : null,
        b && dayView && b.reserve && !b.closed && !b.done
          ? // only what is still left of it: say so, or it reads as a different budget than By type's
            h(
              'span',
              { class: 'amt-left' },
              amt(budgetAmount(b, e, dayView)),
              h('span', { class: 'amt-unit', text: $t('left') }),
            )
          : amt(b ? budgetAmount(b, e, dayView) : e.onCard ? -e.charged : e.amount),
      ],
      onclick: !adj && e.key !== 'whatif' ? () => entryModal(e, m) : null,
      menu: b ? budgetActions(e) : null,
    });
  };
  // a tracked budget with nothing logged holds nothing back, so it stays out of the lines, the counts and "tick all"
  const shown = m.entries.filter(e => !quiet(e));
  // the lines a tick applies to: bills and income. Budgets are closed one by one, logged spends are always paid,
  // a correction is one paid line. The "paid" counts and "Mark all paid" count only these.
  const tickable = shown.filter(isTickable).map(e => e.key);
  const tickableSet = new Set(tickable);
  // a line whose day has passed without a tick (logic/position.js, shared with the Overview's "Next to pay")
  const overdue = overdueLines(m, Store.day).filter(e => tickableSet.has(e.key));
  const overdueKeys = new Set(overdue.map(e => e.key));
  const isOverdue = e => overdueKeys.has(e.key);
  const body = [];
  /**
   * The spends logged against one budget, folded by default ("20 spends · 515,59 €"): a month of groceries would
   * otherwise fill the page. Opening one is remembered for the visit.
   */
  const budgetSpends = (budgetEntry, spends) => {
    if (!spends.length) {
      return null;
    }
    const foldKey = m.key + ':' + budgetEntry.id;
    const isOpen = UI.openBudgets.has(foldKey);
    const total = spends.reduce((a, x) => a + x.amount, 0);
    const toggle = h(
      'button',
      {
        type: 'button',
        class: 'spendfold' + (isOpen ? ' open' : ''),
        'aria-expanded': String(isOpen),
        onclick: () => {
          if (isOpen) {
            UI.openBudgets.delete(foldKey);
          } else {
            UI.openBudgets.add(foldKey);
          }
          App.render();
        },
      },
      icon('right'),
      h('span', { text: $t('{0} · {1}', plural(spends.length, 'spend'), money(-total)) }),
    );
    if (!isOpen) {
      return toggle;
    }
    return [toggle, [...spends].sort((a, c) => (a.date || 0) - (c.date || 0)).map(x => line(x, true, true))];
  };
  if (calView) {
    // the month of the planner on a grid: the strip and ‹ This month › above move it, and paging in the grid moves them
    const prefs = Store.db.calendar;
    body.push(
      calendar({
        // the number on each day as set in Settings › Calendar; the density is the page's choice (audit 6.1, 6.4):
        // the full grid on a wide screen, compact on a tablet or phone
        ...planCalendar({ figure: prefs.plannerFigure }),
        mode: matchMedia('(min-width: 768px)').matches ? 'full' : 'compact',
        id: 'months',
        month: k,
        label: M.label(k, true),
        header: false,
        summary: false,
        onNavigate: month => App.go('months', { month }),
      }),
    );
  } else if (!days) {
    for (const [g, label] of [
      ['inc', $t('Income')],
      ['bill', $t('Bills and living costs')],
      ['item', $t('Purchases')],
      ['trip', $t('Trips and events')],
      ['loan', $t('Loans')],
      ['wish', $t('Wishlist')],
      ['goal', $t('Savings')],
      ['transfer', $t('Borrowed or from savings')],
      ['adjust', $t('Balance correction')],
    ]) {
      const es = shown.filter(e => e.group === g);
      if (!es.length) {
        continue;
      }
      const tops = es.filter(e => !e.of || !es.some(x => x.budget && x.id === e.of));
      // the group title folds its lines away; the total stays visible either way
      const isClosed = UI.closedGroups.has(g);
      // only lines that can be ticked are counted: a budget is never ticked, so it would keep the count short forever
      const ticks = es.filter(e => tickableSet.has(e.key));
      const paidCount = ticks.filter(e => e.paid).length;
      const allTicked = ticks.length > 0 && paidCount === ticks.length;
      body.push(
        h(
          'button',
          {
            type: 'button',
            'data-fk': 'grp:' + g,
            class: 'grp-h grp-toggle' + (isClosed ? ' closed' : ''),
            'aria-expanded': String(!isClosed),
            title: isClosed ? $t('Show the lines') : $t('Hide the lines'),
            onclick: () => {
              if (isClosed) {
                UI.closedGroups.delete(g);
              } else {
                UI.closedGroups.add(g);
              }
              App.render();
            },
          },
          icon('right'),
          h('span', { text: label }),
          // a correction is always one paid line, so a count would only add noise there
          g === 'adjust' || !ticks.length
            ? null
            : h('span', {
                class: 'grp-n' + (allTicked ? ' all' : ''),
                text: tickCountText(g, paidCount, ticks.length),
              }),
          h('span', { class: 'grow' }),
          h('span', { class: 'num', text: signed(es.reduce((a, e) => a + e.amount, 0)) }),
        ),
      );
      if (isClosed) {
        continue;
      }
      body.push(
        h(
          'div',
          { class: 'rows' },
          tops.map(e => [
            line(e, true),
            e.budget
              ? budgetSpends(
                  e,
                  es.filter(x => x.of === e.id),
                )
              : null,
          ]),
        ),
      );
    }
  } else {
    const inR = e => e.date !== null && e.date >= m.start && e.date <= m.end;
    const und = shown.filter(e => !inR(e));
    const by = {};
    shown.filter(inR).forEach(e => (by[e.date] = by[e.date] || []).push(e));
    // the same end-of-day balances as the calendar (logic/calendar.js dayBalances), so the two can never drift apart
    const balances = dayBalances(m);
    let low = Infinity;
    let lowDay = null;
    if (und.length) {
      body.push(
        h(
          'div',
          { class: 'day' },
          h(
            'div',
            { class: 'day-h' },
            h('b', { text: $t('No fixed day') }),
            h('span', { class: 'muted', text: $t('counted on the first day, to be safe') }),
            h('span', { class: 'bal', text: signed(und.reduce((a, e) => a + e.amount, 0)) }),
          ),
          und.map(e => line(e, false, false, true)),
        ),
      );
    }
    // a day with nothing on it that is not today or payday: three or more of them in a row fold into one line
    const isBlank = n => !(by[n] || []).length && n !== Store.day && !(n === m.start && settings.payDay);
    const runsOpen = UI.openDayRuns;
    /** The last day of a run of empty days that is open: no new run starts inside it. */
    let openRunEnd = -1;
    for (let n = m.start; n <= m.end; n++) {
      const es = by[n] || [];
      const bal = balances.get(n);
      if (bal < low) {
        low = bal;
        lowDay = n;
      }
      let runEnd = n;
      while (n > openRunEnd && runEnd < m.end && isBlank(n) && isBlank(runEnd + 1)) {
        runEnd++;
      }
      if (runEnd - n >= 2) {
        const runKey = m.key + ':' + n;
        const runOpen = runsOpen.has(runKey);
        // the line stays above the days it opened, so it can fold them again and keeps the keyboard focus
        body.push(dayRunToggle(runKey, runOpen, n, runEnd));
        if (!runOpen) {
          n = runEnd;
          continue;
        }
        openRunEnd = runEnd;
      }
      body.push(
        h(
          'div',
          {
            class: 'day' + (D.weekend(n) ? ' we' : '') + (n === Store.day ? ' today' : '') + (es.length ? '' : ' nil'),
          },
          h(
            'div',
            { class: 'day-h' },
            h('b', { text: D.label(n, { weekday: 'short' }) }),
            n === Store.day ? chip($t('today'), 'acc') : null,
            n === m.start && settings.payDay ? chip($t('payday'), 'good') : null,
            es.length || n === Store.day
              ? h('span', { class: 'bal', title: $t('End-of-day balance'), text: money(bal) })
              : h('span', { class: 'bal' }),
            ibtn($t('Add something on {0}', D.label(n)), () => itemModal(null, { date: D.key(n) }), 'ghost sm', 'plus'),
          ),
          es.map(e => line(e, false, false, true)),
        ),
      );
    }
    body.unshift(
      h(
        'div',
        { class: 'note mp-note ' + (low < 0 ? 'bad' : 'info') },
        icon(low < 0 ? 'alert' : 'info'),
        h('div', {
          class: 'grow',
          text: $t('Lowest: {0} on {1}.', money(low), D.label(lowDay, { weekday: 'short' })),
        }),
      ),
    );
  }
  let actualVal = null;
  const allPaid = tickable.length > 0 && m.entries.filter(e => tickableSet.has(e.key)).every(e => e.paid);
  const inMonth = Store.day >= m.start && Store.day <= m.end;
  const budgets = m.entries.filter(e => e.budget);
  const over = Store.day > m.end;
  const actual = moneyInp({
    value: null,
    blank: true,
    neg: true,
    ph: fmtNum(m.close),
    label: $t('Real balance on {0}', D.label(m.end)),
    onInput: n => {
      actualVal = n;
    },
  });
  const sumIf = f => r2(m.entries.reduce((x, e) => x + (f(e) ? e.amount : 0), 0));
  const paidIn = sumIf(e => e.paid && e.amount > 0 && !e.fix);
  const paidOut = -sumIf(e => e.paid && e.amount < 0 && !e.fix);
  const position = monthPosition(m, Store.day);
  const endCls = m.status === 'neg' ? 'bad' : m.status === 'tight' ? 'warn' : '';
  const note = h('textarea', {
    class: 'rw-input',
    maxlength: 600,
    placeholder: $t('Anything to remember about this month…'),
    'aria-label': $t('Notes'),
  });
  note.value = plan.notes[m.key] || '';
  note.addEventListener('change', () => Actions.setNote(m.key, note.value));
  // only reserved budgets hold money back; tracked ones just show what you spent against a limit
  const reservedBudgets = budgets.filter(e => e.budget.reserve);
  const trackedBudgets = budgets.filter(e => !e.budget.reserve);
  // the same "budgets left" as the sum above and the Overview (a closed budget holds nothing back)
  const budgetLeft = position.budgetsLeft;
  const trackedSpent = trackedBudgets.reduce((a, e) => a + e.budget.spent, 0);
  // the amount a day is shown once, under "Budgets left" in the sum; this note says only what the sum cannot
  const budgetsNote = () => {
    const parts = [];
    if (reservedBudgets.length) {
      parts.push(
        trackedBudgets.length
          ? $t('{0} still set aside.', money(budgetLeft))
          : $t('{0} left in total.', money(budgetLeft)),
      );
    }
    if (trackedBudgets.length) {
      parts.push(
        trackedSpent
          ? $t(
              'Tracked budgets set nothing aside: the {0} you spent on them comes out of your free money.',
              money(trackedSpent),
            )
          : $t('Tracked budgets set nothing aside and count only once you log a spend on them.'),
      );
    }
    return parts.join(' ');
  };
  const daysLeft = Store.day >= m.start && Store.day <= m.end ? m.end - Store.day + 1 : 0;
  // one expense entry: in the current month it starts dated today (a purchase), otherwise undated in that month (planned)
  const addExpense = () => {
    if (inMonth) {
      logPurchase(m);
    } else {
      itemModal(null, { month: monthKey });
    }
  };
  // one button, one menu: everything that can be added to this month
  const addMenu = event =>
    ctxMenu(event, [
      // the same words as the Spent / Received switch of the window each one opens
      [$t('Money spent'), addExpense],
      [$t('Money received'), () => itemModal(null, { month: monthKey, kind: 'in', cat: 'other' })],
      [$t('Trip or event'), () => tripModal(null, { month: monthKey })],
      [$t('Recurring bill'), () => recModal('bills', null, { from: monthKey })],
      [$t('Subscription'), () => recModal('bills', null, { cat: 'subs', from: monthKey })],
      [$t('Budget'), () => recModal('bills', null, { budget: true })],
      [$t('Loan'), () => loanModal()],
    ]);
  // with a payday the month ends the day before the next salary, so say so
  const endLabel = settings.payDay ? $t('Left by payday') : $t('Month-end balance');
  const correction = m.fix && m.fix.a ? $t('Balance correction: {0}.', signed(m.fix.a)) : null;
  /** The sum behind the tiles, as whole sentences (each one translated on its own). */
  const explainSentences = () => {
    if (inMonth) {
      return [
        $t(
          'The month started with {0}. Paid lines so far: {1} in, {2} out.',
          money(m.open),
          money(paidIn),
          money(paidOut),
        ),
        correction,
        $t('That makes {0} now.', money(m.now)),
      ].filter(Boolean);
    }
    const opening =
      k > summary.s0
        ? $t('{0} ended at {1}, so this month starts with that.', M.label(k - 1), money(m.open))
        : $t('The plan starts with {0} (set in Settings).', money(m.open));
    return [
      opening,
      $t(
        '{0} comes in and {1} goes out, which leaves {2}.',
        money(m.inc),
        money(m.out),
        money(r2(m.open + m.inc - m.out)),
      ),
      m.moved ? $t('Borrowed or taken from savings: {0}.', signed(m.moved)) : null,
      correction,
    ].filter(Boolean);
  };
  // one month, one sum: every month is the same equation, only its first term is named for where it stands
  const equation = monthEquation(position, {
    pulse: takePulse(m.key),
    startLabel: startLabel(m, inMonth),
    endLabel,
    endClass: endCls,
    status: inMonth ? balanceChip(m) : null,
    perDayText: perDayText(position),
  });
  const mini = followSum(equation, endLabel, money(m.close), endCls);
  // the sum behind the tiles, folded away until someone wants to see it
  const explainBox = props =>
    h('details', { class: 'more' }, h('summary', { text: $t('How this adds up') }), h('p', props));
  /**
   * Tick buttons under the sum. Lines past their date come first: they are the ones that ask "did this happen?".
   * A month that has not started gets no "Mark all paid": ticking ahead is done line by line.
   */
  const tickActions = () => {
    const notStarted = Store.day < m.start;
    const showAll = tickable.length && !notStarted;
    if (!showAll && !overdue.length && !inMonth) {
      return null;
    }
    const allButton = showAll
      ? btn(
          allPaid ? $t('Untick all') : $t('Mark all paid'),
          () => Actions.setPaidAll(m.key, m.entries.filter(e => tickableSet.has(e.key)).map(tickOf), !allPaid),
          'sm ghost',
          'check',
        )
      : null;
    if (allButton) {
      // its label changes with a click; the key keeps the focus on it across the redraw
      allButton.dataset.fk = 'tick-all';
    }
    return h(
      'div',
      { class: 'acts mp-acts' },
      overdue.length
        ? btn(
            $t('Tick {0} past their date', plural(overdue.length, 'line')),
            () => tickOverdue(m.key, overdue),
            'sm',
            'check',
          )
        : null,
      allButton,
      info($t('Ticked = already in your balance.')),
    );
  };
  return page(
    $t('Month planner'),
    null,
    [
      segc(
        [
          ['list', $t('By type')],
          ['days', $t('Day by day')],
          ['calendar', $t('Calendar')],
        ],
        UI.mview,
        // a layout is its own address (#/months/…/days), so Back returns to the one before
        v => App.go('months', { mview: v }),
      ),
      monthNav(k, summary),
    ],
    overlayBanner,
    strip,
    // outside the cards: a card skips its paint while off screen (content-visibility), which would hide a fixed bar
    mini,
    h(
      'div',
      // the calendar needs the width: its side cards move underneath
      { class: 'cols lead' + (calView ? ' cal-view' : '') },
      card(
        M.label(k, true),
        [
          settings.payDay ? rangeLabel(m) : '',
          m.status === 'neg' ? $t('Ends below zero.') : m.status === 'tight' ? $t('Ends under your cushion.') : '',
        ]
          .filter(Boolean)
          .join(' · ') || null,
        btn($t('Add to this month'), addMenu, 'primary sm', 'plus'),
        coverNote(m),
        equation,
        // the sentences behind the sum, for a month you are not living in
        inMonth
          ? null
          : explainBox({
              class: 'small muted mp-explain',
              text: explainSentences().join(' '),
            }),
        tickActions(),
        body.length
          ? h('div', { class: 'mp-body' }, body)
          : empty(
              $t('Nothing in this month yet'),
              $t('Add income and bills, or a one-off for this month.'),
              $t('Add to this month'),
              () => itemModal(null, { month: monthKey }),
            ),
      ),
      h(
        'div',
        { class: 'stack' },
        budgets.length
          ? card(
              $t('Budgets'),
              over
                ? $t('This month is over. What you did not spend went back into your cash.')
                : daysLeft
                  ? budgetsNote()
                  : $t('Log what you spend and see what is left.'),
              null,
              // the whole row logs a spend; "Adjust this month" and "Close budget" are in its menu
              budgets.map(e => {
                const open = !e.budget.done && !e.budget.closed;
                const logHere = () => (open ? logSpend(e.id, m) : entryModal(e, m));
                // the name is the button (stretched over the row, see .row-go), so the ⋯ menu inside stays reachable
                return h(
                  'div',
                  {
                    class: 'rw-progress-row click',
                    title: open ? $t('Log a spend') : $t('Adjust this month'),
                    oncontextmenu: event => ctxMenu(event, budgetActions(e)),
                  },
                  h(
                    'div',
                    { class: 'rw-progress-row__top' },
                    h(
                      'span',
                      null,
                      h('button', {
                        type: 'button',
                        class: 'row-go',
                        text: e.label,
                        'aria-label': open ? $t('{0}: log a spend', e.label) : $t('{0}: adjust this month', e.label),
                        onclick: logHere,
                      }),
                      e.budget.reserve ? null : [' ', chip($t('tracked'), 'acc')],
                      open ? null : [' ', chip($t('closed'))],
                    ),
                    h(
                      'span',
                      { class: 'prow-r' },
                      h('span', { text: quiet(e) ? $t('nothing logged, not counted') : budgetText(e.budget) }),
                      budgetMenuButton(e),
                    ),
                  ),
                  quiet(e)
                    ? null
                    : bar(
                        e.budget.planned ? (e.budget.spent / e.budget.planned) * 100 : 100,
                        e.budget.left < 0 ? 'over' : 'good',
                      ),
                );
              }),
              h(
                'div',
                { class: 'acts mp-acts' },
                btn($t('Add another budget'), () => recModal('bills', null, { budget: true }), 'sm ghost', 'plus'),
              ),
            )
          : card(
              $t('Budgets'),
              $t('For spending that happens bit by bit: groceries, fuel, eating out.'),
              null,
              btn($t('Add a budget'), () => recModal('bills', null, { budget: true }), 'sm', 'plus'),
            ),
        // the current month's check lives in the status chip of the sum; this card is for a correction already made,
        // and for entering where a finished month really ended
        (over || (inMonth && m.fix)) && !UI.hideCheck
          ? card(
              $t('Balance check'),
              inMonth
                ? $t('Does “You have now” match your bank and cash?')
                : $t('Did this month end where the plan says?'),
              h(
                'div',
                { class: 'acts' },
                info(
                  $t(
                    'No need to log every purchase. Update your balances now and then; any difference becomes a correction.',
                  ),
                ),
                ibtn(
                  $t('Hide until you reload the page'),
                  () => {
                    // hidden for this visit only: it is back the next time the page is loaded
                    UI.hideCheck = true;
                    App.render();
                    toast($t('Card hidden until you reload the page.'));
                  },
                  'sm ghost',
                  'x',
                ),
              ),
              fixNote(m),
              inMonth
                ? h(
                    'div',
                    { class: 'acts mp-acts' },
                    btn($t('Update balances'), balancesModal, 'sm primary'),
                    m.fix ? btn($t('Remove the correction'), () => Actions.clearFix(m.key), 'sm ghost') : null,
                  )
                : h(
                    'div',
                    { class: 'mp-endrow' },
                    actual,
                    btn(
                      $t('Save'),
                      () => {
                        if (actualVal != null) {
                          Actions.setEnd(m.key, actualVal);
                        }
                      },
                      '',
                    ),
                    m.fix ? btn($t('Clear'), () => Actions.clearFix(m.key), 'ghost') : null,
                  ),
            )
          : null,
        card($t('Notes'), null, null, note),
      ),
    ),
  );
};
