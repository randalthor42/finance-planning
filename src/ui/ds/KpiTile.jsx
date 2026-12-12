/**
 * @file KpiTile and Tile (DESIGN_SYSTEM.md §8.18): a figure with its label and a line under it. KpiTile is the
 * instrument readout at the top of a page, a card of its own; Tile is the small one inside a card (a loan's monthly
 * payment, a trip's budget).
 */
import { h } from '../dom.js';
import { assertVariant } from './assert.js';

/** The tones of a figure: only where it means something (good, bad, warn); `none` is the text colour. */
export const FIGURE_TONES = Object.freeze(['none', 'good', 'bad', 'warn', 'muted']);

/** The class names of each kind of tile, written out so the guard rail's class check can find them. */
const PARTS = {
  KpiTile: { label: 'rw-kpi__label', value: 'rw-kpi__value', sub: 'rw-kpi__sub' },
  Tile: { label: 'rw-tile__label', value: 'rw-tile__value', sub: 'rw-tile__sub' },
};

/**
 * The label, figure and line of a tile.
 * @param {'KpiTile'|'Tile'} kind
 * @param {{ label: string|Node|Array<Node|string>, value: string|Node, sub?: string, tone?: string }} props
 * @returns {Array<Node>}
 */
function tileParts(kind, { label, value, sub, tone = 'none' }) {
  assertVariant(kind, 'tone', tone, FIGURE_TONES);
  const names = PARTS[kind];
  return [
    <div class={names.label}>{label}</div>,
    <div class={names.value} data-tone={tone === 'none' ? null : tone}>
      {value}
    </div>,
    sub ? <div class={names.sub}>{sub}</div> : null,
  ];
}

/**
 * A key figure, as its own card.
 * @param {{ label: string|Node|Array<Node|string>, value: string|Node, sub?: string,
 *   tone?: 'none'|'good'|'bad'|'warn'|'muted' }} props `label` may hold an "i" button beside the text.
 * @returns {HTMLDivElement}
 */
export function KpiTile(props) {
  return <div class="rw-kpi">{tileParts('KpiTile', props)}</div>;
}

/**
 * A small figure inside a card.
 * @param {{ label: string, value: string|Node, sub?: string, tone?: 'none'|'good'|'bad'|'warn'|'muted' }} props
 * @returns {HTMLDivElement}
 */
export function Tile(props) {
  return <div class="rw-tile">{tileParts('Tile', props)}</div>;
}
