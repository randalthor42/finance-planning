/**
 * @file The old button helpers, btn (text, optional icon) and ibtn (icon only, with an accessible label), kept as thin
 * wrappers around the design system's Button and IconButton (DESIGN_SYSTEM.md §8.2, §8.3) so their calls keep working.
 */
import { h } from '../dom.js';
import { Button, IconButton } from '../ds/Button.jsx';

/**
 * Reads an old class string (`'primary sm'`, `'sm danger ghost'`) as Button props; the words that are not a variant
 * or a size stay a class, for the page's own rules.
 * @param {string} [className] The old space-separated classes.
 * @returns {{ variant?: 'default'|'primary'|'ghost', size?: 'md'|'sm', danger?: boolean, class?: string }}
 */
export function buttonProps(className) {
  const props = {};
  const rest = [];
  for (const word of String(className || '').split(/\s+/)) {
    if (word === 'primary' || word === 'ghost') {
      props.variant = word;
    } else if (word === 'sm') {
      props.size = 'sm';
    } else if (word === 'danger') {
      props.danger = true;
    } else if (word && word !== 'btn' && word !== 'icon') {
      rest.push(word);
    }
  }
  if (rest.length) {
    props.class = rest.join(' ');
  }
  return props;
}

/**
 * The class and data attributes of a design system button, for a button still built with `h('button', …)` (one with
 * its own children or attributes; Phase 7 of docs/design-system-plan.md turns these into Button).
 * @param {string} [className] Old classes, as for btn; `icon` makes it an IconButton (square).
 * @returns {{ class: string, 'data-variant'?: string, 'data-size'?: string, 'data-danger'?: string }}
 */
export function btnClass(className) {
  const props = buttonProps(className);
  const iconOnly = /(^|\s)icon(\s|$)/.test(String(className || ''));
  const kind = iconOnly ? 'rw-btn rw-iconbtn' : 'rw-btn';
  const attrs = { class: props.class ? `${kind} ${props.class}` : kind };
  if (props.variant && props.variant !== 'default') {
    attrs['data-variant'] = props.variant;
  }
  if (props.size === 'sm') {
    attrs['data-size'] = 'sm';
  }
  if (props.danger) {
    attrs['data-danger'] = '';
  }
  return attrs;
}

/**
 * A button with a label.
 * @param {string} label The text, already translated.
 * @param {function(MouseEvent): void} [onclick]
 * @param {string} [className] Old classes: `primary`, `ghost`, `danger`, `sm`, and any page class.
 * @param {string} [ic] An icon name before the label.
 * @returns {HTMLButtonElement}
 */
export const btn = (label, onclick, className = '', ic) =>
  h(Button, { label, onClick: onclick, icon: ic, ...buttonProps(className) });

/**
 * A button with only an icon; the label is read aloud and shown as a tooltip.
 * @param {string} label
 * @param {function(MouseEvent): void} [onclick]
 * @param {string} [className] Old classes, as for btn; without `ghost` the button has its border.
 * @param {string} ic The icon name.
 * @returns {HTMLButtonElement}
 */
export const ibtn = (label, onclick, className, ic) =>
  h(IconButton, { label, icon: ic, onClick: onclick, variant: 'default', ...buttonProps(className) });
