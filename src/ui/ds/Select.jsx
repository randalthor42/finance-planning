/**
 * @file Select (DESIGN_SYSTEM.md §8.13): the browser's own drop-down (best on phones), in the input's look.
 */
import { h } from '../dom.js';

/**
 * A drop-down.
 * @param {{ options: Array<{ value: *, label: string }>, value?: *, onChange?: function(string, HTMLSelectElement): void,
 *   label?: string, disabled?: boolean, attrs?: Object, class?: string }} props Values are compared and given back as
 *   text. `label` names it when no Field does.
 * @returns {HTMLSelectElement}
 */
export function Select({ options, value, onChange, label, disabled, attrs, class: extra }) {
  const select = (
    <select
      {...attrs}
      class={extra ? `rw-input ${extra}` : 'rw-input'}
      aria-label={label}
      disabled={disabled}
      onchange={onChange ? event => onChange(event.target.value, event.target) : null}
    >
      {options.map(option => (
        <option value={String(option.value)}>{option.label}</option>
      ))}
    </select>
  );
  if (value != null) {
    select.value = String(value);
  }
  return select;
}
