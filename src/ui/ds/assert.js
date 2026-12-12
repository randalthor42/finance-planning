/**
 * @file Prop checks for the design system's components (DESIGN_SYSTEM.md §13): a variant, size or step that a
 * component does not have is reported while developing and in test builds, where a mistake should be loud. The
 * normal build drops the check.
 */

/** Whether checks run: the dev server and test builds (`vite build --mode test`); never in Node or the normal build. */
const CHECKS = Boolean(import.meta.env?.DEV || import.meta.env?.MODE === 'test');

/**
 * What is wrong with a prop's value, if anything.
 * @param {string} component The component's name, for the message (`'Stack'`).
 * @param {string} prop The prop's name (`'gap'`).
 * @param {*} value The value given.
 * @param {ReadonlyArray<*>} allowed Every value the component accepts.
 * @returns {string|null} A sentence naming the component, the prop and what it accepts; null when the value is fine.
 */
export function checkVariant(component, prop, value, allowed) {
  if (allowed.includes(value)) {
    return null;
  }
  return `${component}: ${prop} ${JSON.stringify(value)} is not one of ${allowed.map(item => JSON.stringify(item)).join(', ')}.`;
}

/**
 * Reports a prop value a component does not have, while developing and in test builds.
 * @param {string} component
 * @param {string} prop
 * @param {*} value
 * @param {ReadonlyArray<*>} allowed
 * @throws {Error} In development and test builds, when the value is not allowed.
 * @returns {void}
 */
export function assertVariant(component, prop, value, allowed) {
  if (!CHECKS) {
    return;
  }
  const problem = checkVariant(component, prop, value, allowed);
  if (problem) {
    throw new Error(problem);
  }
}

/** The spacing steps a layout primitive's `gap` takes (`--space-*`, DESIGN_SYSTEM.md §4.3). */
export const GAPS = Object.freeze([0, 'half', 1, 2, 3, 4, 5, 6, 7, 8, 9]);
