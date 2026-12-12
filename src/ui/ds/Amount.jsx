/**
 * @file Amount (DESIGN_SYSTEM.md §8.5): money on screen, formatted by core/format.js, in tabular digits, never
 * wrapped. Views never format money themselves.
 */
import { money, signed } from '../../core/format.js';
import { h } from '../dom.js';
import { assertVariant } from './assert.js';

/** How the number is written: `plain` (1,250.00) or `signed` (+1,250.00, −80.00). */
export const AMOUNT_FORMATS = Object.freeze(['plain', 'signed']);
/** Whether the sign colours it: `auto` writes money coming in (above zero) in the good colour; `none` never colours. */
export const AMOUNT_TONES = Object.freeze(['auto', 'none']);

/**
 * An amount of money.
 * @param {{ value: number, format?: 'plain'|'signed', tone?: 'auto'|'none', class?: string }} props `tone: 'auto'`
 *   only where the sign means something (a month's net, what came in); a minus already says "out", so a negative
 *   amount keeps the text colour.
 * @returns {HTMLSpanElement}
 */
export function Amount({ value, format = 'plain', tone = 'none', class: extra }) {
  assertVariant('Amount', 'format', format, AMOUNT_FORMATS);
  assertVariant('Amount', 'tone', tone, AMOUNT_TONES);
  const text = format === 'signed' ? signed(value) : money(value);
  const good = tone === 'auto' && value > 0;
  return (
    <span class={extra ? `rw-amount ${extra}` : 'rw-amount'} data-tone={good ? 'good' : null}>
      {text}
    </span>
  );
}
