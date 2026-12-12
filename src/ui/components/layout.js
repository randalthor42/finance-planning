/**
 * @file Page building blocks: page, card, row, tile, chip, bar, segmented control, empty state.
 */
import { money } from '../../core/format.js';
import { $t } from '../../core/i18n.js';
import { btnClass, ibtn } from './button.js';
import { designGrid, designToggle } from './designGrid.js';
import { ctxMenu } from './popover.js';
import { h } from '../dom.js';
import { remove } from '../helpers.js';
import { icon } from '../icons.js';
import { UI } from '../state.js';
import { Amount } from '../ds/Amount.jsx';
import { Card } from '../ds/Card.jsx';
import { EmptyState } from '../ds/EmptyState.jsx';
import { Tile } from '../ds/KpiTile.jsx';
import { Chip } from '../ds/Chip.jsx';
import { Page } from '../ds/Page.jsx';
import { ProgressBar, ProgressRow } from '../ds/Progress.jsx';
import { Row } from '../ds/Row.jsx';
import { Segmented } from '../ds/Segmented.jsx';

/* --- 6.8 shared view pieces --- */
/**
 * A page: its head (title, subtitle, buttons) and then its parts. Delegates to Page (ui/ds/Page.jsx); views move to
 * `<Page>` itself as they move to JSX (Phase 7).
 * @param {string} title
 * @param {?string} sub The subtitle, or nothing.
 * @param {*} acts Buttons at the top right.
 * @param {...*} body The page's parts, in reading order.
 * @returns {Array<Node>}
 */
export const page = (title, sub, acts, ...body) => h(Page, { title, subtitle: sub, actions: acts }, ...body);
/**
 * A page whose parts are tabs (Settings, Tools, Forecast): `tabs` (components/tabRow.js) belongs to the head, under
 * the title. On a phone it comes before the buttons, which act on the tab that is chosen (features.css). Delegates to
 * Page (ui/ds/Page.jsx).
 * @param {string} title
 * @param {?string} sub
 * @param {*} acts
 * @param {Node} tabs The tab row.
 * @param {...*} body
 * @returns {Array<Node>}
 */
export const tabbedPage = (title, sub, acts, tabs, ...body) =>
  h(Page, { title, subtitle: sub, actions: acts, tabs }, ...body);
/**
 * A page whose cards can be arranged: the usual head with a "Design mode" checkbox beside `acts`, and the cards on a
 * grid of 12 columns. `key` names the page for its saved layout; `cards` are GridCard objects (see designGrid.js):
 * { id, title, el, w, h }, in their default order. `options` go to designGrid (layoutKey, ordered, note), and
 * `options.before` (a search bar, say) is shown between the head and the cards.
 */
export const designPage = (key, title, sub, acts, cards, options = {}) =>
  page(title, sub, [acts, designToggle(key)], options.before, designGrid(key, cards, options));
/**
 * A card, through Card (ui/ds/Card.jsx).
 * @param {string} [title] Without one, the card has no head.
 * @param {string|Node} [sub] The subtitle.
 * @param {Node|Array<Node>} [right] Actions in the head.
 * @param {...Node} body
 * @returns {HTMLElement}
 */
export const card = (title, sub, right, ...body) => h(Card, { title, subtitle: sub, actions: right }, ...body);

/**
 * An empty state, through EmptyState (ui/ds/EmptyState.jsx).
 * @param {string} title
 * @param {string|Node} [text]
 * @param {string} [label] The button's label; with `fn`, a primary button with a plus.
 * @param {function(MouseEvent): void} [fn]
 * @returns {HTMLDivElement}
 */
export const empty = (title, text, label, fn) =>
  h(EmptyState, { title, text, action: label ? { label, onClick: fn } : null });
export const amt = (n, plain) => h(Amount, plain ? { value: n } : { value: n, format: 'signed', tone: 'auto' });

/** The old tone names of chips and bars, and the tone each is now (`over` is a budget gone past its amount). */
const TONES = { good: 'good', bad: 'bad', warn: 'warn', acc: 'accent', over: 'bad' };

/**
 * Reads an old class string (`'acc'`, `'warn qpick'`) as a tone and the classes left for the page.
 * @param {string} [className]
 * @returns {{ tone?: string, class?: string }}
 */
export function toneProps(className) {
  const props = {};
  const rest = [];
  for (const word of String(className || '').split(/\s+/)) {
    if (TONES[word]) {
      props.tone = TONES[word];
    } else if (word && word !== 'chip' && word !== 'bar') {
      rest.push(word);
    }
  }
  if (rest.length) {
    props.class = rest.join(' ');
  }
  return props;
}

/**
 * The class and tone of a chip still built with `h(…)` (a filter chip that is a button with its own children).
 * @param {string} [className] Old classes: a tone (`good`, `bad`, `warn`, `acc`, `over`) and any page class.
 * @returns {{ class: string, 'data-tone'?: string }}
 */
export function chipClass(className) {
  const props = toneProps(className);
  return { class: props.class ? `rw-chip ${props.class}` : 'rw-chip', 'data-tone': props.tone || null };
}

/** The tones a note takes, by their old class names. */
const NOTE_TONES = new Set(['info', 'good', 'warn', 'bad']);

/**
 * The class and tone of a note still built with `h(…)` (one with its own icon and body).
 * @param {string} [className] Old classes: a tone (`info`, `good`, `warn`, `bad`) and any page class.
 * @returns {{ class: string, 'data-tone'?: string }}
 */
