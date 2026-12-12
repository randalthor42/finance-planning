/**
 * @file Field (DESIGN_SYSTEM.md §8.15): a control with its label above, a hint and an error under it. The label
 * wraps the control, so a click on it reaches the control and the control is named by it.
 */
import { uid } from '../../core/util.js';
import { h } from '../dom.js';
import { assertVariant } from './assert.js';

/** How wide a field is in a two-column form: the whole row, or half (it stacks on narrow screens). */
export const FIELD_SPANS = Object.freeze(['full', 'half']);

/**
 * A field.
 * @param {{ label?: string|Node|Array<Node|string>, hint?: string, error?: string, span?: 'full'|'half',
 *   group?: boolean, class?: string, attrs?: Object, children?: Array<Node> }} props The control is the child (more
 *   than one when a field holds a control and its list). `group` makes the field a `div` instead of a `label`, for a
 *   control that is itself several controls (Segmented, MonthPicker, a Switch). The hint is linked to the control
 *   with `aria-describedby`.
 * @returns {HTMLLabelElement|HTMLDivElement}
 */
export function Field({ label, hint, error, span = 'full', group = false, class: extra, attrs, children }) {
  assertVariant('Field', 'span', span, FIELD_SPANS);
  const hintId = hint ? 'h' + uid() : null;
  const errorId = error ? 'e' + uid() : null;
  const control = children.find(child => child && /^(INPUT|SELECT|TEXTAREA)$/.test(child.tagName));
  const describedBy = [hintId, errorId].filter(Boolean).join(' ');
  if (control && describedBy) {
    control.setAttribute('aria-describedby', describedBy);
  }
  if (control && error) {
    control.setAttribute('aria-invalid', 'true');
  }
  const Tag = group ? 'div' : 'label';
  return (
    <Tag {...attrs} class={extra ? `rw-field ${extra}` : 'rw-field'} data-span={span === 'half' ? 'half' : null}>
      {label == null ? null : <span class="rw-field__label">{label}</span>}
      {children}
      {hint ? (
        <span class="rw-field__hint" id={hintId}>
          {hint}
        </span>
      ) : null}
      {error ? (
        <span class="rw-field__error" id={errorId}>
          {error}
        </span>
      ) : null}
    </Tag>
  );
}
