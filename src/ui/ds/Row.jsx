/**
 * @file Row and List (DESIGN_SYSTEM.md §8.19, §8.20): one line per thing (a bill, a payment, a setting), with what
 * leads it, its title and chips, a detail line, what ends it (an amount, buttons) and, when it opens something, a real
 * button stretched over the row.
 */
import { $t } from '../../core/i18n.js';
import { h } from '../dom.js';
import { Icon } from './Icon.jsx';

/**
 * A row.
 * @param {{ title: string|Node, detail?: string|Node, leading?: Node, chips?: Node|Array<Node>, trailing?: Node,
 *   extra?: Node, onOpen?: function(MouseEvent): void, onDelete?: function(): void, class?: string,
 *   attrs?: Object }} props `onOpen` makes the title a button whose click area covers the row (Tab reaches it; the
 *   controls inside stay separate, which a row that is itself a button would hide); Delete on it calls `onDelete`.
 *   `onDelete` adds the delete button. `class` carries a page's state words (`done`, `off`, `wrap`).
 * @returns {HTMLDivElement}
 */
export function Row({ title, detail, leading, chips, trailing, extra, onOpen, onDelete, class: extra2, attrs }) {
  const go = onOpen ? (
    <button
      type="button"
      class="row-go"
      onclick={onOpen}
      onkeydown={event => {
        if (event.key === 'Delete' && onDelete) {
          event.preventDefault();
          onDelete();
        }
      }}
    >
      {title}
    </button>
  ) : (
    title
  );
  const names = ['rw-row', onOpen ? 'click' : null, extra2 || null].filter(Boolean).join(' ');
  return (
    <div {...attrs} class={names}>
      {leading}
      <div class="rw-row__body">
        <div class="rw-row__title">
          {go} {chips}
        </div>
        {detail ? <div class="rw-row__detail">{detail}</div> : null}
        {extra}
      </div>
      {trailing}
      {onDelete ? (
        <button
          type="button"
          class="rw-row__delete"
          aria-label={$t('Delete {0}', typeof title === 'string' ? title : '')}
          title={$t('Delete')}
          onclick={event => {
            event.stopPropagation();
            onDelete();
          }}
        >
          <Icon name="trash" />
        </button>
      ) : null}
    </div>
  );
}

/**
 * Rows under each other, a hairline between them.
 * @param {{ class?: string, attrs?: Object, children?: Array<Node> }} props
 * @returns {HTMLDivElement}
 */
export function List({ class: extra, attrs, children }) {
  return (
    <div {...attrs} class={extra ? `rw-list ${extra}` : 'rw-list'}>
      {children}
    </div>
  );
}
