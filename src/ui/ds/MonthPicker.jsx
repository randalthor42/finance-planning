/**
 * @file MonthPicker (DESIGN_SYSTEM.md §8.14): a field-like button that shows a month (or a day) and opens a picker:
 * a year of months, or a month of days, in a pop-up (components/pickers.js).
 */
import { D, M } from '../../core/dates.js';
import { $t } from '../../core/i18n.js';
import { POP, closePop } from '../components/popover.js';
import { dayPop, monthPop } from '../components/pickers.js';
import { h } from '../dom.js';
import { assertVariant } from './assert.js';
import { Icon } from './Icon.jsx';

/** A picker's sizes: `md` (a form field) and `sm` (a page head or a trip line). */
export const PICKER_SIZES = Object.freeze(['md', 'sm']);

/**
 * The text a picker shows for a value.
 * @param {string|null} value `YYYY-MM` or `YYYY-MM-DD`.
 * @param {boolean} day Whether it holds a day.
 * @param {string} [empty] The text for no value.
 * @returns {string}
 */
function pickerText(value, day, empty) {
  if (!value) {
    return empty || (day ? $t('Pick a day') : $t('Pick a month'));
  }
  if (day) {
    return D.label(D.parse(value), { weekday: 'short', year: 'numeric' });
  }
  return M.label(M.parse(value), true);
}

/**
 * A month or day picker. The element has `setValue(v)` to show a value set from outside.
 * @param {{ value?: string|null, onChange: function(string|null): void, empty?: string, size?: 'md'|'sm',
 *   day?: boolean, min?: string|function(): string }} props `empty` names "no value" and lets the person clear it;
 *   `min` is the first day that may be picked (a function when it follows another field).
 * @returns {HTMLButtonElement & { setValue: function(string|null): void }}
 */
export function MonthPicker({ value, onChange, empty, size = 'md', day = false, min }) {
  assertVariant('MonthPicker', 'size', size, PICKER_SIZES);
  const text = <span />;
  const button = (
    <button type="button" class="rw-monthpicker" data-size={size === 'md' ? null : size} aria-haspopup="dialog">
      {text}
      <Icon name="calendar" />
    </button>
  );
  let current = value || null;
  const set = next => {
    current = next;
    text.textContent = pickerText(next, day, empty);
    button.toggleAttribute('data-unset', !next);
  };
  set(current);
  button.setValue = set;
  button.addEventListener('click', () => {
    if (POP && POP.anchor === button) {
      closePop();
      return;
    }
    const open = day ? dayPop : monthPop;
    open(
      button,
      current,
      empty,
      next => {
        set(next);
        onChange(next);
      },
      typeof min === 'function' ? min() : min,
    );
  });
  return button;
}
