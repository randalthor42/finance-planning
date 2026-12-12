/**
 * @file ListGroup (DESIGN_SYSTEM.md §8.20): the title over a group of rows, in small capitals, with what it adds up to
 * on the right. A group that folds its rows away is a button with an arrow and a quiet count ("3 of 5 paid") that
 * turns into a settled "all paid" when every line is done.
 */
import { h } from '../dom.js';
import { Icon } from './Icon.jsx';

/**
 * A group title.
 * @param {{ title: string, count?: string, allDone?: boolean, trailing?: Node|string, open?: boolean,
 *   onToggle?: function(MouseEvent): void, attrs?: Object }} props With `onToggle` the title folds its rows away:
 *   `open` says whether they show (aria-expanded). `count` is the quiet text after the title; `allDone` colours it as
 *   finished. `trailing` goes to the right (a total).
 * @returns {HTMLElement}
 */
export function ListGroup({ title, count, allDone = false, trailing, open = true, onToggle, attrs }) {
  if (!onToggle) {
    return (
      <div {...attrs} class="rw-group">
        {title}
        {trailing}
      </div>
    );
  }
  return (
    <button
      {...attrs}
      type="button"
      class="rw-group"
      data-fold={open ? 'open' : 'closed'}
      aria-expanded={String(open)}
      onclick={onToggle}
    >
      <Icon name="right" />
      <span>{title}</span>
      {count ? (
        <span class="rw-group__count" data-all={allDone ? 'true' : null}>
          {count}
        </span>
      ) : null}
      <span class="rw-group__grow" />
      {trailing}
    </button>
  );
}
