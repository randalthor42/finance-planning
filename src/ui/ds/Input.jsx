/**
 * @file Text inputs (DESIGN_SYSTEM.md §8.11): TextInput, PasswordInput, NumberInput, TextArea, TimeInput. Days and
 * months are picked with MonthPicker.
 * One look for every field: surface fill, strong border, 16px text on touch screens (a11y.css), the focus ring. A
 * label comes from Field, never from the placeholder.
 */
import { h } from '../dom.js';

/**
 * The class of an input, with a page's own class after it.
 * @param {string} [extra]
 * @param {boolean} [numeric] Tabular digits (`.num`), for amounts, numbers and times.
 * @returns {string}
 */
function inputClass(extra, numeric) {
  const base = numeric ? 'rw-input num' : 'rw-input';
  return extra ? `${base} ${extra}` : base;
}

/**
 * Listeners for `onInput` and `onChange`: each gets the field's value and the field.
 * @param {{ onInput?: function(string, HTMLInputElement): void, onChange?: function(string, HTMLInputElement): void }} props
 * @returns {{ oninput?: function(Event): void, onchange?: function(Event): void }}
 */
function listeners({ onInput, onChange }) {
  return {
    oninput: onInput ? event => onInput(event.target.value, event.target) : null,
    onchange: onChange ? event => onChange(event.target.value, event.target) : null,
  };
}

/**
 * A one-line text field.
 * @param {{ value?: string, onInput?: function(string, HTMLInputElement): void,
 *   onChange?: function(string, HTMLInputElement): void, placeholder?: string, type?: 'text'|'search'|'email',
 *   invalid?: boolean, disabled?: boolean, autocomplete?: string, inputmode?: string, maxlength?: number,
 *   attrs?: Object, class?: string }} props
 * @returns {HTMLInputElement}
 */
export function TextInput({
  value,
  placeholder,
  type = 'text',
  invalid,
  disabled,
  autocomplete,
  inputmode,
  maxlength,
  attrs,
  class: extra,
  ...rest
}) {
  return (
    <input
      {...attrs}
      {...listeners(rest)}
      class={inputClass(extra)}
      type={type}
      value={value ?? ''}
      placeholder={placeholder}
      aria-invalid={invalid ? 'true' : null}
      disabled={disabled}
      autocomplete={autocomplete}
      inputmode={inputmode}
      maxlength={maxlength}
    />
  );
}

/**
 * A password or PIN field.
 * @param {Object} props As TextInput; `autocomplete` defaults to `new-password`.
 * @returns {HTMLInputElement}
 */
export function PasswordInput({ autocomplete = 'new-password', ...props }) {
  return <TextInput {...props} type="password" autocomplete={autocomplete} />;
}

/**
 * A number field (the browser's own, with min, max and step).
 * @param {{ value?: number|string, min?: number, max?: number, step?: number|string, placeholder?: string,
 *   onInput?: function(string, HTMLInputElement): void, onChange?: function(string, HTMLInputElement): void,
 *   disabled?: boolean, attrs?: Object, class?: string }} props
 * @returns {HTMLInputElement}
 */
export function NumberInput({ value, min, max, step = 'any', placeholder, disabled, attrs, class: extra, ...rest }) {
  return (
    <input
      {...attrs}
      {...listeners(rest)}
      class={inputClass(extra, true)}
      type="number"
      value={value ?? ''}
      min={min}
      max={max}
      step={step}
      placeholder={placeholder}
      disabled={disabled}
    />
  );
}

/**
 * A text of several lines.
 * @param {{ value?: string, rows?: number, maxlength?: number, placeholder?: string,
 *   onInput?: function(string, HTMLTextAreaElement): void, attrs?: Object, class?: string }} props
 * @returns {HTMLTextAreaElement}
 */
export function TextArea({ value, rows = 2, maxlength, placeholder, attrs, class: extra, ...rest }) {
  const area = (
    <textarea
      {...attrs}
      {...listeners(rest)}
      class={inputClass(extra)}
      rows={rows}
      maxlength={maxlength}
      placeholder={placeholder}
    />
  );
  area.value = value ?? '';
  return area;
}

/**
 * A time of day (the browser's own picker), `HH:MM`.
 * @param {Object} props As TextInput; `step` is 60 (whole minutes).
 * @returns {HTMLInputElement}
 */
export function TimeInput({ value, step = 60, attrs, class: extra, ...rest }) {
  return (
    <input
      {...attrs}
      {...listeners(rest)}
      class={inputClass(extra, true)}
      type="time"
      value={value ?? ''}
      step={step}
    />
  );
}
