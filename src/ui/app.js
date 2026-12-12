/**
 * @file The application shell: navigation, routing between views, rendering.
 */
import { APP } from '../config.js';
import { D } from '../core/dates.js';
import { $t } from '../core/i18n.js';
import { Sync } from '../state/fileSync.js';
import { Store } from '../state/store.js';
import { POP, closePop } from './components/popover.js';
import { $, h, sv } from './dom.js';
import { icon } from './icons.js';
import { themeColor } from './pwa.js';
import { searchModal } from './modals/search.js';
import { UI } from './state.js';
import { Lock, applyPrivacy } from './lock.js';
import { checkReminders } from './reminders.js';
import { langPicker } from './views/language.js';
import { LEAVE, V } from './views/registry.js';
import { MENU, itemOf, viewName } from './menu.js';
import { tabRow } from './components/tabRow.js';
import { addMenu } from './addMenu.js';
import { startRouter, syncRoute, willNavigate } from './router.js';
import { closed, opened } from './overlayHistory.js';
import { syncIcon } from './views/syncSettings.js';
import { btnClass } from './components/button.js';
import { StatusDot } from './ds/StatusDot.jsx';

/* --- 6.10 shell --- */
/** The save badge's tone, as the tone of its dot. */
const DOT_TONE = { warn: 'warn', err: 'bad' };

/**
 * Where the changes went, at the foot of the menu: the browser storage and, when it is on, the data file
 * (state/fileSync.js). When something needs the person (permission for the file, no file chosen, an error) it is a
 * button that leads there.
 */
