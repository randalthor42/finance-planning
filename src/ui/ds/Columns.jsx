/**
 * @file Columns (DESIGN_SYSTEM.md §7.2): two or three columns that each fill from the top, so a short card never
 * leaves a hole next to a tall one; one column when there is not room (below about 20rem a column).
 */
import { h } from '../dom.js';
import { GAPS, assertVariant } from './assert.js';

/** How many columns there can be. */
export const COLUMN_COUNTS = Object.freeze([2, 3]);

/**
 * Children in columns, in reading order down each column.
 * @param {{ count?: 2|3, gap?: number|'half', children?: Array<Node> }} props
 * @returns {HTMLDivElement}
 */
export function Columns({ count = 2, gap = 4, children }) {
  assertVariant('Columns', 'count', count, COLUMN_COUNTS);
  assertVariant('Columns', 'gap', gap, GAPS);
  return (
    <div class="rw-columns" data-count={count} data-gap={gap}>
      {children}
    </div>
  );
}
