/**
 * @file Unit tests for Runway's own ESLint rules (build/eslintRules.js): `jsx-max-depth` allows three levels of nesting
 * in one component and reports the element that opens a fourth. Run with: npm test
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Linter } from 'eslint';
import runway from '../../build/eslintRules.js';

const config = {
  files: ['**/*.jsx'],
  languageOptions: { ecmaVersion: 2022, sourceType: 'module', parserOptions: { ecmaFeatures: { jsx: true } } },
  plugins: { runway },
  rules: { 'runway/jsx-max-depth': 'error' },
};
/**
 * Lints one piece of JSX with the rule.
 * @param {string} code
 * @returns {import('eslint').Linter.LintMessage[]}
 */
const lint = code => new Linter().verify(code, config, { filename: 'view.jsx' });

test('three levels, with leaves inside the third, are fine (Page › Split › Stack › cards)', () => {
  const code = 'const V = () => <Page><Split><Stack><NextToPayCard /><p>{text}</p></Stack></Split></Page>;';
  assert.deepEqual(lint(code), []);
});

test('a fourth level that holds more markup is reported once, on the element that opens it', () => {
  const code = 'const V = () => <Page><Split><Stack><Card><p>a</p><p>b</p></Card></Stack></Split></Page>;';
  const messages = lint(code);
  assert.equal(messages.length, 1);
  assert.match(messages[0].message, /<Card>/);
});

test('fragments add no level', () => {
  const code = 'const V = () => <><Page><Split><Stack><Row /></Stack></Split></Page></>;';
  assert.deepEqual(lint(code), []);
});

test('markup in a callback inside the markup still counts as nested', () => {
  const code = 'const V = () => <Page><Stack><ul>{rows.map(r => <li><b>{r}</b></li>)}</ul></Stack></Page>;';
  assert.equal(lint(code).length, 1);
});

test('a named component starts again at level one', () => {
  const code = [
    'const Row = ({ r }) => <li><b>{r}</b></li>;',
    'const V = () => <Page><Stack><ul>{rows.map(r => <Row r={r} />)}</ul></Stack></Page>;',
  ].join('\n');
  assert.deepEqual(lint(code), []);
});

test('the limit can be set', () => {
  const strict = { ...config, rules: { 'runway/jsx-max-depth': ['error', { max: 1 }] } };
  const messages = new Linter().verify('const V = () => <a><b><c /></b></a>;', strict, { filename: 'v.jsx' });
  assert.equal(messages.length, 1);
});