export function noteClass(className) {
  const rest = [];
  let tone = null;
  for (const word of String(className || '').split(/\s+/)) {
    if (NOTE_TONES.has(word)) {
      tone = word;
    } else if (word && word !== 'note') {
      rest.push(word);
    }
  }
  return { class: rest.length ? `rw-note ${rest.join(' ')}` : 'rw-note', 'data-tone': tone };
}

/**
 * A chip, through Chip (ui/ds/Chip.jsx).
 * @param {string} text
 * @param {string} [tone] An old tone name, or a class.
 * @returns {HTMLSpanElement}
 */
export const chip = (text, tone) => h(Chip, { text, ...toneProps(tone) });
/**
 * A small figure inside a card, through Tile (ui/ds/KpiTile.jsx).
 * @param {string} l The label.
 * @param {string} v The figure.
 * @param {string} [className] An old tone class (`good`, `bad`, `warn`, `muted`).
 * @param {string} [s] The line under it.
 * @returns {HTMLDivElement}
 */
export const tile = (l, v, className, s) => h(Tile, { label: l, value: v, sub: s, tone: figureTone(className) });

/**
 * The tone of a figure from an old class name.
 * @param {string} [className] `good`, `bad`, `warn`, `muted`, or nothing.
 * @returns {'none'|'good'|'bad'|'warn'|'muted'}
 */
export function figureTone(className) {
  const word = String(className || '').trim();
  return ['good', 'bad', 'warn', 'muted'].includes(word) ? word : 'none';
}
/**
 * A progress bar, through ProgressBar (ui/ds/Progress.jsx).
 * @param {number} pct How full, in percent.
 * @param {string} [className] An old tone (`good`, `warn`, `over`) or a class.
 * @returns {HTMLDivElement}
 */
export const bar = (pct, className) => h(ProgressBar, { value: pct, ...toneProps(className) });

/**
 * A name and a figure over a bar, through ProgressRow (ui/ds/Progress.jsx).
 * @param {string|Node} name
 * @param {string|Node} right
 * @param {number} pct
 * @param {string} [className] The bar's old tone.
 * @param {function(MouseEvent): void} [onclick] Makes the row clickable.
 * @returns {HTMLDivElement}
 */
export const prow = (name, right, pct, className, onclick) =>
  h(ProgressRow, { name, right, value: pct, onClick: onclick, ...toneProps(className) });
/**
 * A segmented control, through Segmented (ui/ds/Segmented.jsx).
 * @param {Array<[*, string]>} opts Pairs of value and label.
 * @param {*} current The chosen value.
 * @param {function(*): void} fn Called with the value picked.
 * @returns {HTMLDivElement}
 */
export const segc = (opts, current, fn) =>
  h(Segmented, { options: opts.map(([value, label]) => ({ value, label })), value: current, onChange: fn });
/**
 * One line of a list, through Row (ui/ds/Row.jsx). With `onclick`, the title is a real button stretched over the row;
 * with `menu` or `del`, a right click opens the row's actions.
 * @param {{ title: string|Node, desc?: string|Node, right?: Node, onclick?: function(MouseEvent): void, cls?: string,
 *   left?: Node, chips?: Node|Array<Node>, extra?: Node, del?: function(): void, menu?: Array }} options The old
 *   option names: `desc` is the detail line, `right` what ends the row, `left` what leads it, `cls` the page's state
 *   words (`done`, `off`, `wrap`).
 * @returns {HTMLDivElement}
 */
export function row({ title, desc: description, right, onclick, cls: className, left, chips, extra, del, menu }) {
  const element = h(Row, {
    title,
    detail: description,
    leading: left,
    chips,
    trailing: right,
    extra,
    onOpen: onclick,
    onDelete: del,
    class: String(className || '').trim() || null,
  });
  if (menu || del) {
    element.addEventListener('contextmenu', e =>
      ctxMenu(e, [onclick ? [$t('Edit'), onclick] : null, ...(menu || []), del ? [$t('Delete'), del, 'danger'] : null]),
    );
  }
  return element;
}
export const mono = name => {
  let hue = 0;
  for (const ch of name) {
    hue = (hue * 31 + ch.codePointAt(0)) % 360;
  }
  return h('span', {
    class: 'mono',
    style: `--mono-hue:${hue}`,
    'aria-hidden': 'true',
    text: (name.trim()[0] || '?').toUpperCase(),
  });
};
/** A ⋯ button that opens a menu of [label, action, class] items (Edit, Delete…), keeping card headers to one line. */
export const moreMenu = items =>
  h(
    'button',
    {
      type: 'button',
      ...btnClass('icon ghost sm'),
      'aria-label': $t('More actions'),
      title: $t('More actions'),
      'aria-haspopup': 'menu',
      onclick: event => ctxMenu(event, items),
    },
    icon('more'),
  );
export const cardDel = (list, id) => ibtn($t('Delete'), () => remove(list, id), 'ghost sm', 'trash');
export const keep = (key, summary, build) => {
  const d = h('details', { class: 'more', open: UI.open.has(key) }, h('summary', { text: summary }));
  const fill = () => {
    if (d.open && d.children.length === 1) {
      d.append(build());
    }
  };
  d.addEventListener('toggle', () => {
    d.open ? UI.open.add(key) : UI.open.delete(key);
    fill();
  });
  fill();
  return d;
};
export const budgetText = b =>
  b.reserve === false
    ? // a tracked budget sets nothing aside: its amount is only a line to stay under
      $t('{0} spent of {1} tracked · ', money(b.spent), money(b.planned)) +
      (b.left >= 0 ? $t('{0} under', money(b.left)) : $t('{0} over', money(-b.left)))
    : $t('{0} spent of {1} · ', money(b.spent), money(b.planned)) +
      (b.left >= 0 ? $t('{0} left', money(b.left)) : $t('{0} over', money(-b.left)));
