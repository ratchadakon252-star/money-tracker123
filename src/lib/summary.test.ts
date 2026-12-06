import { describe, expect, it } from 'vitest';
import type { Transaction } from '../types';
import {
  avgPerDay,
  biggestExpense,
  budgetRows,
  byCategory,
  change,
  dailySeries,
  groupByDay,
  inMonth,
  monthSeries,
  savingsRate,
  totals,
  weekdaySpend,
  yearByMonth,
} from './summary';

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

describe('dailySeries', () => {
  it('has one point per day and a running balance', () => {
    const pts = dailySeries(inMonth(data, '2026-12'), '2026-12');
    expect(pts).toHaveLength(31);
    expect(pts[0]).toMatchObject({ day: 1, income: 3000000, expense: 15000, balance: 2985000 });
    expect(pts[1]?.balance).toBe(2985000);
    expect(pts[2]?.expense).toBe(45000);
    expect(pts[30]?.balance).toBe(2940000);
  });
  it('knows February length', () => {
    expect(dailySeries([], '2028-02')).toHaveLength(29);
    expect(dailySeries([], '2026-02')).toHaveLength(28);
  });
});

describe('monthSeries', () => {
  it('goes back across a year and adds up savings', () => {
    const rows = monthSeries(data, '2027-01', 3);
    expect(rows.map((r) => r.month)).toEqual(['2026-11', '2026-12', '2027-01']);
    expect(rows[0]?.saved).toBe(-99900);
    expect(rows[1]?.saved).toBe(-99900 + 2940000);
    expect(rows[2]?.net).toBe(0);
  });
});

describe('weekdaySpend', () => {
  it('starts on Monday and counts days with spending', () => {
    // 2026-12-01 is a Tuesday, 2026-12-03 a Thursday.
    const w = weekdaySpend(inMonth(data, '2026-12'));
    expect(w.map((x) => x.dow)).toEqual([1, 2, 3, 4, 5, 6, 0]);
    expect(w[1]).toEqual({ dow: 2, total: 15000, days: 1 });
    expect(w[3]).toEqual({ dow: 4, total: 45000, days: 1 });
    expect(w[0]?.total).toBe(0);
  });
});

describe('change, biggestExpense, avgPerDay', () => {
  it('change is null with nothing before', () => {
    expect(change(100, 0)).toBeNull();
    expect(change(150, 100)).toBeCloseTo(0.5);
    expect(change(50, 100)).toBeCloseTo(-0.5);
  });
  it('finds the biggest expense, never income', () => {
    expect(biggestExpense(inMonth(data, '2026-12'))?.amount).toBe(40000);
    expect(biggestExpense([])).toBeNull();
  });
  it('averages by days so far, whole month, or not yet', () => {
    const month = inMonth(data, '2026-12');
    expect(avgPerDay(month, '2026-12', '2026-12-05')).toBe(12000);
    expect(avgPerDay(month, '2026-12', '2027-01-10')).toBe(Math.round(60000 / 31));
    expect(avgPerDay(month, '2026-12', '2026-11-20')).toBeNull();
  });
});

describe('savingsRate', () => {
  it('is null with no income instead of a crazy percent', () => {
    expect(savingsRate({ income: 0, expense: 500, net: -500 })).toBeNull();
    expect(savingsRate({ income: 1000, expense: 250, net: 750 })).toBe(0.75);
  });
});
