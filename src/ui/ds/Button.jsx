/**
 * @file Button and IconButton (DESIGN_SYSTEM.md §8.2, §8.3): the one button of the app, with a label and an optional
 * icon, or an icon alone with a label read aloud.
 */
import { h } from '../dom.js';
import { assertVariant } from './assert.js';
import { Icon } from './Icon.jsx';

/** How a button looks: `default` (surface), `primary` (accent fill), `ghost` (no fill, no border). */
export const BUTTON_VARIANTS = Object.freeze(['default', 'primary', 'ghost']);
/** A button's sizes: `md` and `sm` (smaller text and padding). Under a coarse pointer both are at least 44px. */
export const BUTTON_SIZES = Object.freeze(['md', 'sm']);

/**
 * The attributes every button shares.
 * @param {Object} props The component's props.
 * @param {string} kind The component class (`'rw-btn'` or `'rw-btn rw-iconbtn'`).
 * @returns {Object} Props for `h('button', …)`.
 */
function buttonAttrs({ onClick, variant, size, danger, disabled, pressed, type, attrs, class: extra }, kind) {
  assertVariant('Button', 'variant', variant, BUTTON_VARIANTS);
  assertVariant('Button', 'size', size, BUTTON_SIZES);
  return {
    ...attrs,
    type,
    class: extra ? `${kind} ${extra}` : kind,
    'data-variant': variant === 'default' ? null : variant,
    'data-size': size === 'md' ? null : size,
    'data-danger': danger ? '' : null,
    'aria-pressed': pressed == null ? null : String(pressed),
    disabled,
    onclick: onClick,
  };
}

/**
 * A button with a label.
 * @param {{ label?: string, onClick?: function(MouseEvent): void, variant?: 'default'|'primary'|'ghost',
 *   size?: 'md'|'sm', danger?: boolean, icon?: string, disabled?: boolean, pressed?: boolean,
 *   type?: 'button'|'submit', attrs?: Object, class?: string, children?: Array<Node|string> }} props
 *   `label` is the text (already translated); `children` may stand in for it. `danger` writes the text in the bad
 *   colour (Delete, Reset). `pressed` makes it a toggle (`aria-pressed`). `class` is the escape hatch for a page's
 *   own placement rule.
 * @returns {HTMLButtonElement}
 */
export function Button({ label, icon, variant = 'default', size = 'md', type = 'button', children, ...rest }) {
  return (
    <button {...buttonAttrs({ ...rest, variant, size, type }, 'rw-btn')}>
      {icon ? <Icon name={icon} /> : null}
      {label}
      {children}
    </button>
  );
}

/**
 * A square button with only an icon; its label is read aloud and shown as a tooltip.
 * @param {{ label: string, icon: string, onClick?: function(MouseEvent): void, variant?: 'default'|'primary'|'ghost',
 *   size?: 'md'|'sm', danger?: boolean, disabled?: boolean, pressed?: boolean, type?: 'button'|'submit',
 *   attrs?: Object, class?: string }} props
 * @returns {HTMLButtonElement}
 */
export function IconButton({ label, icon, variant = 'ghost', size = 'md', type = 'button', ...rest }) {
  return (
    <button {...buttonAttrs({ ...rest, variant, size, type }, 'rw-btn rw-iconbtn')} aria-label={label} title={label}>
      <Icon name={icon} />
    </button>
  );
}
