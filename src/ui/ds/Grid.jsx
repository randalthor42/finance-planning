/**
 * @file Grid (DESIGN_SYSTEM.md §7.2): equal tiles that fill the width, as many to a row as fit.
 */
import { h } from '../dom.js';
import { GAPS, assertVariant } from './assert.js';

/**
 * Equal tiles.
 * @param {{ min?: string, gap?: number|'half', children?: Array<Node> }} props `min` is the narrowest a tile may be
 *   (a CSS length, 9.375rem by default): fewer tiles go to a row when they would be narrower.
 * @returns {HTMLDivElement}
 */
export function Grid({ min, gap = 3, children }) {
  assertVariant('Grid', 'gap', gap, GAPS);
  return (
    <div class="rw-grid" data-gap={gap} style={min ? `--grid-min: ${min}` : null}>
      {children}
    </div>
  );
}
