/**
 * @file The old money field helper, moneyInp, kept as a thin wrapper around MoneyInput (ui/ds/MoneyInput.jsx).
 */
import { h } from '../dom.js';
import { MoneyInput } from '../ds/MoneyInput.jsx';

/**
 * A money field.
 * @param {{ value?: number|null, onInput: function(number|null): void, neg?: boolean, blank?: boolean, ph?: string,
 *   label?: string, cls?: string }} o The old option names.
 * @returns {HTMLInputElement & { setNum: function(number|null): void }}
 */
export function moneyInp(o) {
  return h(MoneyInput, {
    value: o.value,
    onChange: o.onInput,
    allowNegative: Boolean(o.neg),
    blank: Boolean(o.blank),
    placeholder: o.ph,
    label: o.label,
    class: o.cls,
  });
}
