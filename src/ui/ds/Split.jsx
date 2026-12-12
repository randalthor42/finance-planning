/**
 * @file Split (DESIGN_SYSTEM.md §7.2): a wide part beside a narrow one, stacked when there is not room for both
 * (about 40rem with the default side), wherever the Split is: on a phone or in a narrow card alike.
 */
import { h } from '../dom.js';
import { GAPS, assertVariant } from './assert.js';

/** Which child is the narrow side. */
export const SPLIT_SIDES = Object.freeze(['end', 'start']);

/**
 * Two children, a wide one and a narrow one.
 * @param {{ side?: 'end'|'start', sideWidth?: string, sideFirst?: boolean, gap?: number|'half',
 *   children?: Array<Node> }} props `side` says which child is narrow (the last by default); `sideWidth` its width
 *   beside the other (a CSS length, 20rem by default); `sideFirst` puts it on top when stacked.
 * @throws {Error} In development and test builds, when it does not have exactly two children.
 * @returns {HTMLDivElement}
 */
export function Split({ side = 'end', sideWidth, sideFirst = false, gap = 4, children = [] }) {
  assertVariant('Split', 'side', side, SPLIT_SIDES);
  assertVariant('Split', 'gap', gap, GAPS);
  assertVariant('Split', 'children (count)', children.length, [2]);
  return (
    <div
      class="rw-split"
      data-side={side}
      data-gap={gap}
      data-side-first={sideFirst ? 'true' : null}
      style={sideWidth ? `--split-side: ${sideWidth}` : null}
    >
      {children}
    </div>
  );
}
