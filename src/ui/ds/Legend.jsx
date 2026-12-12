/**
 * @file Legend (DESIGN_SYSTEM.md §8.26): what the colours of a chart or a table mean, a swatch and a label per series,
 * so colour never carries the meaning alone. A legend whose series can be shown and hidden makes each one an on/off
 * button; one that only explains is quiet text.
 */
import { h } from '../dom.js';

/**
 * The colour square of one series.
 * @param {{ color?: string, swatch?: string }} item `color` is a CSS custom property (`'--s-cash'`); `swatch` a class
 *   that draws a swatch of its own (a line, a band).
 * @returns {HTMLElement}
 */
function Swatch({ color, swatch }) {
  return (
    <i
      class={swatch ? `rw-legend__swatch ${swatch}` : 'rw-legend__swatch'}
      style={color ? `background:var(${color})` : null}
    />
  );
}

/**
 * A legend.
 * @param {{ items: Array<{ label: string, color?: string, swatch?: string, on?: boolean, onToggle?: function(): void,
 *   fixed?: boolean }>, trailing?: Node|Array<Node>, class?: string, attrs?: Object }} props An item with `onToggle` is
 *   an on/off button (`on` says whether its series shows); `fixed` keeps it on (the one series a chart always has).
 *   A legend with no button is static. `trailing` comes last, at the right (a range switch).
 * @returns {HTMLDivElement}
 */
export function Legend({ items, trailing, class: extra, attrs }) {
  const shown = items.filter(Boolean);
  const toggles = shown.some(item => item.onToggle || item.fixed);
  const names = ['rw-legend', extra].filter(Boolean).join(' ');
  return (
    <div {...attrs} class={names} data-static={toggles ? null : 'true'}>
      {shown.map(item =>
        item.onToggle || item.fixed ? (
          <button
            type="button"
            aria-pressed={String(Boolean(item.fixed || item.on))}
            disabled={Boolean(item.fixed)}
            data-fixed={item.fixed ? 'true' : null}
            onclick={item.fixed ? null : item.onToggle}
          >
            <Swatch color={item.color} swatch={item.swatch} />
            {item.label}
          </button>
        ) : (
          <span>
            <Swatch color={item.color} swatch={item.swatch} />
            {item.label}
          </span>
        ),
      )}
      {trailing}
    </div>
  );
}
