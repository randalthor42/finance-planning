/**
 * @file Card (DESIGN_SYSTEM.md §8.17): the container for one answer, with a head (title, subtitle, actions) and its
 * content.
 */
import { h } from '../dom.js';
import { assertVariant } from './assert.js';

/** A card's tones: `default`, or `off` (switched off, not counted in the plan: recessed, muted, greyed charts). */
export const CARD_TONES = Object.freeze(['default', 'off']);

/**
 * The head of a card: a title with an optional subtitle, and actions at the end.
 * @param {{ title?: string|Node, subtitle?: string|Node, actions?: Node|Array<Node>, class?: string,
 *   children?: Array<Node> }} props `children` go inside the title block, after the subtitle.
 * @returns {HTMLElement}
 */
export function CardHead({ title, subtitle, actions, class: extra, children }) {
  return (
    <header class={extra ? `rw-card__head ${extra}` : 'rw-card__head'}>
      <div>
        {title == null ? null : <h2>{title}</h2>}
        {subtitle ? <p>{subtitle}</p> : null}
        {children}
      </div>
      {actions}
    </header>
  );
}

/**
 * A card.
 * @param {{ title?: string|Node, subtitle?: string|Node, actions?: Node|Array<Node>, tone?: 'default'|'off',
 *   id?: string, attrs?: Object, class?: string, children?: Array<Node> }} props Without a title the card has no
 *   head. `class` is the escape hatch for a page's own card (`tcard`, `acard`).
 * @returns {HTMLElement}
 */
export function Card({ title, subtitle, actions, tone = 'default', id, attrs, class: extra, children }) {
  assertVariant('Card', 'tone', tone, CARD_TONES);
  return (
    <section
      {...attrs}
      id={id}
      class={extra ? `rw-card ${extra}` : 'rw-card'}
      data-tone={tone === 'off' ? 'off' : null}
    >
      {title ? <CardHead title={title} subtitle={subtitle} actions={actions} /> : null}
      {children}
    </section>
  );
}
