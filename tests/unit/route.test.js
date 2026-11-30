/**
 * @file Unit tests for page addresses (core/route.js): what Back and Forward move between. Run with: npm test
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readRoute, routeOf } from '../../src/core/route.js';
import { M } from '../../src/core/dates.js';

const PAGES = new Set(['overview', 'months', 'review', 'settings', 'tools', 'forecast', 'loans']);
const isView = view => PAGES.has(view);
const DEC = M.parse('2026-12');

test('a page, its month, the planner layout and a menu tab each have an address', () => {
  assert.equal(routeOf({ view: 'overview', month: DEC }), '#/overview');
  assert.equal(routeOf({ view: 'months', month: null, mview: 'list' }), '#/months');
  assert.equal(routeOf({ view: 'months', month: DEC, mview: 'days' }), '#/months/2026-12/days');
  assert.equal(routeOf({ view: 'review', month: DEC }), '#/review/2026-12');
  assert.equal(routeOf({ view: 'settings', month: null, stab: 'storage' }), '#/settings/storage');
});

test('an address reads back into the same page', () => {
  for (const ui of [
    { view: 'overview', month: null },
    { view: 'months', month: DEC, mview: 'calendar' },
    { view: 'months', month: null, mview: 'list' },
    { view: 'tools', month: null, ttab: 'afford' },
  ]) {
    assert.equal(routeOf({ ...ui, ...readRoute(routeOf(ui), isView) }), routeOf(ui));
  }
});

test('going back to "#/months" shows the current month by type, not the last one chosen', () => {
  assert.deepEqual(readRoute('#/months', isView), { view: 'months', month: null, mview: 'list' });
});

test('an unknown or mistyped address opens nothing, or the nearest page that makes sense', () => {
  assert.equal(readRoute('', isView), null);
  assert.equal(readRoute('#/nowhere', isView), null);
  assert.equal(readRoute('#/<script>', isView), null);
  assert.deepEqual(readRoute('#/months/2026-13/sideways', isView), { view: 'months', month: null, mview: 'list' });
  assert.deepEqual(readRoute('#/settings/<b>', isView), { view: 'settings' });
});
