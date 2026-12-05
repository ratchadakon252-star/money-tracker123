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

/** Share of income kept. null when there is no income, so we never show "-∞%". */
export function savingsRate(t: Totals): number | null {
  if (t.income <= 0) return null;
  return t.net / t.income;
}
