/**
 * @file The design system catalogue (`#/ds`): every token and every component in each of its states, with a theme
 * switch. Development and test builds only: main.js registers it under `import.meta.env.DEV` or the test mode, so the
 * normal build drops this file. Not translated (it is a tool for developers); its own looks are inline styles, so no
 * stylesheet ships for it.
 */
import { btn } from '../components/button.js';
import { h, Fragment } from '../dom.js';
import { ICON_NAMES } from '../icons.js';
import { V } from '../views/registry.js';
import {
  COLUMN_COUNTS,
  Columns,
  Grid,
  ICON_SIZES,
  Icon,
  Inline,
  Page,
  Spacer,
  Split,
  Stack,
  TEXT_ROLES,
  Text,
} from './index.js';

/** The interface colours (DESIGN_SYSTEM.md §4.2), as their token names. */
const COLOURS = [
  'canvas',
  'surface',
  'recessed',
  'sunken',
  'scrim',
  'text',
  'text-muted',
  'text-disabled',
  'border',
  'border-strong',
  'accent',
  'accent-text',
  'accent-soft',
  'good',
  'good-soft',
  'bad',
  'bad-soft',
  'warn',
  'warn-soft',
];
/** The palette's roles (design/palette.json), each a scale of 12 steps. */
const ROLES = ['gray', 'accent', 'good', 'bad', 'warn'];
/** The chart colours. */
const CHARTS = ['cash', 'save', 'debt', 'trip', 'wish'];
/** The spacing steps, in order. */
const SPACES = ['half', 0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
/** The radius tokens. */
const RADII = ['sm', 'md', 'lg', 'xl', 'pill'];
/** Sample text for each type role. */
const SAMPLES = {
  display: 'Runway',
  headline: 'Overview',
  figure: '€1,775',
  'figure-sm': '€2,400',
  title: 'Next to pay',
  body: 'What is past its date first, then what is still to pay.',
  strong: 'Rent',
  small: 'Mon 2 Nov · Housing',
  caption: '€17/day for 21 days',
  label: 'Bills and living costs',
};

/** A box that shows where a layout child is. */
const BOX = 'padding: var(--space-2); border-radius: var(--radius-md); background: var(--color-recessed);';

/**
 * A card of the catalogue.
 * @param {{ title: string, children?: Array<Node> }} props
 * @returns {HTMLElement}
 */
function Section({ title, children }) {
  return (
    <section class="card" data-ds={title}>
      <Stack gap={4}>
        <h2>{title}</h2>
        {children}
      </Stack>
    </section>
  );
}

/**
 * A colour, with its token's name.
 * @param {{ token: string }} props A custom property, with its dashes (`--color-accent`).
 * @returns {HTMLElement}
 */
function Swatch({ token }) {
  const style = `height: 2.5rem; border-radius: var(--radius-md); border: var(--border); background: var(${token})`;
  return (
    <Stack gap={1}>
      <div style={style} />
      <Text role="caption">{token}</Text>
    </Stack>
  );
}

/**
 * A labelled box of a layout demo.
 * @param {{ label: string, tall?: boolean }} props `tall` makes it taller, to show how columns fill.
 * @returns {HTMLElement}
 */
function Box({ label, tall = false }) {
  return (
    <div style={tall ? BOX + ' min-height: 6rem;' : BOX} data-box={label}>
      {label}
    </div>
  );
}

/**
 * One palette role: its 12 steps.
 * @param {{ role: string }} props
 * @returns {HTMLElement}
 */
function Scale({ role }) {
  const steps = Array.from({ length: 12 }, (_, index) => <Swatch token={`--${role}-${index + 1}`} />);
  return <Grid min="4rem">{steps}</Grid>;
}

/**
 * A spacing step drawn as a bar of its width.
 * @param {{ step: number|string }} props
 * @returns {HTMLElement}
 */
function SpaceBar({ step }) {
  const bar = `height: 1rem; width: var(--space-${step}); background: var(--color-accent)`;
  return (
    <Inline>
      <Text role="caption">{`--space-${step}`}</Text>
      <div style={bar} />
    </Inline>
  );
}

/**
 * A radius drawn on a box.
 * @param {{ name: string }} props
 * @returns {HTMLElement}
 */
function RadiusBox({ name }) {
  const style = `${BOX} height: 3rem; border-radius: var(--radius-${name})`;
  return (
    <Stack gap={1}>
      <div style={style} />
      <Text role="caption">{`--radius-${name}`}</Text>
    </Stack>
  );
}

/**
 * An icon with its name.
 * @param {{ name: string }} props
 * @returns {HTMLElement}
 */
function IconSample({ name }) {
  return (
    <Stack gap={1} align="center">
      <Icon name={name} />
      <Text role="caption">{name}</Text>
    </Stack>
  );
}

/** @returns {HTMLElement} The interface colours, the palette and the chart colours. */
function Colours() {
  return (
    <Section title="Colours">
      <Grid min="8rem">
        {COLOURS.map(name => (
          <Swatch token={`--color-${name}`} />
        ))}
      </Grid>
      {ROLES.map(role => (
        <Scale role={role} />
      ))}
      <Grid min="8rem">
        {CHARTS.map(name => (
          <Swatch token={`--chart-${name}`} />
        ))}
      </Grid>
    </Section>
  );
}

/** @returns {HTMLElement} Spacing steps and radii. */
function Scales() {
  return (
    <Section title="Space and radius">
      <Stack gap={2}>
        {SPACES.map(step => (
          <SpaceBar step={step} />
        ))}
      </Stack>
      <Grid min="7rem">
        {RADII.map(name => (
          <RadiusBox name={name} />
        ))}
      </Grid>
    </Section>
  );
}

/** @returns {HTMLElement} Every type role, the utilities and the focus ring. */
function Type() {
  const roles = TEXT_ROLES.map(role => (
    <Text role={role} as="div" num={role.startsWith('figure')}>
      {SAMPLES[role]}
    </Text>
  ));
  return (
    <Section title="Type">
      <Stack gap={2}>{roles}</Stack>
      <div class="rw-truncate" style="max-width: 12rem" data-ds-truncate="">
        A line too long for its box ends with an ellipsis.
      </div>
      <Inline>
        <span>Read aloud, not shown:</span>
        <span class="rw-visually-hidden">hidden text</span>
      </Inline>
    </Section>
  );
}

/** @returns {HTMLElement} Every icon, and the three sizes. */
function Icons() {
  return (
    <Section title="Icons">
      <Inline gap={4}>
        {ICON_SIZES.map(size => (
          <Icon name="target" size={size} label={`target, ${size}`} />
        ))}
      </Inline>
      <Grid min="6rem">
        {ICON_NAMES.map(name => (
          <IconSample name={name} />
        ))}
      </Grid>
    </Section>
  );
}

/** @returns {HTMLElement} Each layout primitive with boxes in it. */
function Layouts() {
  return (
    <Section title="Layout">
      <Stack gap={2}>
        <Box label="Stack 1" />
        <Box label="Stack 2" />
      </Stack>
      <Inline>
        <Box label="Inline 1" />
        <Box label="Inline 2" />
        <Spacer />
        <Box label="Inline end" />
      </Inline>
      <Split>
        <Box label="Split main" />
        <Box label="Split side" />
      </Split>
      <Split sideFirst>
        <Box label="Side-first main" />
        <Box label="Side-first side" />
      </Split>
      {COLUMN_COUNTS.map(count => (
        <LayoutColumns count={count} />
      ))}
      <Grid>
        {[1, 2, 3, 4, 5].map(index => (
          <Box label={`Grid ${index}`} />
        ))}
      </Grid>
    </Section>
  );
}

/**
 * Columns with boxes of different heights.
 * @param {{ count: number }} props
 * @returns {HTMLElement}
 */
function LayoutColumns({ count }) {
  return (
    <Columns count={count}>
      <Box label={`Columns ${count}: tall`} tall />
      <Box label={`Columns ${count}: 2`} />
      <Box label={`Columns ${count}: 3`} />
      <Box label={`Columns ${count}: 4`} tall />
    </Columns>
  );
}

/**
 * Sets the theme until the app next draws itself (Settings keeps the real choice).
 * @param {'light'|'dark'} theme
 * @returns {void}
 */
function showTheme(theme) {
  document.documentElement.dataset.theme = theme;
}

/** @returns {Array<Node>} The catalogue page. */
function Catalogue() {
  const actions = (
    <>
      {btn('Light', () => showTheme('light'))}
      {btn('Dark', () => showTheme('dark'))}
    </>
  );
  return (
    <Page title="Design system" subtitle="Every token and component, in every state." actions={actions}>
      <Colours />
      <Scales />
      <Type />
      <Icons />
      <Layouts />
    </Page>
  );
}

/**
 * Adds the catalogue page (`#/ds`). Called by main.js in development and test builds only.
 * @returns {void}
 */
export function registerCatalogue() {
  V.ds = () => <Catalogue />;
}
