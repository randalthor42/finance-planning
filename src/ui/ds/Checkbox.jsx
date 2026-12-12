/**
 * @file Checkbox and Tick (DESIGN_SYSTEM.md §8.9): a box to tick in a list or a form, and the same box as the "paid"
 * tick of a money row, read aloud with what it ticks off.
 */
import { h } from '../dom.js';

/**
 * A checkbox.
 * @param {{ checked?: boolean, onChange?: function(boolean, HTMLInputElement): void, label?: string,
 *   disabled?: boolean, attrs?: Object, class?: string }} props `label` names the box for screen readers (a visible
 *   text next to it goes in the caller's `<label>`).
 * @returns {HTMLInputElement}
 */
export function Checkbox({ checked, onChange, label, disabled, attrs, class: extra }) {
  return (
    <input
      {...attrs}
      type="checkbox"
      class={extra ? `rw-checkbox ${extra}` : 'rw-checkbox'}
      checked={Boolean(checked)}
      disabled={disabled}
      aria-label={label}
      onchange={onChange ? event => onChange(event.target.checked, event.target) : null}
    />
  );
}

/**
 * The "paid" tick of a money row.
 * @param {{ checked?: boolean, onChange?: function(boolean, HTMLInputElement): void, label: string,
 *   attrs?: Object }} props `label` says what it ticks off ("Mark Rent as paid").
 * @returns {HTMLInputElement}
 */
export function Tick(props) {
  return <Checkbox {...props} />;
}
