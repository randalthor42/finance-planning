/**
 * @file The design system's components (DESIGN_SYSTEM.md §8), in one import: `import { Page, Stack } from
 * '../ds/index.js'`. Each lives in its own file with its styles in src/styles/ds/.
 */
export { assertVariant, checkVariant, GAPS } from './assert.js';
export { Icon, ICON_SIZES } from './Icon.jsx';
export { Text, TEXT_ROLES } from './Text.jsx';
export { Page } from './Page.jsx';
export { Stack, STACK_ALIGN } from './Stack.jsx';
export { Inline, INLINE_JUSTIFY, INLINE_ALIGN } from './Inline.jsx';
export { Split, SPLIT_SIDES } from './Split.jsx';
export { Columns, COLUMN_COUNTS } from './Columns.jsx';
export { Grid } from './Grid.jsx';
export { Spacer } from './Spacer.jsx';
