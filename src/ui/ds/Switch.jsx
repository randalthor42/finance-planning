/**
 * @file Switch (DESIGN_SYSTEM.md §8.8): a setting that applies at once ("In plan", "Autosave"), a pill with a sliding
 * knob over a real checkbox announced as a switch.
 */
import { h } from '../dom.js';

/**
 * A switch.
 * @param {{ label?: string, checked?: boolean, onChange?: function(boolean, HTMLInputElement): void,
 *   disabled?: boolean, input?: HTMLInputElement, title?: string, ariaLabel?: string, attrs?: Object, class?: string,
 *   children?: Array<Node|string> }} props `label` is the visible text beside it; without one, `ariaLabel` names it.
 *   `input` lets a caller that keeps its own checkbox (and its listeners) show it as a switch; otherwise one is made
 *   from `checked`, `disabled` and `onChange`.
 * @returns {HTMLLabelElement}
 */
export function Switch({ label, checked, onChange, disabled, input, title, ariaLabel, attrs, class: extra, children }) {
  const box =
    input ||
    h('input', {
      type: 'checkbox',
      checked: Boolean(checked),
      disabled,
      'aria-label': ariaLabel,
      onchange: onChange ? event => onChange(event.target.checked, event.target) : null,
    });
  box.setAttribute('role', 'switch');
  return (
    <label {...attrs} class={extra ? `rw-switch ${extra}` : 'rw-switch'} title={title}>
      {box}
      {label ? <span>{label}</span> : null}
      {children}
    </label>
  );
}
