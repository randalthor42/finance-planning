/**
 * @file Guard rails of the design system (DESIGN_SYSTEM.md §14, docs/design-system-plan.md). Counts what is not yet
 * tokenised or componentised: literal colours and scale values in the CSS, media query widths, undefined tokens, inline
 * styles and hand-built buttons in views and dialogs, JSX nested deeper than three levels, and CSS classes that no code writes (dead styles). Each rule starts in report mode (prints its count, never fails)
 * and is switched to strict, by adding its name to STRICT, in the migration phase that clears it. Run with: npm test
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { Linter } from 'eslint';
import runway from '../../build/eslintRules.js';

/** Rules that fail the test when their count is above zero. Grows phase by phase (see the plan). */
const STRICT = new Set([
  'literal colours',
  'literal spacing',
  'literal radius',
  'literal font sizes',
  'literal font weights',
  'literal z-index',
  'literal durations',
  'literal shadows',
  'unnamed breakpoints',
  'undefined tokens',
  'unused CSS classes',
  'deep JSX nesting',
]);

const SRC = path.resolve(import.meta.dirname, '../../src');
const STYLES = path.join(SRC, 'styles');
/** Files and folders that are allowed to hold raw values: the token files. */
const TOKEN_FILES = [path.join(STYLES, 'tokens')];

/**
 * Every file under a folder, at any depth, whose name passes a test.
 * @param {string} dir
 * @param {(name: string) => boolean} test
 * @returns {string[]} Full paths.
 */
function walk(dir, test) {
  const found = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      found.push(...walk(full, test));
    } else if (test(entry.name)) {
      found.push(full);
    }
  }
  return found;
}

/**
 * Whether a file may hold raw values (it is one of the token files).
 * @param {string} file Full path.
 * @returns {boolean}
 */
const isTokenFile = file => TOKEN_FILES.some(allowed => file === allowed || file.startsWith(allowed + path.sep));

/**
 * CSS without its comments, so a value named in a comment is not counted.
 * @param {string} css
 * @returns {string}
 */
const withoutComments = css => css.replace(/\/\*[\s\S]*?\*\//g, '');
const cssFiles = walk(STYLES, name => name.endsWith('.css'));
const uiFiles = walk(path.join(SRC, 'ui'), name => /\.jsx?$/.test(name));
const pageFiles = uiFiles.filter(file => /[\\/](views|modals)[\\/]/.test(file));

/**
 * Every declaration outside the token files.
 * @returns {{ file: string, prop: string, value: string }[]}
 */
function declarations() {
  const found = [];
  for (const file of cssFiles.filter(f => !isTokenFile(f))) {
    const css = withoutComments(fs.readFileSync(file, 'utf8'));
    for (const match of css.matchAll(/([a-z-]+)\s*:\s*([^;{}]+);/g)) {
      found.push({ file: path.relative(SRC, file), prop: match[1], value: match[2].trim() });
    }
  }
  return found;
}

/**
 * Whether a value holds a literal number that is not zero (outside var()). A 1px hairline is not a literal when
 * `hairline` is set: hairlines stay px on purpose (DESIGN_SYSTEM.md §4.7).
 * @param {string} value A declaration's value.
 * @param {string} units Allowed units, as a regular expression alternation (`'px|rem|em'`).
 * @param {boolean} [hairline] Whether 1px is allowed.
 * @returns {boolean}
 */
const hasLiteralNumber = (value, units, hairline = false) => {
  const stripped = value.replace(/var\([^)]*\)/g, '');
  const numbers = [...stripped.matchAll(new RegExp(`(?:^|[^\\w.-])-?(\\d*\\.?\\d+)(${units})\\b`, 'g'))];
  return numbers.some(([, number, unit]) => Number(number) !== 0 && !(hairline && number === '1' && unit === 'px'));
};

/**
 * The layers of a box-shadow, split on the commas between them (not those inside `color-mix(…)`).
 * @param {string} value
 * @returns {string[]}
 */
function layers(value) {
  const found = [];
  let depth = 0;
  let start = 0;
  for (let index = 0; index < value.length; index++) {
    if (value[index] === '(') {
      depth++;
    } else if (value[index] === ')') {
      depth--;
    } else if (value[index] === ',' && depth === 0) {
      found.push(value.slice(start, index).trim());
      start = index + 1;
    }
  }
  found.push(value.slice(start).trim());
  return found;
}

