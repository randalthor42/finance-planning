/**
 * @file Drag-to-reorder for lists of rows: the design system's grip and sortable list (ui/ds/Sortable.jsx), under the
 * names the pages import them by.
 */
import { h } from '../dom.js';
import { Grip } from '../ds/Sortable.jsx';

export { moveIn, sortable } from '../ds/Sortable.jsx';

/**
 * The handle a row is dragged by.
 * @returns {HTMLButtonElement}
 */
export const grip = () => h(Grip, {});
