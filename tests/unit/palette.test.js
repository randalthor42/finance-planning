/**
 * @file Unit tests for the palette (build/palette.js, design/palette.json): the generated palette.css is current, every
 * text and focus colour is readable in both themes (DESIGN_SYSTEM.md §11), and the generator follows palette.json
 * (scale names, custom scales, overrides). Run with: npm test
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { OUTPUT_FILE, contrast, paletteCss, readConfig, resolvePalette } from '../../build/palette.js';

const config = readConfig();
const themes = resolvePalette(config);

/**
 * The backgrounds of DESIGN_SYSTEM.md §4.2, as steps of the palette.
 * @param {'light'|'dark'} theme
 * @returns {{ canvas: string, surface: string, recessed: string, sunken: string }} `#rrggbb` each.
 */
function surfaces(theme) {
  const colours = themes[theme];
  return {
    canvas: theme === 'light' ? colours['gray-2'] : colours['gray-1'],
    surface: theme === 'light' ? '#ffffff' : colours['gray-2'],
    recessed: colours['gray-3'],
    sunken: colours['gray-4'],
  };
}

test('palette.css is what design/palette.json gives (run `npm run palette` after editing palette.json)', () => {
  assert.equal(fs.readFileSync(OUTPUT_FILE, 'utf8'), paletteCss(config));
});

for (const theme of ['light', 'dark']) {
  const colours = themes[theme];
  const backgrounds = surfaces(theme);

  test(`${theme}: body and muted text are readable on every background (4.5:1)`, () => {
    for (const [name, background] of Object.entries(backgrounds)) {
      for (const step of ['gray-12', 'gray-11']) {
        const ratio = contrast(colours[step], background);
        assert.ok(ratio >= 4.5, `${step} on ${name}: ${ratio.toFixed(2)}`);
      }
    }
  });

  test(`${theme}: accent and status text are readable on cards (4.5:1)`, () => {
    for (const role of ['accent', 'good', 'bad', 'warn']) {
      const ratio = contrast(colours[`${role}-11`], backgrounds.surface);
      assert.ok(ratio >= 4.5, `${role}-11 on the surface: ${ratio.toFixed(2)}`);
    }
  });

  test(`${theme}: chip and note text (step 12) is readable on its soft fill (step 3) (4.5:1)`, () => {
    for (const role of ['accent', 'good', 'bad', 'warn']) {
      const ratio = contrast(colours[`${role}-12`], colours[`${role}-3`]);
      assert.ok(ratio >= 4.5, `${role}-12 on ${role}-3: ${ratio.toFixed(2)}`);
    }
  });

  test(`${theme}: text on solid accent and warn fills is readable (4.5:1)`, () => {
    assert.ok(contrast(colours['accent-contrast'], colours['accent-9']) >= 4.5);
    assert.ok(contrast(colours['warn-contrast'], colours['warn-9']) >= 4.5);
  });

  test(`${theme}: the focus ring and chart colours stand out from cards (3:1)`, () => {
    const focus = contrast(colours['accent-9'], backgrounds.surface);
    assert.ok(focus >= 3, `focus ring: ${focus.toFixed(2)}`);
    for (const role of ['cash', 'save', 'debt', 'trip', 'wish']) {
      const ratio = contrast(colours[`chart-${role}`], backgrounds.surface);
      assert.ok(ratio >= 3, `chart ${role}: ${ratio.toFixed(2)}`);
    }
  });
}

test('changing a colour everywhere is one word: the accent follows the scale named in palette.json', () => {
  const blue = resolvePalette({ ...config, accent: 'blue' });
  assert.equal(blue.light['accent-9'], '#0090ff');
  assert.equal(blue.dark['accent-11'], '#70b8ff');
  assert.notEqual(blue.light['accent-9'], themes.light['accent-9']);
});

