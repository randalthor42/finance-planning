/**
 * @file Unit tests for the loan schedule. Run with: npm test
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { normPlan } from '../../src/models/plan.js';
import { extraPaymentGain, loanCalc, payoffGain, payoffPlan } from '../../src/logic/loans.js';
import { M } from '../../src/core/dates.js';
import { r2 } from '../../src/core/util.js';

const loanFrom = fields => normPlan({ loans: [{ name: 'Test loan', first: '2027-01', ...fields }] }).loans[0];

test('nothing to borrow gives no schedule', () => {
  assert.equal(loanCalc(loanFrom({ amount: 0, rate: 5, term: 12 })), null);
});

test('an interest-free loan is the amount divided by the months', () => {
  const result = loanCalc(loanFrom({ amount: 1200, rate: 0, term: 12 }));
  assert.equal(r2(result.pay), 100);
  assert.equal(result.sch.length, 12);
  assert.equal(r2(result.int), 0);
  assert.equal(r2(result.sch[11].b), 0);
});

test('a loan with interest is fully paid off at the end of its term', () => {
  const result = loanCalc(loanFrom({ amount: 10000, rate: 6, term: 12 }));
  assert.equal(r2(result.pay), 860.66);
  assert.equal(result.sch.length, 12);
  assert.ok(result.sch[11].b < 0.01);
  assert.equal(r2(result.int), r2(result.pay * 12 - 10000));
});

test('extra payments shorten the loan and save interest', () => {
  const plain = loanCalc(loanFrom({ amount: 10000, rate: 6, term: 24 }));
  const faster = loanCalc(loanFrom({ amount: 10000, rate: 6, term: 24, extra: 200 }));
  assert.ok(faster.sch.length < plain.sch.length);
  assert.ok(faster.int < plain.int);
  assert.equal(faster.saved, 24 - faster.sch.length);
});

test('a financed opening fee is added to what you borrow', () => {
  const result = loanCalc(loanFrom({ amount: 1000, rate: 0, term: 10, feePct: 10, feeFin: true }));
  // the fee is 10% of the whole loan, so the loan is 1000 / 0.9
  assert.equal(r2(result.P), 1111.11);
  assert.equal(r2(result.fee), 111.11);
});

/* --- paying loans off faster: one answer on every page (Overview tip and the Loans payoff planner) --- */

const twoLoans = () =>
  normPlan({
    loans: [
      { name: 'Car', amount: 9000, rate: 7, term: 48, first: '2026-01' },
      { name: 'Sofa', amount: 1500, rate: 12, term: 24, first: '2026-06' },
    ],
  });

test('the extra-payment gain is the sum the payoff planner shows, highest interest first', () => {
  const plan = twoLoans();
  const fromK = M.parse('2026-11');
  const base = payoffPlan(plan, fromK, 0, null);
  const faster = payoffPlan(plan, fromK, 50, 'avalanche');
  const gain = extraPaymentGain(plan, fromK, 50);
  assert.deepEqual({ saved: gain.saved, sooner: gain.sooner }, payoffGain(base, faster));
  assert.equal(gain.count, 2);
  assert.ok(gain.saved > 0);
  assert.ok(gain.sooner > 0);
});

test('the extra-payment gain does not count payments already made', () => {
  const plan = normPlan({ loans: [{ name: 'Car', amount: 9000, rate: 7, term: 48, first: '2026-01' }] });
  const L = plan.loans[0];
  // paying 50 more from the very first month: the old Overview tip counted this, payments already made included
  const fromStart = loanCalc(L).int - loanCalc({ ...L, extra: L.extra + 50 }).int;
  const fromNow = extraPaymentGain(plan, M.parse('2026-11'), 50);
  assert.ok(fromNow.saved > 0);
  assert.ok(fromNow.saved < fromStart, 'starting later saves less');
});
