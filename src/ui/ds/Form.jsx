/**
 * @file Form and FormSection (DESIGN_SYSTEM.md §8.16): fields on a grid of two columns (one where the form says so),
 * an uppercase title with a hairline above it that divides a long form, and the error line a form shows when it
 * cannot be saved. formModal (components/form.js) builds windows from field descriptions with these.
 */
import { h } from '../dom.js';
import { assertVariant } from './assert.js';

/** How many columns a form's fields take. */
export const FORM_COLUMNS = Object.freeze([1, 2]);

/**
 * A form.
 * @param {{ columns?: 1|2, as?: 'form'|'div', attrs?: Object, class?: string, children?: Array<Node> }} props `as`
 *   is `div` for a group of fields inside another form; a real form is not validated by the browser (novalidate):
 *   its own checks say what is wrong in words.
 * @returns {HTMLElement}
 */
export function Form({ columns = 2, as = 'form', attrs, class: extra, children }) {
  assertVariant('Form', 'columns', columns, FORM_COLUMNS);
  return h(
    as,
    {
      ...attrs,
      class: extra ? `rw-form ${extra}` : 'rw-form',
      'data-columns': columns === 2 ? null : String(columns),
      novalidate: as === 'form' ? true : null,
    },
    children,
  );
}

/**
 * The title of a part of a long form.
 * @param {{ title: string, attrs?: Object }} props
 * @returns {HTMLDivElement}
 */
export function FormSection({ title, attrs }) {
  return (
    <div {...attrs} class="rw-form__section">
      {title}
    </div>
  );
}

/**
 * The line that says why a form cannot be saved; hidden while it is empty.
 * @returns {HTMLDivElement}
 */
export function FormError() {
  return <div class="rw-form__error" role="alert" />;
}
