/**
 * @file Toolbar (DESIGN_SYSTEM.md §8.24): the compact line above a list or table: a pill search that widens while it
 * is used, pill buttons and selects for filters and the order, and, while the list is narrowed, "12 of 64 · Clear"
 * pushed to the right. These are the controls only: what the rows are is worked out by applyQuery
 * (logic/listQuery.js), and listToolbar (components/listToolbar.js) keeps a list's state and draws it with these.
 */
import { $t } from '../../core/i18n.js';
import { h } from '../dom.js';
import { Icon } from './Icon.jsx';

/**
 * The toolbar's line.
 * @param {{ attrs?: Object, class?: string, children?: Array<Node> }} props
 * @returns {HTMLDivElement}
 */
export function Toolbar({ attrs, class: extra, children }) {
  return (
    <div {...attrs} class={extra ? `rw-toolbar ${extra}` : 'rw-toolbar'}>
      {children}
    </div>
  );
}

/**
 * The search pill.
 * @param {{ value?: string, label: string, onInput: function(InputEvent): void, attrs?: Object }} props `label` is
 *   what a screen reader hears ("Search this list"); `attrs` go on the input (data-focus).
 * @returns {HTMLLabelElement} The label holding the icon and the field.
 */
export function ToolbarSearch({ value = '', label, onInput, attrs }) {
  return (
    <label class="rw-toolbar__search">
      <Icon name="search" />
      <input {...attrs} type="search" value={value} placeholder={$t('Search')} aria-label={label} oninput={onInput} />
    </label>
  );
}

/**
 * A pill button of the toolbar: the order, or a filter that opens its choices.
 * @param {{ icon?: string, menu?: boolean, active?: boolean, onClick: function(MouseEvent): void, attrs?: Object,
 *   children?: Array<Node> }} props `icon` leads the label (the sort arrows); `menu` adds the small arrow of a button
 *   that opens a choice; `active` marks a filter that is on.
 * @returns {HTMLButtonElement}
 */
export function ToolbarButton({ icon, menu = false, active = false, onClick, attrs, children }) {
  let arrow = null;
  if (menu) {
    arrow = <Icon name="right" />;
    arrow.setAttribute('class', arrow.getAttribute('class') + ' rw-toolbar__arrow');
  }
  return (
    <button {...attrs} type="button" class="rw-toolbar__button" data-active={active ? 'true' : null} onclick={onClick}>
      {icon ? <Icon name={icon} /> : null}
      {children}
      {arrow}
    </button>
  );
}

/**
 * A pill select of the toolbar (a filter with a few values, the order).
 * @param {{ label: string, value: string, options: Array<[string, string]>, onChange: function(string): void }} props
 *   `options` are [value, text].
 * @returns {HTMLSelectElement}
 */
export function ToolbarSelect({ label, value, options, onChange }) {
  return (
    <select
      class="rw-toolbar__button rw-toolbar__select"
      aria-label={label}
      onchange={event => onChange(event.target.value)}
    >
      {options.map(([optionValue, text]) => (
        <option value={optionValue} selected={optionValue === value}>
          {text}
        </option>
      ))}
    </select>
  );
}

/**
 * How many rows show ("3 of 17 · €120"), and "Clear" while the list is narrowed.
 * @param {{ text: string, onClear?: function(): void }} props Without `onClear` there is no Clear button.
 * @returns {HTMLSpanElement}
 */
export function ToolbarCount({ text, onClear }) {
  return (
    <span class="rw-toolbar__count">
      {text}
      {onClear ? (
        <button type="button" class="rw-toolbar__clear" onclick={onClear}>
          {$t('Clear')}
        </button>
      ) : null}
    </span>
  );
}
