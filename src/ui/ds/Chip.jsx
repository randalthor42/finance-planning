/**
 * @file Chip (DESIGN_SYSTEM.md §8.4): a small status or category label; with an action it is a button.
 */
import { h } from '../dom.js';
import { assertVariant } from './assert.js';
import { Icon } from './Icon.jsx';

/** A chip's tones: `neutral` (recessed, muted text) and the soft fills of good, bad, warn and accent. */
export const CHIP_TONES = Object.freeze(['neutral', 'good', 'bad', 'warn', 'accent']);

/**
 * A chip.
 * @param {{ text?: string, tone?: 'neutral'|'good'|'bad'|'warn'|'accent', icon?: string,
 *   onClick?: function(MouseEvent): void, title?: string, attrs?: Object, class?: string,
 *   children?: Array<Node|string> }} props `text` is already translated. A tone carries a meaning (paid, overdue),
 *   never decoration. With `onClick` the chip is a button.
 * @returns {HTMLSpanElement|HTMLButtonElement}
 */
export function Chip({ text, tone = 'neutral', icon, onClick, title, attrs, class: extra, children }) {
  assertVariant('Chip', 'tone', tone, CHIP_TONES);
  const Tag = onClick ? 'button' : 'span';
  return (
    <Tag
      {...attrs}
      type={onClick ? 'button' : null}
      class={extra ? `rw-chip ${extra}` : 'rw-chip'}
      data-tone={tone === 'neutral' ? null : tone}
      title={title}
      onclick={onClick}
    >
      {icon ? <Icon name={icon} size="sm" /> : null}
      {text}
      {children}
    </Tag>
  );
}
