/**
 * @file Stack (DESIGN_SYSTEM.md §7.2): children under each other, a spacing step apart.
 */
import { h } from '../dom.js';
import { GAPS, assertVariant } from './assert.js';

/** How children line up across a Stack. */
export const STACK_ALIGN = Object.freeze(['stretch', 'start', 'center', 'end']);

/**
 * Children under each other.
 * @param {{ gap?: number|'half', align?: string, children?: Array<Node> }} props `gap` is a spacing step (3: 12px).
 * @returns {HTMLDivElement}
 */
export function Stack({ gap = 3, align = 'stretch', children }) {
  assertVariant('Stack', 'gap', gap, GAPS);
  assertVariant('Stack', 'align', align, STACK_ALIGN);
  return (
    <div class="rw-stack" data-gap={gap} data-align={align === 'stretch' ? null : align}>
      {children}
    </div>
  );
}
