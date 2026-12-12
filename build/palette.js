/**
 * @file The palette generator (DESIGN_SYSTEM.md §4.1): reads design/palette.json (which colour scale plays which role)
 * and writes src/styles/tokens/palette.css, 12 steps per role in a light and a dark theme. Changing a colour
 * everywhere is one word in palette.json, then `npm run palette`.
 *
 *   npm run palette              writes src/styles/tokens/palette.css
 *   node build/palette.js --check   exits 1 when palette.css is not what palette.json gives (used by the unit test)
 *
 * The scales come from build/radixColors.js (Radix Colors, MIT); palette.json may also give a whole custom scale or
 * replace single steps ("overrides"). Only the generated CSS is shipped.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BLACK_ALPHA, SCALES } from './radixColors.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const CONFIG_FILE = path.join(ROOT, 'design', 'palette.json');
export const OUTPUT_FILE = path.join(ROOT, 'src', 'styles', 'tokens', 'palette.css');

/** The roles that get a full 12-step scale, in the order they are written. */
export const ROLES = ['gray', 'accent', 'good', 'bad', 'warn'];
/** The chart series, each one step of a hue. */
export const CHART_ROLES = ['cash', 'save', 'debt', 'trip', 'wish'];
/** Text on a solid step-9 fill when white does not reach 4.5:1 (Radix Slate 12). */
const DARK_TEXT = '#1c2024';
const WHITE = '#ffffff';
const HEX = /^#[0-9a-f]{6}$/;

/**
 * Relative luminance of a colour (WCAG 2).
 * @param {string} hex `#rrggbb`.
 * @returns {number} From 0 (black) to 1 (white).
 */
export function luminance(hex) {
  const channel = index => {
    const value = parseInt(hex.slice(1 + index * 2, 3 + index * 2), 16) / 255;
    if (value <= 0.03928) {
      return value / 12.92;
    }
    return ((value + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(0) + 0.7152 * channel(1) + 0.0722 * channel(2);
}

/**
 * WCAG contrast ratio of two colours.
 * @param {string} first `#rrggbb`.
 * @param {string} second `#rrggbb`.
 * @returns {number} From 1 to 21, the same in either order.
 */
export function contrast(first, second) {
  const a = luminance(first);
  const b = luminance(second);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

/**
 * Text colour for a solid fill: white when it reaches 4.5:1, else near-black (light hues such as amber or sky).
 * @param {string} fill `#rrggbb`.
 * @returns {string} `#ffffff` or Slate 12.
 */
export function contrastText(fill) {
  if (contrast(WHITE, fill) >= 4.5) {
    return WHITE;
  }
  return DARK_TEXT;
}

/**
 * A scale by name or as a custom { light, dark } pair of 12 hex values each.
 * @param {string|{light: string[], dark: string[]}} value What palette.json gives for the role.
 * @param {string} role The role's name, for the error message.
 * @throws {Error} When the scale is unknown or a custom scale is not 12 hex colours per theme.
 * @returns {{light: string[], dark: string[]}}
 */
function scaleOf(value, role) {
  if (typeof value === 'string') {
    if (!SCALES[value]) {
      throw new Error(
        `palette.json: "${role}" names an unknown scale "${value}" (known: ${Object.keys(SCALES).join(', ')})`,
      );
    }
    return SCALES[value];
  }
  const valid = list => Array.isArray(list) && list.length === 12 && list.every(hex => HEX.test(hex));
  if (!value || !valid(value.light) || !valid(value.dark)) {
    throw new Error(
      `palette.json: "${role}" must be a scale name or { "light": [12 × #rrggbb], "dark": [12 × #rrggbb] }`,
    );
  }
  return value;
}

/**
 * Reads and checks a palette configuration, and resolves it to colours.
 * @param {Object} config The content of design/palette.json.
 * @returns {{light: Object<string, string>, dark: Object<string, string>}} Variable name (without --) → value, per theme.
 */
export function resolvePalette(config) {
  const themes = { light: {}, dark: {} };
  for (const role of ROLES) {
    const scale = scaleOf(config[role], role);
    for (const theme of ['light', 'dark']) {
      scale[theme].forEach((hex, index) => {
        themes[theme][`${role}-${index + 1}`] = hex;
      });
    }
  }
  const step = config.chartStep ?? 10;
  if (!Number.isInteger(step) || step < 1 || step > 12) {
    throw new Error('palette.json: "chartStep" must be a step from 1 to 12');
  }
  for (const role of CHART_ROLES) {
    const scale = scaleOf((config.chart || {})[role], `chart.${role}`);
    for (const theme of ['light', 'dark']) {
      themes[theme][`chart-${role}`] = scale[theme][step - 1];
    }
  }
  for (const theme of ['light', 'dark']) {
    const overrides = (config.overrides || {})[theme] || {};
    for (const [name, hex] of Object.entries(overrides)) {
      if (!(name in themes[theme]) || !HEX.test(hex)) {
        throw new Error(`palette.json: override "${theme}.${name}" must name an existing step and be #rrggbb`);
      }
      themes[theme][name] = hex;
    }
    themes[theme]['accent-contrast'] = contrastText(themes[theme]['accent-9']);
    themes[theme]['warn-contrast'] = contrastText(themes[theme]['warn-9']);
  }
  return themes;
}

/**
 * Writes one theme's variables as CSS declarations.
 * @param {Record<string, string>} variables Name (without `--`) → value.
 * @returns {string} One indented declaration per line.
 */
const declarations = variables =>
  Object.entries(variables)
    .map(([name, value]) => `  --${name}: ${value};`)
    .join('\n');

/**
 * The generated stylesheet for a palette configuration.
 * @param {Object} config The content of design/palette.json.
 * @returns {string} The CSS for src/styles/tokens/palette.css.
 */
export function paletteCss(config) {
  const themes = resolvePalette(config);
  const roles = [...ROLES.map(role => `${role}: ${JSON.stringify(config[role])}`)];
  const alpha = BLACK_ALPHA.map((value, index) => `  --black-a${index + 1}: ${value};`).join('\n');
  return `/* GENERATED by build/palette.js from design/palette.json: do not edit, run \`npm run palette\`.
   The palette (DESIGN_SYSTEM.md §4.1): 12 steps per role, light and dark. Source: ${config.source || 'custom'}.
   ${roles.join(', ')}. Charts: step ${config.chartStep ?? 10}. */
:root {
${declarations(themes.light)}
${alpha}
}
:root[data-theme='dark'] {
${declarations(themes.dark)}
}
`;
}

/**
 * Reads design/palette.json.
 * @returns {object} The palette configuration.
 */
export const readConfig = () => JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8'));

/**
 * Command line: write palette.css, or with --check only compare it (exit code 1 when it is out of date).
 * @returns {void}
 */
function main() {
  const css = paletteCss(readConfig());
  const current = fs.existsSync(OUTPUT_FILE) ? fs.readFileSync(OUTPUT_FILE, 'utf8') : '';
  if (process.argv.includes('--check')) {
    if (current !== css) {
      console.error('src/styles/tokens/palette.css is out of date: run `npm run palette`.');
      process.exit(1);
    }
    console.log('palette.css is up to date.');
    return;
  }
  fs.mkdirSync(path.dirname(OUTPUT_FILE), { recursive: true });
  fs.writeFileSync(OUTPUT_FILE, css);
  console.log(`Wrote ${path.relative(ROOT, OUTPUT_FILE)}.`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
