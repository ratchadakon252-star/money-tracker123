import type { BudgetLimits, Transaction, TxType } from '../types';
import { monthOf } from './dates';

export interface Totals {
  income: number;
  expense: number;
  net: number;
}

export function totals(txs: readonly Transaction[]): Totals {
  let income = 0;
  let expense = 0;
  for (const t of txs) {
    if (t.type === 'income') income += t.amount;
    else expense += t.amount;
  }
  return { income, expense, net: income - expense };
}

export function inMonth(txs: readonly Transaction[], monthKey: string): Transaction[] {
  return txs.filter((t) => monthOf(t.date) === monthKey);
}

export interface CategoryTotal {
  category: string;
  amount: number;
  /** 0..1 of the type's total */
  share: number;
}

export function byCategory(txs: readonly Transaction[], type: TxType): CategoryTotal[] {
  const sums = new Map<string, number>();
  let all = 0;
  for (const t of txs) {
    if (t.type !== type) continue;
    sums.set(t.category, (sums.get(t.category) ?? 0) + t.amount);
    all += t.amount;
  }
  return [...sums.entries()]
    .map(([category, amount]) => ({ category, amount, share: all ? amount / all : 0 }))
    .sort((a, b) => b.amount - a.amount || a.category.localeCompare(b.category));
}

export interface DayGroup {
  date: string;
  items: Transaction[];
  income: number;
  expense: number;
}

/** Newest day first; inside a day, newest entry first. */
export function groupByDay(txs: readonly Transaction[]): DayGroup[] {
  const days = new Map<string, Transaction[]>();
  for (const t of txs) {
    const list = days.get(t.date);
    if (list) list.push(t);
    else days.set(t.date, [t]);
  }
  return [...days.entries()]
    .sort(([a], [b]) => (a < b ? 1 : a > b ? -1 : 0))
    .map(([date, items]) => {
      items.sort((a, b) => b.createdAt - a.createdAt || (a.id < b.id ? 1 : -1));
      const t = totals(items);
      return { date, items, income: t.income, expense: t.expense };
    });
}

export interface MonthTotal extends Totals {
  month: number;
}

export function yearByMonth(txs: readonly Transaction[], year: number): MonthTotal[] {
  const rows: MonthTotal[] = Array.from({ length: 12 }, (_, i) => ({
    month: i + 1,
    income: 0,
    expense: 0,
    net: 0,
  }));
  const prefix = `${year}-`;
  for (const t of txs) {
    if (!t.date.startsWith(prefix)) continue;
    const row = rows[Number(t.date.slice(5, 7)) - 1];
    if (!row) continue;
    if (t.type === 'income') row.income += t.amount;
    else row.expense += t.amount;
  }
  for (const r of rows) r.net = r.income - r.expense;
  return rows;
}

export type BudgetState = 'ok' | 'near' | 'over';

export interface BudgetRow {
  category: string;
  limit: number;
  spent: number;
  left: number;
  ratio: number;
  state: BudgetState;
}

/** Near = 80% used or more. Only categories that have a limit are listed. */
export function budgetRows(monthTxs: readonly Transaction[], limits: BudgetLimits): BudgetRow[] {
  const spent = new Map(byCategory(monthTxs, 'expense').map((c) => [c.category, c.amount]));
  return Object.entries(limits)
    .filter(([, limit]) => limit > 0)
    .map(([category, limit]) => {
      const s = spent.get(category) ?? 0;
      const ratio = s / limit;
      const state: BudgetState = ratio > 1 ? 'over' : ratio >= 0.8 ? 'near' : 'ok';
      return { category, limit, spent: s, left: limit - s, ratio, state };
    })
    .sort((a, b) => b.ratio - a.ratio);
}

export interface DayPoint {
  day: number;
  date: string;
  income: number;
  expense: number;
  /** Money left so far this month (running income - expense). */
  balance: number;
}

