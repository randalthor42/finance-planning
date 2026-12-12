/**
 * @file Lets the unit tests (plain Node) import .jsx files: registers jsxHooks.js, which compiles them with esbuild
 * the same way the build does (vite.config.js: jsxFactory h, jsxFragment Fragment). Loaded by `npm test`
 * (node --import ./tests/unit/helpers/jsx.js).
 */
import { register } from 'node:module';

register('./jsxHooks.js', import.meta.url);
