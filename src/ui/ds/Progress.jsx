/**
 * @file ProgressBar and ProgressRow (DESIGN_SYSTEM.md §8.6): how far something has come (a goal saved, a budget
 * spent), as a bar, alone or under a name and a figure.
 */
import { clamp } from '../../core/util.js';
import { h } from '../dom.js';
import { assertVariant } from './assert.js';

/** A bar's tones: `accent` by default; good, warn and bad when the fill means something (on track, close, over). */
export const PROGRESS_TONES = Object.freeze(['accent', 'good', 'warn', 'bad']);

/**
 * A progress bar. Its width is the one style set at run time (allowed: geometry computed by code).
 * @param {{ value: number, max?: number, tone?: 'accent'|'good'|'warn'|'bad', label?: string, min?: number,
 *   class?: string }} props `value` of `max` (100 by default). `min` is the smallest share drawn, in percent, so a
 *   tiny value still shows. With a `label` the bar is a `progressbar` read aloud; without one it is decoration next
 *   to a figure that says the same.
 * @returns {HTMLDivElement}
 */
export function ProgressBar({ value, max = 100, tone = 'accent', label, min = 0, class: extra }) {
  assertVariant('ProgressBar', 'tone', tone, PROGRESS_TONES);
  const percent = clamp(max ? Math.max(min, (value / max) * 100) : 0, 0, 100);
  return (
    <div
      class={extra ? `rw-progress ${extra}` : 'rw-progress'}
      data-tone={tone === 'accent' ? null : tone}
      role={label ? 'progressbar' : null}
      aria-label={label}
      aria-valuenow={label ? String(Math.round(value)) : null}
      aria-valuemin={label ? '0' : null}
      aria-valuemax={label ? String(max) : null}
    >
      <i style={`width:${percent}%`} />
    </div>
  );
}

/**
 * A name and a figure over a progress bar (goal and budget lists).
 * @param {{ name: string|Node, right?: string|Node, value: number, max?: number,
 *   tone?: 'accent'|'good'|'warn'|'bad', onClick?: function(MouseEvent): void, class?: string }} props
 * @returns {HTMLDivElement}
 */
export function ProgressRow({ name, right, value, max, tone, onClick, class: extra }) {
  return (
    <div
      class={extra ? `rw-progress-row ${extra}` : 'rw-progress-row'}
      data-clickable={onClick ? '' : null}
      onclick={onClick}
    >
      <div class="rw-progress-row__top">
        <span>{name}</span>
        <span>{right}</span>
      </div>
      <ProgressBar value={value} max={max} tone={tone} />
    </div>
  );
}
