/**
 * @file Icon (DESIGN_SYSTEM.md §8.1): a line icon from ui/icons.js, in one of three sizes, hidden from screen readers
 * unless it is labelled.
 */
import { ICON_NAMES, icon } from '../icons.js';
import { assertVariant } from './assert.js';

/** The sizes an icon takes: `--size-icon-sm`, `--size-icon`, `--size-icon-lg`. */
export const ICON_SIZES = Object.freeze(['sm', 'md', 'lg']);

/**
 * An icon.
 * @param {{ name: string, size?: 'sm'|'md'|'lg', label?: string }} props `name` is a key of ICONS (ui/icons.js);
 *   with a `label` the icon is announced, without one it is decoration.
 * @returns {SVGElement}
 */
export function Icon({ name, size = 'md', label }) {
  assertVariant('Icon', 'name', name, ICON_NAMES);
  assertVariant('Icon', 'size', size, ICON_SIZES);
  const svg = icon(name);
  svg.setAttribute('class', 'ico rw-icon');
  if (size !== 'md') {
    svg.setAttribute('data-size', size);
  }
  if (label) {
    svg.removeAttribute('aria-hidden');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', label);
  }
  return svg;
}
