/**
 * @file StatusDot (DESIGN_SYSTEM.md §8.7): a small round mark beside a status text (saved, saving, sync). The colour
 * never carries the meaning alone: the text beside it says it.
 */
import { h } from '../dom.js';
import { assertVariant } from './assert.js';

/** A dot's tones. */
export const DOT_TONES = Object.freeze(['good', 'warn', 'bad']);

/**
 * A status dot.
 * @param {{ tone?: 'good'|'warn'|'bad', label?: string }} props `label` is read aloud when no
 *   text beside the dot says it.
 * @returns {HTMLElement}
 */
export function StatusDot({ tone = 'good', label }) {
  assertVariant('StatusDot', 'tone', tone, DOT_TONES);
  return (
    <i
      class="rw-dot"
      data-tone={tone === 'good' ? null : tone}
      role={label ? 'img' : null}
      aria-label={label}
      aria-hidden={label ? null : 'true'}
    />
  );
}
