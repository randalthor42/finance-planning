/**
 * @file Inline (DESIGN_SYSTEM.md §7.2): children side by side, wrapping to the next line when they run out of room
 * (buttons, chips, filters).
 */
import { h } from '../dom.js';
import { GAPS, assertVariant } from './assert.js';

/** Where an Inline puts its children along the line. */
export const INLINE_JUSTIFY = Object.freeze(['start', 'center', 'end', 'between']);
/** How children of different heights line up in an Inline. */
export const INLINE_ALIGN = Object.freeze(['center', 'start', 'end', 'baseline', 'stretch']);

/**
 * Children side by side.
 * @param {{ gap?: number|'half', justify?: string, align?: string, wrap?: boolean, children?: Array<Node> }} props
 *   `wrap: false` keeps them on one line.
 * @returns {HTMLDivElement}
 */
export function Inline({ gap = 2, justify = 'start', align = 'center', wrap = true, children }) {
  assertVariant('Inline', 'gap', gap, GAPS);
  assertVariant('Inline', 'justify', justify, INLINE_JUSTIFY);
  assertVariant('Inline', 'align', align, INLINE_ALIGN);
  return (
    <div
      class="rw-inline"
      data-gap={gap}
      data-justify={justify === 'start' ? null : justify}
      data-align={align === 'center' ? null : align}
      data-wrap={wrap ? null : 'false'}
    >
      {children}
    </div>
  );
}
