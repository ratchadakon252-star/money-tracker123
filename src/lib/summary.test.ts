import { describe, expect, it } from 'vitest';
import type { Transaction } from '../types';
import { budgetRows, byCategory, groupByDay, inMonth, savingsRate, totals, yearByMonth } from './summary';

let n = 0;
const tx = (p: Partial<Transaction>): Transaction => ({
  id: `t${++n}`,
  type: 'expense',
  amount: 100,
  category: 'food',
  note: '',
  date: '2026-12-05',
  createdAt: n,
  updatedAt: n,
  ...p,
});

const data = [
  tx({ type: 'income', amount: 3000000, category: 'salary', date: '2026-12-01' }),
  tx({ amount: 15000, category: 'food', date: '2026-12-01' }),
  tx({ amount: 5000, category: 'food', date: '2026-12-03' }),
  tx({ amount: 40000, category: 'transport', date: '2026-12-03' }),
  tx({ amount: 99900, category: 'food', date: '2026-11-30' }),
];

describe('totals', () => {
  it('sums in satang', () => {
    expect(totals(inMonth(data, '2026-12'))).toEqual({ income: 3000000, expense: 60000, net: 2940000 });
  });
  it('is zero for nothing', () => {
    expect(totals([])).toEqual({ income: 0, expense: 0, net: 0 });
  });
});

describe('byCategory', () => {
  it('sorts biggest first with shares that add to 1', () => {
    const rows = byCategory(inMonth(data, '2026-12'), 'expense');
    expect(rows.map((r) => r.category)).toEqual(['transport', 'food']);
    expect(rows[1]?.amount).toBe(20000);
    expect(rows.reduce((s, r) => s + r.share, 0)).toBeCloseTo(1);
  });
});

describe('groupByDay', () => {
  it('puts the newest day and newest entry first', () => {
    const days = groupByDay(inMonth(data, '2026-12'));
    expect(days.map((d) => d.date)).toEqual(['2026-12-03', '2026-12-01']);
    expect(days[0]?.items.map((i) => i.category)).toEqual(['transport', 'food']);
    expect(days[1]?.income).toBe(3000000);
  });
});

describe('yearByMonth', () => {
  it('fills 12 months and skips other years', () => {
    const rows = yearByMonth([...data, tx({ date: '2025-12-31', amount: 7 })], 2026);
    expect(rows).toHaveLength(12);
    expect(rows[10]?.expense).toBe(99900);
    expect(rows[11]?.net).toBe(2940000);
    expect(rows[0]?.expense).toBe(0);
  });
});

describe('budgetRows', () => {
  it('marks ok, near (80%+) and over', () => {
    const month = inMonth(data, '2026-12');
    const rows = budgetRows(month, { food: 25000, transport: 30000, health: 10000, fun: 0 });
    const by = Object.fromEntries(rows.map((r) => [r.category, r]));
    expect(by.food?.state).toBe('near');
    expect(by.transport?.state).toBe('over');
    expect(by.transport?.left).toBe(-10000);
    expect(by.health?.state).toBe('ok');
    expect(by.fun).toBeUndefined();
    expect(rows[0]?.category).toBe('transport');
  });
});

describe('savingsRate', () => {
  it('is null with no income instead of a crazy percent', () => {
    expect(savingsRate({ income: 0, expense: 500, net: -500 })).toBeNull();
    expect(savingsRate({ income: 1000, expense: 250, net: 750 })).toBe(0.75);
  });
});
