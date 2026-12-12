/**
 * @file Spacer (DESIGN_SYSTEM.md §7.2): pushes what follows it to the far end of an Inline.
 */
import { h } from '../dom.js';

/**
 * Empty room that grows.
 * @returns {HTMLSpanElement}
 */
export function Spacer() {
  return <span class="rw-spacer" aria-hidden="true" />;
}
