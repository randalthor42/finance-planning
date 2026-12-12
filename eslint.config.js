import js from '@eslint/js';
import globals from 'globals';
import runway from './build/eslintRules.js';

/** Lint rules: catch real mistakes (undefined names, unused code), leave formatting to Prettier. */
export default [
  { ignores: ['src/vendor/**'] }, // libraries copied as they are (src/vendor/README.md)
  js.configs.recommended,
  {
    files: ['src/**/*.js', 'src/**/*.jsx', 'tests/unit/**/*.js', 'build/**/*.js'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: { ...globals.browser, ...globals.node },
      /** UI files may be JSX, compiled to h() (vite.config.js) */
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    rules: {
      'no-unused-vars': ['error', { args: 'none', caughtErrors: 'none' }],
      'no-var': 'error',
      'one-var': ['error', 'never'], // one declaration per statement: easier to read, diff and debug
      curly: ['error', 'all'],
      'prefer-const': 'error',
      eqeqeq: ['error', 'always', { null: 'ignore' }],
      'no-empty': ['error', { allowEmptyCatch: true }],
      'no-control-regex': 'off', // control characters are stripped from user text on purpose
      'preserve-caught-error': 'off',
    },
  },
  {
    /**
     * JSX files: h and Fragment are used by every tag, which the compiler turns into h() calls (vite.config.js), and
     * views stay readable: at most three levels of nesting in one component (DESIGN_SYSTEM.md §7.5).
     */
    files: ['src/**/*.jsx'],
    plugins: { runway },
    rules: {
      'no-unused-vars': ['error', { args: 'none', caughtErrors: 'none', varsIgnorePattern: '^(h|Fragment)$' }],
      'runway/jsx-max-depth': 'error',
      'no-nested-ternary': 'error',
    },
  },
];