function saveState() {
  const file = Sync.name;
  const toStorage = () => App.go('settings', { stab: 'storage' });
  const badge = (text, title, tone, onclick) =>
    h(
      onclick ? 'button' : 'div',
      { type: onclick ? 'button' : null, class: 'save-state' + (tone ? ' ' + tone : ''), title, onclick },
      h(StatusDot, { tone: DOT_TONE[tone] || 'good' }),
      h('span', { text }),
    );
  const status = Sync.status;
  if (status === 'ok') {
    return badge($t('Saved'), $t('Every change is saved to {0} and in this browser.', file), '', toStorage);
  }
  if (!Store.saveOk) {
    return badge(
      $t('Not saved!'),
      $t('This browser is blocking storage (private mode?). Export a backup to keep your changes.'),
      'err',
      toStorage,
    );
  }
  if (status === 'prompt') {
    return badge(
      $t('Reconnect file'),
      $t('Runway needs your OK to keep saving to {0}. Until then, changes are saved in this browser.', file),
      'warn',
      () => Sync.reconnect(),
    );
  }
  if (status === 'unlinked') {
    return badge(
      $t('Choose a file'),
      $t('Changes are saved in this browser only. Choose where to keep your data file.'),
      'warn',
      toStorage,
    );
  }
  if (status === 'error') {
    return badge($t('File not saved'), Sync.error, 'err', toStorage);
  }
  return badge($t('Saved'), $t('Every change is saved in this browser straight away.'));
}
function renderSide() {
  const db = Store.db;
  const toStorage = () => App.go('settings', { stab: 'storage' });
  const plans = Object.values(db.plans);
  const logo = () =>
    sv(
      'svg',
      { viewBox: '0 0 32 32', 'aria-hidden': 'true' },
      sv('rect', { width: 32, height: 32, rx: 8, fill: 'var(--accent)' }),
      sv('path', {
        d: 'M7 22l6-7 4 4 8-10',
        fill: 'none',
        stroke: 'var(--accent-ink)',
        'stroke-width': 2.6,
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
      }),
    );
  // the logo is the way home, as on any site
  const home = () =>
    h(
      'button',
      {
        type: 'button',
        class: 'logobtn',
        'aria-label': $t('Go to the overview'),
        title: $t('Overview'),
        onclick: () => App.go('overview'),
      },
      logo(),
    );
  const pick =
    plans.length > 1
      ? h(
          'select',
          {
            class: 'rw-input plan-pick',
            'aria-label': $t('Plan'),
            onchange: e => {
              UI.month = null;
              Store.switchTo(e.target.value);
            },
          },
          plans.map(p => h('option', { value: p.id, text: p.name, selected: p.id === db.active })),
        )
      : h('div', { class: 'plan-name', text: Store.plan.name });
  const undo = () =>
    h(
      'button',
      {
        type: 'button',
        ...btnClass('ghost icon'),
        'aria-label': $t('Undo'),
        title: $t('Undo (Ctrl+Z)'),
        disabled: !Store.undoS.length,
        onclick: () => Store.undo(),
      },
      icon('undo'),
    );
  const redo = () =>
    h(
      'button',
      {
        type: 'button',
        ...btnClass('ghost icon'),
        'aria-label': $t('Redo'),
        title: $t('Redo (Ctrl+Y)'),
        disabled: !Store.redoS.length,
        onclick: () => Store.redo(),
      },
      icon('redo'),
    );
  // hidden amounts: the eye shows or hides them; the lock: lock now (both only when turned on in the settings)
  const eye = () => {
    if (!Store.db.hideAmounts) {
      return null;
    }
    return h(
      'button',
      {
        type: 'button',
        ...btnClass('ghost icon'),
        'aria-label': UI.revealed ? $t('Hide amounts') : $t('Show amounts'),
        'aria-pressed': String(!!UI.revealed),
        title: UI.revealed ? $t('Hide amounts') : $t('Show amounts'),
        onclick: () => {
          UI.revealed = !UI.revealed;
          App.render();
        },
      },
      icon(UI.revealed ? 'eyeoff' : 'eye'),
    );
  };
  const lockNow = () =>
    Lock.enabled()
      ? h(
          'button',
          {
            type: 'button',
            ...btnClass('ghost icon'),
            'aria-label': $t('Lock now'),
            title: $t('Lock now'),
            onclick: () => Lock.lock(),
          },
          icon('lock'),
        )
      : null;
  // the menu (ui/menu.js). An item that holds several pages lists the others under it as links, so each page is one
  // click away and can be found in the menu; on the page they are tabs
  const activeItem = itemOf(UI.view);
  const subLinks = entry =>
    entry.views.length > 1
      ? h(
          'div',
          { class: 'subitems' },
          entry.views.slice(1).map(([view, name]) =>
            h(
              'button',
              {
                type: 'button',
                'data-view': view,
                'aria-current': UI.view === view ? 'page' : null,
                onclick: () => App.go(view),
              },
              h('span', { text: name }),
            ),
          ),
        )
      : null;
  const item = entry => {
    const first = entry.views[0][0];
    return [
      h(
        'button',
        {
          type: 'button',
          class: 'navi',
          'data-view': first,
          'aria-current': UI.view === first || (activeItem === entry && entry.views.length === 1) ? 'page' : null,
          title: entry.label,
          onclick: () => App.go(first),
        },
        icon(entry.icon),
        h('span', { text: entry.label }),
      ),
      subLinks(entry),
    ];
  };
  $('#side').replaceChildren(
    h(
      'div',
      { class: 'brand' },
      home(),
      h('div', { class: 'grow' }, h('span', { class: 'bname', text: APP.name }), pick),
      h(
        'button',
        {
          type: 'button',
          ...btnClass('ghost icon navx'),
          'aria-label': $t('Close menu'),
          onclick: () => App.menu(false),
        },
        icon('x'),
      ),
    ),
    // search, and "Add": one menu of everything that can be created, from any page (ui/addMenu.js), as an icon so the
    // menu stays the same length
    h(
      'div',
      { class: 'side-tools' },
      h(
        'button',
        { type: 'button', class: 'searchbtn', title: $t('Search your plan (Ctrl K)'), onclick: searchModal },
        icon('list'),
        h('span', { class: 'grow', text: $t('Search…') }),
        h('kbd', { text: /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘K' : 'Ctrl K' }),
      ),
      h(
        'button',
        {
          type: 'button',
          ...btnClass('icon addbtn'),
          'aria-label': $t('Add'),
          'aria-haspopup': 'menu',
          title: $t('Add'),
          onclick: addMenu,
        },
        icon('plus'),
      ),
    ),
    h(
      'nav',
      { class: 'nav', 'aria-label': $t('Sections') },
      MENU.map(group =>
        h(
          'div',
          { class: 'navg' },
          group.label ? h('div', { class: 'navh', text: group.label }) : null,
          group.items.map(item),
        ),
      ),
    ),
    h('div', { class: 'side-foot' }, langPicker(), saveState(), syncIcon(toStorage), eye(), lockNow(), undo(), redo()),
  );
  // phone and tablet: a top bar with the menu button; the side menu becomes a drawer
  $('#top').replaceChildren(
    h(
      'button',
      {
        type: 'button',
        ...btnClass('ghost icon'),
        'aria-label': $t('Open menu'),
        'aria-expanded': String(document.body.classList.contains('nav-open')),
        onclick: () => App.menu(true),
      },
      icon('menu'),
    ),
    home(),
    h('b', { text: viewName(UI.view) || APP.name }),
    h('span', { class: 'grow' }),
    ...[syncIcon(toStorage), eye(), lockNow()].filter(Boolean), // none while Drive sync is off; replaceChildren would write null as text
    h(
      'button',
      {
        type: 'button',
        ...btnClass('ghost icon'),
        'aria-label': $t('Add'),
        'aria-haspopup': 'menu',
        title: $t('Add'),
        onclick: addMenu,
      },
      icon('plus'),
    ),
    undo(),
    redo(),
  );
}
/** The page was opened from the menu: its title gets the focus when it is drawn (see App.go). */
let focusPage = false;
/** The history step of the open phone menu (ui/overlayHistory.js), or null. */
let menuStep = null;
/**
 * What names a control across a redraw: its `data-fk` when it has one (a control whose label changes, like "Mark all
 * paid" / "Untick all"), else what a screen reader would read for it. Views are drawn again from scratch after every
 * change, so without this a tick with the keyboard sent the focus back to the top of the page.
 */
const focusName = el =>
  el.dataset.fk ||
  [
    el.tagName,
    el.type || '',
    el.getAttribute('role') || '',
    el.getAttribute('aria-label') || '',
    (el.textContent || '').trim().slice(0, 60),
  ].join('|');
/** Where the focus is inside the page: its name and which of the controls with that name it is. */
function focusSpot(main) {
  const active = document.activeElement;
  if (!active || active === main || !main.contains(active) || active.matches('h1')) {
    return null;
  }
  const name = focusName(active);
  const alike = [...main.querySelectorAll('button, input, select, textarea, a[href], [tabindex]')].filter(
    el => focusName(el) === name,
  );
  return { name, index: alike.indexOf(active) };
}
/** Puts the focus back on the same control after a redraw, or on the nearest one with its name. */
function restoreFocus(main, spot) {
  if (!spot) {
    return;
  }
  const alike = [...main.querySelectorAll('button, input, select, textarea, a[href], [tabindex]')].filter(
    el => focusName(el) === spot.name && !el.disabled,
  );
  const target = alike[Math.min(spot.index, alike.length - 1)];
  if (target) {
    target.focus({ preventScroll: true });
  }
}
export const App = {
  render() {
    if (!Store.db) {
      return; // encrypted data not opened yet: the lock screen is all there is
    }
    applyPrivacy();
    if (POP && !POP.closest('dialog')) {
      closePop();
    }
    const t = Store.db.theme;
    document.documentElement.dataset.theme =
      t === 'auto' ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : t;
    themeColor(document.documentElement.dataset.theme);
    $('#toasts').className = 'pos-' + Store.db.toastPos;
    const main = $('#main');
    const plan = Store.plan;
    if (plan) {
      // the first draw of a plan opens the page in the address (a bookmark, a reload), then follows it
      startRouter(App);
    }
    const view = plan ? (V[UI.view] ? UI.view : 'overview') : 'welcome';
    const same = main.dataset.view === view;
    const y = scrollY;
    const spot = same ? focusSpot(main) : null;
    $('#app').classList.toggle('bare', !plan);
    if (plan) {
      renderSide();
    }
    // A bug in one view must not blank the whole app: show what went wrong and keep the menu usable.
    let content;
    try {
      content = V[view]();
    } catch (error) {
      console.error(error);
      content = h(
        'section',
        { class: 'rw-card' },
        h('h2', { text: $t('This page could not be shown') }),
        h('p', {
          class: 'muted',
          text: $t(
            'Your data is safe. Open another page, or export a backup in Settings. Details: {0}',
            String(error && error.message),
          ),
        }),
      );
    }
    if (plan) {
      // a menu item with several pages shows them as tabs above the page; the menu reopens the last one used
      const entry = itemOf(view);
      if (entry.views.length > 1) {
        const tabs = tabRow({
          label: entry.label,
          tabs: entry.views,
          current: view,
          go: next => App.go(next),
          top: true,
        });
        content = [tabs, content];
      }
    }
    main.replaceChildren(...[content].flat(Infinity).filter(Boolean));
    main.dataset.view = view;
    scrollTo(0, same ? y : 0);
    // the tab and a screen reader's page list name the page ("Month planner · Runway")
    const h1 = main.querySelector('h1');
    document.title = h1 && h1.textContent ? `${h1.textContent} · ${APP.name}` : APP.name;
    if (!same && focusPage && h1) {
      // opened from the menu: a screen reader starts reading the new page, and Tab goes on from its title
      h1.tabIndex = -1;
      h1.focus({ preventScroll: true });
    } else if (spot && document.activeElement === document.body) {
      restoreFocus(main, spot);
    }
    focusPage = false;
    if (plan) {
      syncRoute();
    }
  },
  /**
   * The data file's status changed (state/fileSync.js): the badge in the menu is drawn again, not the whole page,
   * unless the page shows the status itself (Settings, the welcome screen).
   */
  fileStatus() {
    if (!Store.plan || UI.view === 'settings') {
      App.render();
    } else {
      renderSide();
    }
  },
  go(view, o) {
    // a page may ask something first (My calendar: add the drafts to the plan?), then go on with proceed
    if (view !== UI.view && LEAVE[UI.view] && LEAVE[UI.view](() => App.go(view, o))) {
      return;
    }
    // chosen in the menu (side bar or top bar): the focus moves to the new page's title once it is drawn
    const active = document.activeElement;
    focusPage = view !== UI.view && !!active && !!active.closest && !!active.closest('#side, #top');
    if (view !== UI.view) {
      UI.design = null;
    }
    Object.assign(UI, o || {});
    UI.view = view;
    // a new history step, so Back comes back here (ui/router.js)
    willNavigate();
    App.menu(false, true);
    App.render();
  },
  menu(open, quiet) {
    const wasOpen = document.body.classList.contains('nav-open');
    document.body.classList.toggle('nav-open', !!open);
    // the phone menu is one step of the history: Back closes it (ui/overlayHistory.js)
    if (open && !wasOpen) {
      menuStep = opened(() => App.menu(false));
    } else if (!open && menuStep) {
      const step = menuStep;
      menuStep = null;
      closed(step);
    }
    if (!quiet) {
      renderSide();
    }
  },
  /** The overview and "this month" follow the real date: when the day changes, everything is recomputed. */
  tick() {
    if (!Store.db) {
      return;
    }
    if (D.today() !== Store.day && !document.querySelector('dialog[open]')) {
      Store.recalc();
      App.render();
    }
    if (!document.hidden) {
      Lock.markActive();
    }
    checkReminders();
  },
};
