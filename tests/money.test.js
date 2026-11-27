import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseAmount, toCents, sumCents, monthKey, totalsForMonth,
  spentByCategory, monthsPresent, formatUSD, monthLabel, daysBetween,
} from '../app/money.js';

test('parseAmount accepts the formats people type', () => {
  assert.equal(parseAmount('1234.56'), 123456);
  assert.equal(parseAmount('1,234.56'), 123456);
  assert.equal(parseAmount('1.234,56'), 123456);
  assert.equal(parseAmount('$45'), 4500);
  assert.equal(parseAmount('45'), 4500);
  assert.equal(parseAmount(' 12,5 '), 1250);
  assert.equal(parseAmount('-20'), -2000);
  assert.equal(parseAmount(9.99), 999);
});

test('parseAmount rejects junk instead of guessing', () => {
  assert.ok(Number.isNaN(parseAmount('')));
  assert.ok(Number.isNaN(parseAmount('abc')));
  assert.ok(Number.isNaN(parseAmount('12.34.56')));
  assert.ok(Number.isNaN(parseAmount(null)));
  assert.ok(Number.isNaN(parseAmount(undefined)));
});

test('toCents rounds once, at the boundary', () => {
  assert.equal(toCents(10.005), 1001); // 10.005 * 100 = 1000.5 -> 1001
  assert.equal(toCents(0.1 + 0.2), 30); // float dust does not leak through
});

test('sumCents ignores malformed rows instead of poisoning the sum', () => {
  assert.equal(sumCents([{ amountCents: 100 }, { amountCents: NaN }, { amountCents: 50 }]), 150);
  assert.equal(sumCents([100, 200, 300]), 600);
  assert.equal(sumCents([]), 0);
});

test('monthKey pulls the month out of a date', () => {
  assert.equal(monthKey('2026-11-14'), '2026-11');
  assert.equal(monthKey('not-a-date'), null);
  assert.equal(monthKey(null), null);
});

const sample = [
  { date: '2026-11-01', category: 'Housing', amountCents: 165000, type: 'expense' },
  { date: '2026-11-03', category: 'Groceries', amountCents: 13240, type: 'expense' },
  { date: '2026-11-01', category: 'Income', amountCents: 485000, type: 'income' },
  { date: '2026-10-20', category: 'Groceries', amountCents: 5000, type: 'expense' },
];

test('totalsForMonth counts only that month', () => {
  assert.deepEqual(totalsForMonth(sample, '2026-11'), { income: 485000, spent: 178240 });
  assert.deepEqual(totalsForMonth(sample, '2026-10'), { income: 0, spent: 5000 });
});

test('spentByCategory groups expenses', () => {
  assert.deepEqual(spentByCategory(sample, '2026-11'), { Housing: 165000, Groceries: 13240 });
});

test('monthsPresent lists newest first', () => {
  assert.deepEqual(monthsPresent(sample), ['2026-11', '2026-10']);
});

test('formatUSD groups thousands and signs negatives', () => {
  assert.equal(formatUSD(123456), '$1,234.56');
  assert.equal(formatUSD(0), '$0.00');
  assert.equal(formatUSD(-1234), '-$12.34');
  assert.equal(formatUSD(100000000), '$1,000,000.00');
});

test('monthLabel spells the month out', () => {
  assert.equal(monthLabel('2026-11'), 'November 2026');
  assert.equal(monthLabel('2026-02'), 'February 2026');
});

test('daysBetween counts whole days', () => {
  assert.equal(daysBetween('2026-11-18', '2026-11-27'), 9);
  assert.equal(daysBetween('2026-11-28', '2026-11-27'), -1);
  assert.equal(daysBetween('2026-11-27', '2026-11-27'), 0);
});
