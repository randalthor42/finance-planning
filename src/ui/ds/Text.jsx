/**
 * @file Text (DESIGN_SYSTEM.md §4.6): a piece of text in one of the type roles, for the cases where no element of a
 * component already sets the role. Prefer the role class on an element you are writing anyway.
 */
import { h } from '../dom.js';
import { assertVariant } from './assert.js';

/** The type roles (base/type.css). */
export const TEXT_ROLES = Object.freeze([
  'display',
  'headline',
  'figure',
  'figure-sm',
  'title',
  'body',
  'strong',
  'small',
  'caption',
  'label',
]);

/** The elements Text may be. */
const TAGS = Object.freeze(['span', 'p', 'div', 'strong', 'h1', 'h2', 'h3']);

/**
 * Text in a role.
 * @param {{ role?: string, as?: string, num?: boolean, children?: Array<Node|string> }} props `as` is the element
 *   (a `span` by default); `num` sets the figures in one width, for amounts and dates.
 * @returns {HTMLElement}
 */
export function Text({ role = 'body', as = 'span', num = false, children }) {
  assertVariant('Text', 'role', role, TEXT_ROLES);
  assertVariant('Text', 'as', as, TAGS);
  const Tag = as;
  return <Tag class={num ? `rw-t-${role} rw-num` : `rw-t-${role}`}>{children}</Tag>;
}
