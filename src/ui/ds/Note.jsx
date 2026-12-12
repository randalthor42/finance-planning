/**
 * @file Note (DESIGN_SYSTEM.md §8.22): an inline message in a card or a form, with an icon in its tone.
 */
import { h } from '../dom.js';
import { assertVariant } from './assert.js';
import { Icon } from './Icon.jsx';

/** A note's tones: `neutral` and `info` (recessed; info has an accent icon), good, warn and bad (soft fill). */
export const NOTE_TONES = Object.freeze(['neutral', 'info', 'good', 'warn', 'bad']);

/**
 * A note.
 * @param {{ tone?: 'neutral'|'info'|'good'|'warn'|'bad', icon?: string, text?: string, actions?: Node|Array<Node>,
 *   class?: string, children?: Array<Node|string> }} props `text` (or the children) is the message; `actions` are
 *   buttons after it.
 * @returns {HTMLDivElement}
 */
export function Note({ tone = 'info', icon, text, actions, class: extra, children }) {
  assertVariant('Note', 'tone', tone, NOTE_TONES);
  return (
    <div class={extra ? `rw-note ${extra}` : 'rw-note'} data-tone={tone === 'neutral' ? null : tone}>
      {icon ? <Icon name={icon} /> : null}
      <div class="rw-note__body">
        {text}
        {children}
      </div>
      {actions}
    </div>
  );
}
