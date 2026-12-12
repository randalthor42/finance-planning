/**
 * @file Node module hooks for the unit tests: a .jsx file is compiled by esbuild into plain JavaScript with h() calls,
 * exactly as Vite compiles it for the app (vite.config.js), and then loaded as an ES module.
 */
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { transform } from 'esbuild';

/**
 * Node's load hook: compiles .jsx files; every other file loads as Node normally would.
 * @param {string} url The module's address.
 * @param {object} context Node's load context.
 * @param {Function} nextLoad The next hook in the chain.
 * @returns {Promise<{ format: string, source: string, shortCircuit?: boolean }>}
 */
export async function load(url, context, nextLoad) {
  if (!url.startsWith('file:') || !url.endsWith('.jsx')) {
    return nextLoad(url, context);
  }
  const source = await readFile(fileURLToPath(url), 'utf8');
  const { code } = await transform(source, {
    loader: 'jsx',
    format: 'esm',
    jsx: 'transform',
    jsxFactory: 'h',
    jsxFragment: 'Fragment',
    sourcefile: fileURLToPath(url),
    sourcemap: 'inline',
  });
  return { format: 'module', source: code, shortCircuit: true };
}