/** One point per day of the month, so charts have no gaps. */
export function dailySeries(monthTxs: readonly Transaction[], monthKey: string): DayPoint[] {
  const [y, m] = monthKey.split('-').map(Number);
  const days = new Date(y ?? 2000, m ?? 1, 0).getDate();
  const points: DayPoint[] = Array.from({ length: days }, (_, i) => ({
    day: i + 1,
    date: `${monthKey}-${String(i + 1).padStart(2, '0')}`,
    income: 0,
    expense: 0,
    balance: 0,
  }));
  for (const t of monthTxs) {
    if (monthOf(t.date) !== monthKey) continue;
    const p = points[Number(t.date.slice(8, 10)) - 1];
    if (!p) continue;
    if (t.type === 'income') p.income += t.amount;
    else p.expense += t.amount;
  }
  let run = 0;
  for (const p of points) {
    run += p.income - p.expense;
    p.balance = run;
  }
  return points;
}

export interface MonthPoint extends Totals {
  month: string;
  /** Running total of `net` from the first month in the list. */
  saved: number;
}

/** `count` months ending at `endMonth`, oldest first. */
export function monthSeries(txs: readonly Transaction[], endMonth: string, count: number): MonthPoint[] {
  const keys: string[] = [];
  const [ey, em] = endMonth.split('-').map(Number);
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(ey ?? 2000, (em ?? 1) - 1 - i, 1);
    keys.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  }
  const map = new Map(keys.map((k) => [k, { income: 0, expense: 0 }]));
  for (const t of txs) {
    const row = map.get(monthOf(t.date));
    if (!row) continue;
    if (t.type === 'income') row.income += t.amount;
    else row.expense += t.amount;
  }
  let saved = 0;
  return keys.map((month) => {
    const r = map.get(month)!;
    const net = r.income - r.expense;
    saved += net;
    return { month, income: r.income, expense: r.expense, net, saved };
  });
}

/** Spending by weekday, Monday first. `days` = how many of that weekday had spending. */
export function weekdaySpend(txs: readonly Transaction[]): { dow: number; total: number; days: number }[] {
  const order = [1, 2, 3, 4, 5, 6, 0];
  const total = new Map<number, number>();
  const dates = new Map<number, Set<string>>();
  for (const t of txs) {
    if (t.type !== 'expense') continue;
    const [y, m, d] = t.date.split('-').map(Number);
    const dow = new Date(y ?? 2000, (m ?? 1) - 1, d ?? 1).getDay();
    total.set(dow, (total.get(dow) ?? 0) + t.amount);
    const set = dates.get(dow) ?? new Set<string>();
    set.add(t.date);
    dates.set(dow, set);
  }
  return order.map((dow) => ({ dow, total: total.get(dow) ?? 0, days: dates.get(dow)?.size ?? 0 }));
}

/** Change from `prev` to `curr` as a ratio (0.25 = up 25%). null when there was nothing before. */
export function change(curr: number, prev: number): number | null {
  if (prev === 0) return null;
  return (curr - prev) / prev;
}

export function biggestExpense(txs: readonly Transaction[]): Transaction | null {
  let best: Transaction | null = null;
  for (const t of txs) if (t.type === 'expense' && (!best || t.amount > best.amount)) best = t;
  return best;
}

/**
 * Average spending per day. Counts days up to today for the running month,
 * every day for a past month, and is null for a month that has not started.
 */
export function avgPerDay(monthTxs: readonly Transaction[], monthKey: string, today: string): number | null {
  const [y, m] = monthKey.split('-').map(Number);
  const days = new Date(y ?? 2000, m ?? 1, 0).getDate();
  const thisMonth = monthOf(today);
  const count = monthKey < thisMonth ? days : monthKey === thisMonth ? Number(today.slice(8, 10)) : 0;
  if (count === 0) return null;
  return Math.round(totals(monthTxs).expense / count);
}

/** Share of income kept. null when there is no income, so we never show "-∞%". */
export function savingsRate(t: Totals): number | null {
  if (t.income <= 0) return null;
  return t.net / t.income;
}
