/**
 * @file Segmented (DESIGN_SYSTEM.md §8.10): one choice among a few short options, as buttons in a recessed track;
 * the chosen one is pressed (`aria-pressed`).
 */
import { h } from '../dom.js';

/**
 * A segmented control.
 * @param {{ options: Array<{ value: *, label: string, title?: string, attrs?: Object }>, value: *,
 *   onChange: function(*): void, label?: string, class?: string }} props `label` names the group for screen readers.
 * @returns {HTMLDivElement}
 */
export function Segmented({ options, value, onChange, label, class: extra }) {
  return (
    <div class={extra ? `rw-segmented ${extra}` : 'rw-segmented'} role={label ? 'group' : null} aria-label={label}>
      {options.map(option => (
        <button
          {...option.attrs}
          type="button"
          aria-pressed={String(option.value === value)}
          title={option.title}
          onclick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