/**
 * Whether one shadow layer is allowed: a shadow token, `none`, or a line with no blur (a ring such as
 * `inset 0 0 0 2px var(--accent)`, or an edge such as `inset 0 -2px 0 var(--good)`), which components write themselves
 * (DESIGN_SYSTEM.md §4.7). Only real shadows (with a blur) must be `--shadow-rest` or `--shadow-float`.
 * @param {string} layer
 * @returns {boolean}
 */
function isShadowToken(layer) {
  if (/^(none|var\([^)]*\))$/.test(layer)) {
    return true;
  }
  return /^(inset\s+)?0\s+(0|-?[\d.]+px)\s+0(\s+(0|[\d.]+px))?\s+\S/.test(layer);
}

/**
 * Runs every guard rail.
 * @returns {Record<string, string[]>} Rule name → its offences, one line each.
 */
function rules() {
  const decls = declarations();
  const pick = (props, units, hairline) =>
    decls
      .filter(d => props.test(d.prop) && hasLiteralNumber(d.value, units, hairline))
      .map(d => `${d.file}: ${d.prop}: ${d.value}`);
  const colour = /#[0-9a-f]{3,8}\b|\b(rgba?|hsla?|oklch|lab|lch)\(/i;
  const out = {};
  /** A colour computed from data (`hsl(var(--mono-hue) …)`, an avatar coloured from a name) is not a literal. */
  const fromData = /hsla?\(\s*var\(/g;
  out['literal colours'] = decls
    .filter(d => !d.prop.startsWith('--') && colour.test(d.value.replace(fromData, '').replace(/var\([^)]*\)/g, '')))
    .map(d => `${d.file}: ${d.prop}: ${d.value}`);
  out['literal spacing'] = pick(/^(padding|margin|gap|row-gap|column-gap)(-|$)/, 'px|rem|em', true);
  out['literal radius'] = pick(/^border(-[a-z]+)*-radius$/, 'px|rem|em|%');
  /** `em` sizes follow their parent on purpose (DESIGN.md typography), so only px and rem count. */
  out['literal font sizes'] = pick(/^font-size$/, 'px|rem');
  out['literal font weights'] = decls
    .filter(d => d.prop === 'font-weight' && /^\d+$/.test(d.value))
    .map(d => `${d.file}: font-weight: ${d.value}`);
  out['literal z-index'] = decls
    .filter(d => d.prop === 'z-index' && /^-?\d+$/.test(d.value) && d.value !== '0')
    .map(d => `${d.file}: z-index: ${d.value}`);
  out['literal durations'] = decls
    .filter(d => /^(transition|animation)(-duration|-delay)?$/.test(d.prop))
    .filter(d => /(^|[^\w.-])(?!0m?s\b)\d*\.?\d+m?s\b/.test(d.value.replace(/var\([^)]*\)/g, '')))
    .map(d => `${d.file}: ${d.prop}: ${d.value}`);
  out['literal shadows'] = decls
    .filter(d => d.prop === 'box-shadow' && !layers(d.value).every(isShadowToken))
    .map(d => `${d.file}: box-shadow: ${d.value}`);

  /** media queries: only the four named breakpoints of DESIGN_SYSTEM.md §4.10, in em */
  const allowedWidths = new Set(['32.5em', '56.25em', '56.26em', '75em', '90em']);
  out['unnamed breakpoints'] = [];
  for (const file of cssFiles) {
    const css = withoutComments(fs.readFileSync(file, 'utf8'));
    for (const match of css.matchAll(/@media[^{]*?\((?:min|max)-width:\s*([\d.]+[a-z]+)\)/g)) {
      if (!allowedWidths.has(match[1])) {
        out['unnamed breakpoints'].push(`${path.relative(SRC, file)}: ${match[1]}`);
      }
    }
  }

  /** tokens used but defined nowhere (CSS or a style set from JavaScript) */
  const defined = new Set();
  for (const file of [...cssFiles, ...uiFiles]) {
    for (const match of fs.readFileSync(file, 'utf8').matchAll(/(--[a-z0-9-]+)\s*:|['"`](--[a-z0-9-]+)['"`]/gi)) {
      defined.add(match[1] || match[2]);
    }
  }
  out['undefined tokens'] = [];
  for (const file of cssFiles) {
    const css = withoutComments(fs.readFileSync(file, 'utf8'));
    for (const match of css.matchAll(/var\(\s*(--[a-z0-9-]+)\s*(,)?/gi)) {
      if (!defined.has(match[1]) && !match[2]) {
        out['undefined tokens'].push(`${path.relative(SRC, file)}: ${match[1]}`);
      }
    }
  }

  /** pages and dialogs build their UI from components, not by hand */
  out['inline styles in pages'] = [];
  out['raw buttons in pages'] = [];
  for (const file of pageFiles) {
    const code = fs.readFileSync(file, 'utf8');
    const name = path.relative(SRC, file);
    for (const match of code.matchAll(/style:\s*['"`]([^'"`]*)/g)) {
      out['inline styles in pages'].push(`${name}: ${match[1]}`);
    }
    for (const match of code.matchAll(/h\(\s*'button'|<button\b/g)) {
      out['raw buttons in pages'].push(`${name}: ${match[0]}`);
    }
  }
  out['unused CSS classes'] = unusedClasses();
  out['deep JSX nesting'] = deepJsx();
  return out;
}

/**
 * JSX nested deeper than three levels in one component, found with the same rule ESLint runs (build/eslintRules.js).
 * @returns {string[]} `file:line: message`, one per offence.
 */
function deepJsx() {
  const linter = new Linter();
  const config = {
    files: ['**/*.jsx'],
    languageOptions: { ecmaVersion: 2022, sourceType: 'module', parserOptions: { ecmaFeatures: { jsx: true } } },
    plugins: { runway },
    rules: { 'runway/jsx-max-depth': 'error' },
  };
  return uiFiles
    .filter(file => file.endsWith('.jsx'))
    .flatMap(file => {
      const name = path.relative(SRC, file);
      const messages = linter.verify(fs.readFileSync(file, 'utf8'), config, { filename: file });
      return messages.map(message => `${name}:${message.line}: ${message.message}`);
    });
}

/**
 * Class names in the CSS that no code writes: dead styles. A class built from a prefix and a value
 * (`'cal-c-' + tone`) counts as used when the code writes the prefix followed by the end of a string.
 * @returns {string[]} The unused classes, as `.name`.
 */
function unusedClasses() {
  const selectors = cssFiles
    .map(file => withoutComments(fs.readFileSync(file, 'utf8')).replace(/\{[^{}]*\}/g, '{}'))
    .join('\n');
  const classes = new Set([...selectors.matchAll(/\.(-?[a-zA-Z_][\w-]*)/g)].map(match => match[1]));
  const code = [...walk(SRC, name => /\.(jsx?|html)$/.test(name)), path.join(SRC, '..', 'index.html')]
    .map(file => fs.readFileSync(file, 'utf8'))
    .join('\n');
  const escape = text => text.replace(/[.*+?^${}()|[\]\\-]/g, '\\$&');
  const written = name => new RegExp(`(^|['"\`\\s.])${escape(name)}(['"\`\\s.:]|$)`, 'm').test(code);
  const prefixWritten = name =>
    [...name.matchAll(/-/g)].some(dash => {
      const prefix = name.slice(0, dash.index + 1);
      return new RegExp(`(^|['"\`\\s])${escape(prefix)}(['"\`]|\\$\\{)`, 'm').test(code);
    });
  return [...classes].filter(name => !written(name) && !prefixWritten(name)).map(name => '.' + name);
}

test('design system guard rails (report mode until a rule is strict)', () => {
  const report = rules();
  const lines = Object.entries(report).map(([rule, offences]) => {
    const mode = STRICT.has(rule) ? 'strict' : 'report';
    return `${String(offences.length).padStart(5)}  ${rule} (${mode})`;
  });
  console.log('Design system guard rails:\n' + lines.join('\n'));
  for (const rule of STRICT) {
    assert.ok(rule in report, `STRICT names a rule that does not exist: ${rule}`);
    assert.deepEqual(report[rule], [], `${rule} must be zero now that it is strict`);
  }
});
