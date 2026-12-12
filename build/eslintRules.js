/**
 * @file Runway's own ESLint rules (a local plugin, no package). `jsx-max-depth`: at most three levels of nesting in one
 * component (DESIGN_SYSTEM.md §7.5, rule 2). Deeper markup becomes a named component. Used by eslint.config.js and by
 * the design system guard rails (tests/unit/designTokens.test.js).
 */

/** The deepest nesting allowed in one component: `Page` › `Split` › `Stack`. */
export const MAX_JSX_DEPTH = 3;

/**
 * How deep a JSX element sits: 1 for the outermost element, one more for each element around it. Fragments (`<>`) add
 * no level, because they produce no element. Markup inside a callback in the markup (`{rows.map(row => <Row />)}`)
 * counts from the element around it: it is still the same piece of markup to read.
 * @param {object} node A JSXElement node.
 * @returns {number}
 */
export function jsxDepth(node) {
  let depth = 1;
  for (let parent = node.parent; parent; parent = parent.parent) {
    if (parent.type === 'JSXElement') {
      depth += 1;
    }
  }
  return depth;
}

/**
 * The element that opens the level past the limit, for an element one level deeper still: elements at the limit may
 * hold plain leaves (`<Stack>` › `<NextToPayCard />`), but not more markup.
 * @param {object} node A JSXElement node at depth max + 2.
 * @returns {object} Its JSXElement parent at depth max + 1.
 */
function containerOf(node) {
  let parent = node.parent;
  while (parent.type !== 'JSXElement') {
    parent = parent.parent;
  }
  return parent;
}

const jsxMaxDepth = {
  meta: {
    type: 'suggestion',
    docs: { description: 'At most three levels of JSX nesting in one component; deeper becomes a named component.' },
    schema: [{ type: 'object', properties: { max: { type: 'integer', minimum: 1 } }, additionalProperties: false }],
    messages: {
      tooDeep:
        'Markup nested deeper than {{max}} levels. Move <{{name}}> and what it holds into a named component ' +
        '(DESIGN_SYSTEM.md §7.5).',
    },
  },
  create(context) {
    const max = context.options[0]?.max ?? MAX_JSX_DEPTH;
    const reported = new Set();
    return {
      JSXElement(node) {
        if (jsxDepth(node) !== max + 2) {
          return;
        }
        const container = containerOf(node);
        if (reported.has(container)) {
          return;
        }
        reported.add(container);
        const name = context.sourceCode.getText(container.openingElement.name);
        context.report({ node: container.openingElement, messageId: 'tooDeep', data: { max, name } });
      },
    };
  },
};

/** The plugin, registered as `runway` in eslint.config.js. */
export default { meta: { name: 'runway' }, rules: { 'jsx-max-depth': jsxMaxDepth } };
