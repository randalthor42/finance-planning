/**
 * @file SortableList (DESIGN_SYSTEM.md §8.32): rows that are put in order by dragging their grip, with a mouse, a
 * finger or a pen (pointer events), or with the arrow keys on the grip. The dragged row follows the pointer; the
 * others make room by really moving in the page, so what is seen is the order that will be saved.
 */
import { $t } from '../../core/i18n.js';
import { h } from '../dom.js';
import { Icon } from './Icon.jsx';

/**
 * The handle a row is dragged by. A click on it does nothing else (it does not open the row).
 * @returns {HTMLButtonElement}
 */
export function Grip() {
  return (
    <button
      type="button"
      class="rw-grip"
      aria-label={$t('Drag to reorder, or use the arrow keys')}
      title={$t('Drag to reorder')}
      onclick={event => event.stopPropagation()}
    >
      <Icon name="grip" />
    </button>
  );
}

/**
 * Starts dragging the row under a pointer that went down on a grip, and calls `onMove` when it is let go elsewhere.
 * @param {PointerEvent} event
 * @param {HTMLElement} box
 * @param {string} selector What a row is (`.srow`).
 * @param {function(number, number): void} onMove Gets the row's place before and after.
 * @returns {void}
 */
function startDrag(event, box, selector, onMove) {
  const handle = event.target.closest('.rw-grip');
  if (!handle || !box.contains(handle)) {
    return;
  }
  const row = handle.closest(selector);
  if (!row) {
    return;
  }
  const parent = row.parentNode;
  const all = () => [...parent.children].filter(child => child.matches(selector));
  const from = all().indexOf(row);
  const grab = event.clientY - row.getBoundingClientRect().top;
  event.preventDefault();
  row.setAttribute('data-dragging', 'true');
  const move = moveEvent => {
    const others = all().filter(other => other !== row);
    let before = null;
    for (const other of others) {
      const rect = other.getBoundingClientRect();
      if (moveEvent.clientY < rect.top + rect.height / 2) {
        before = other;
        break;
      }
    }
    if (before !== row.nextElementSibling || (before === null && parent.lastElementChild !== row)) {
      if (before) {
        parent.insertBefore(row, before);
      } else if (others.length) {
        others[others.length - 1].after(row);
      }
    }
    row.style.transform = '';
    row.style.transform = `translateY(${moveEvent.clientY - grab - row.getBoundingClientRect().top}px)`;
  };
  const up = () => {
    document.removeEventListener('pointermove', move);
    document.removeEventListener('pointerup', up);
    document.removeEventListener('pointercancel', up);
    row.style.transform = '';
    row.removeAttribute('data-dragging');
    const to = all().indexOf(row);
    if (to !== from) {
      onMove(from, to);
    }
  };
  document.addEventListener('pointermove', move);
  document.addEventListener('pointerup', up);
  document.addEventListener('pointercancel', up);
}

/**
 * Moves the row of a focused grip one place up or down with the arrow keys, and keeps the focus on its grip after
 * the page is drawn again.
 * @param {KeyboardEvent} event
 * @param {HTMLElement} box
 * @param {string} selector
 * @param {function(number, number): void} onMove
 * @param {string} key The list's name (data-sort), to find the list again once it is drawn anew.
 * @returns {void}
 */
function keyMove(event, box, selector, onMove, key) {
  const handle = event.target.closest && event.target.closest('.rw-grip');
  if (!handle || (event.key !== 'ArrowUp' && event.key !== 'ArrowDown')) {
    return;
  }
  event.preventDefault();
  event.stopPropagation();
  const rows = [...box.querySelectorAll(selector)];
  const from = rows.indexOf(handle.closest(selector));
  const to = from + (event.key === 'ArrowUp' ? -1 : 1);
  if (to < 0 || to >= rows.length) {
    return;
  }
  onMove(from, to);
  const again = box.isConnected ? box : document.querySelector(`[data-sort="${key}"]`);
  const moved = again && again.querySelectorAll(selector)[to];
  const nextHandle = moved && moved.querySelector('.rw-grip');
  if (nextHandle) {
    nextHandle.focus();
  }
}

/**
 * Makes the rows inside `box` sortable by their grips.
 * @param {HTMLElement} box What holds the rows.
 * @param {string} selector What a row is (`.srow`).
 * @param {function(number, number): void} onMove Gets the row's place before and after; it saves the new order.
 * @param {string} [key] The list's name, written as data-sort.
 * @returns {HTMLElement} The box.
 */
export function sortable(box, selector, onMove, key) {
  box.dataset.sort = key || '';
  box.addEventListener('pointerdown', event => startDrag(event, box, selector, onMove));
  box.addEventListener('keydown', event => keyMove(event, box, selector, onMove, key));
  return box;
}

/**
 * A list whose rows are sortable.
 * @param {{ name: string, selector: string, onMove: function(number, number): void, class?: string,
 *   children?: Array<Node> }} props `name` identifies the list (data-sort); `selector` is what a row is.
 * @returns {HTMLDivElement}
 */
export function SortableList({ name, selector, onMove, class: extra, children }) {
  return sortable(<div class={extra ? `rw-sortable ${extra}` : 'rw-sortable'}>{children}</div>, selector, onMove, name);
}

/**
 * Moves one entry of an array to another place, in place.
 * @param {Array<*>} list
 * @param {number} from
 * @param {number} to
 * @returns {void}
 */
export function moveIn(list, from, to) {
  list.splice(to, 0, list.splice(from, 1)[0]);
}