test('overrides replace single steps; a custom scale can replace Radix', () => {
  const custom = { light: Array(12).fill('#123456'), dark: Array(12).fill('#654321') };
  const result = resolvePalette({ ...config, good: custom, overrides: { light: { 'gray-2': '#f5f6f8' } } });
  assert.equal(result.light['gray-2'], '#f5f6f8');
  assert.equal(result.dark['gray-2'], themes.dark['gray-2'], 'the other theme is untouched');
  assert.equal(result.light['good-9'], '#123456');
});

test('a mistake in palette.json is refused with a sentence that names it', () => {
  assert.throws(() => resolvePalette({ ...config, accent: 'indgo' }), /unknown scale "indgo"/);
  assert.throws(() => resolvePalette({ ...config, overrides: { light: { 'gray-13': '#000000' } } }), /override/);
  assert.throws(() => resolvePalette({ ...config, good: { light: ['#000000'], dark: [] } }), /12/);
});

test('light hues get dark text on their solid fill, dark hues white', () => {
  const amber = resolvePalette({ ...config, accent: 'amber' });
  assert.equal(amber.light['accent-contrast'], '#1c2024');
  assert.equal(themes.light['accent-contrast'], '#ffffff');
});

/**
 * DESIGN.md names the brand's colours; each is one step of the palette (DESIGN_SYSTEM.md §14, "Spec and code agree").
 * A name ending in `-dark` is the same step in the dark theme. `#ffffff` is the light surface.
 */
export const DESIGN_COLOURS = {
  'runway-cobalt': 'accent-9',
  'cobalt-ink': 'accent-contrast',
  'cobalt-mist': 'accent-3',
  'overcast-canvas': { light: 'gray-2', dark: 'gray-1' },
  'card-white': { light: '#ffffff', dark: 'gray-2' },
  'recessed-gray': 'gray-3',
  'track-gray': 'gray-4',
  'ink-navy': 'gray-12',
  'slate-muted': 'gray-11',
  'slate-faint': 'gray-11',
  hairline: 'gray-5',
  'field-line': 'gray-7',
  'disabled-ink': 'gray-8',
  'switch-knob': { light: '#ffffff', dark: 'gray-12' },
  'ledger-green': 'good-11',
  'ledger-green-soft': 'good-3',
  'overdraft-red': 'bad-11',
  'overdraft-red-soft': 'bad-3',
  'overdraft-red-tint': 'bad-2',
  'overdraft-red-edge': 'bad-6',
  'cushion-amber': 'warn-11',
  'cushion-amber-soft': 'warn-3',
  'cushion-amber-tint': 'warn-2',
  'cushion-amber-edge': 'warn-6',
  'series-cash': 'chart-cash',
  'series-savings': 'chart-save',
  'series-debt': 'chart-debt',
  'series-trip': 'chart-trip',
  'series-wish': 'chart-wish',
};

/**
 * The colour a DESIGN.md name should have.
 * @param {string} name A key of the front matter's `colors`.
 * @returns {string|undefined} `#rrggbb`, or undefined for a name the brand does not map.
 */
export function designColour(name) {
  const theme = name.endsWith('-dark') ? 'dark' : 'light';
  const step = DESIGN_COLOURS[name.replace(/-dark$/, '')];
  const pick = typeof step === 'object' ? step[theme] : step;
  if (pick === undefined) {
    return undefined;
  }
  return pick.startsWith('#') ? pick : themes[theme][pick];
}

test('DESIGN.md front matter colours are the generated palette (spec and code agree)', () => {
  const front = fs.readFileSync(new URL('../../DESIGN.md', import.meta.url), 'utf8').split(/^---$/m)[1];
  const block = front.slice(front.indexOf('colors:'), front.indexOf('typography:'));
  const colours = [...block.matchAll(/^ {2}([\w-]+): "(#[0-9a-f]{6})"/gm)];
  assert.ok(colours.length > 0, 'DESIGN.md has a colors block');
  for (const [, name, value] of colours) {
    assert.equal(value, designColour(name), `DESIGN.md ${name}`);
  }
});
