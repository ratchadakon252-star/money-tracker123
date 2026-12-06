/*
 * Advice the app works out itself. Every rule only speaks when the data is enough,
 * and every number in a sentence comes straight from what the user wrote down.
 * Nothing leaves the device and nothing is guessed.
 */
import type { BudgetLimits, Transaction } from '../types';
import { categoryOf } from './categories';
import { addMonths, daysInMonth, monthOf } from './dates';
import { formatBaht } from './money';
import { byCategory, inMonth, totals } from './summary';

export type Tone = 'warn' | 'good' | 'info';

export interface Tip {
  id: string;
  tone: Tone;
  title: string;
  /** What to do about it. Always something the user can act on next month or today. */
  action?: string;
}

export interface TipInput {
  month: string;
  items: readonly Transaction[];
  limits: BudgetLimits;
  today: string;
  goal?: string;
}

export interface TipResult {
  /** "running" = the month is today's month, numbers are so far. */
  kind: 'past' | 'running' | 'future';
  /** Day of the month the numbers go up to. */
  uptoDay: number;
  tips: Tip[];
  /** When there is too little to say anything sure. */
  needMore: number;
}

export const MIN_ENTRIES = 5;
const MIN_CHANGE = 30000; // ฿300: smaller swings are noise, not news.
const MAX_TIPS = 6;

const b = (s: number) => `฿${formatBaht(Math.round(s))}`;
const pct = (r: number) => `${Math.round(r * 100)}%`;
const catName = (id: string) => categoryOf(id, 'expense').name;

/** Entries on or before day `day` of the month. Used to compare like with like. */
function uptoDay(txs: readonly Transaction[], day: number): Transaction[] {
  return txs.filter((t) => Number(t.date.slice(8, 10)) <= day);
}

export function monthTips(input: TipInput): TipResult {
  const { month, items, limits, today, goal } = input;
  const thisMonth = monthOf(today);
  const [y, m] = month.split('-').map(Number);
  const dim = daysInMonth(y ?? 2000, m ?? 1);
  const kind: TipResult['kind'] = month < thisMonth ? 'past' : month === thisMonth ? 'running' : 'future';
  const day = kind === 'running' ? Number(today.slice(8, 10)) : dim;

  const cur = inMonth(items, month);
  const result: TipResult = { kind, uptoDay: day, tips: [], needMore: 0 };
  if (kind === 'future') return result;
  if (cur.length < MIN_ENTRIES) {
    result.needMore = MIN_ENTRIES - cur.length;
    return result;
  }

  const t = totals(cur);
  const tips: Tip[] = [];
  const cats = byCategory(cur, 'expense');
  const top = cats[0];

  // 1. Income vs spending.
  if (t.income === 0 && t.expense > 0) {
    tips.push({
      id: 'no-income',
      tone: 'info',
      title: 'เดือนนี้ยังไม่มีรายรับ',
      action: 'จดรายรับด้วย แอปจะบอกได้ว่าเหลือเท่าไร',
    });
  } else if (t.net < 0) {
    tips.push({
      id: 'overspend',
      tone: 'warn',
      title: `จ่ายเกินรายรับ ${b(-t.net)}`,
      action: top ? `เริ่มที่${catName(top.category)} ซึ่งจ่ายมากสุด ${b(top.amount)} (${pct(top.share)})` : undefined,
    });
  }

  // 2. Savings rate (only with income).
  if (t.income > 0 && t.net >= 0) {
    const rate = t.net / t.income;
    if (rate >= 0.2) {
      tips.push({ id: 'save-good', tone: 'good', title: `เก็บได้ ${pct(rate)} ของรายรับ (${b(t.net)})`, action: 'ดีกว่าเกณฑ์ 20% ทำแบบนี้ต่อ' });
    } else if (rate < 0.1) {
      tips.push({
        id: 'save-low',
        tone: 'warn',
        title: `เก็บได้ ${pct(rate)} ของรายรับ`,
        action: `ลองกันเงินเก็บไว้ก่อนใช้ 10% คือ ${b(t.income * 0.1)} ต่อเดือน`,
      });
    } else {
      tips.push({
        id: 'save-mid',
        tone: 'info',
        title: `เก็บได้ ${pct(rate)} ของรายรับ (${b(t.net)})`,
        action: `อีก ${b(t.income * 0.2 - t.net)} จะถึง 20%`,
      });
    }
  }

  // 3. Category changes vs last month, same number of days so a half month is never compared with a full one.
  const prevMonth = addMonths(month, -1);
  const prevAll = inMonth(items, prevMonth);
  if (prevAll.some((x) => x.type === 'expense')) {
    const [py, pm] = prevMonth.split('-').map(Number);
    const prevDays = Math.min(day, daysInMonth(py ?? 2000, pm ?? 1));
    const prev = new Map(byCategory(uptoDay(prevAll, prevDays), 'expense').map((c) => [c.category, c.amount]));
    const note = kind === 'running' ? ` (เทียบ ${day} วันแรก)` : '';
    const ups: Tip[] = [];
    const downs: { tip: Tip; diff: number }[] = [];
    const upDiffs: number[] = [];
    for (const c of cats) {
      const p = prev.get(c.category) ?? 0;
      if (p === 0) continue;
      const diff = c.amount - p;
      const r = diff / p;
      if (diff >= MIN_CHANGE && r >= 0.2) {
        upDiffs.push(diff);
        ups.push({
          id: `up-${c.category}`,
          tone: 'warn',
          title: `${catName(c.category)}มากกว่าเดือนก่อน ${pct(r)} (+${b(diff)})${note}`,
          action: `ถ้าลดกลับไปเท่าเดือนก่อน จะเหลือเพิ่ม ${b(diff)}`,
        });
      }
    }
    for (const [cat, p] of prev) {
      const nowAmt = cats.find((c) => c.category === cat)?.amount ?? 0;
      const diff = p - nowAmt;
      if (diff >= MIN_CHANGE && diff / p >= 0.2) {
        downs.push({
          diff,
          tip: { id: `down-${cat}`, tone: 'good', title: `${catName(cat)}น้อยกว่าเดือนก่อน ${pct(diff / p)} (-${b(diff)})${note}` },
        });
      }
    }
    ups
      .map((tip, i) => ({ tip, diff: upDiffs[i] ?? 0 }))
      .sort((a, z) => z.diff - a.diff)
      .slice(0, 2)
      .forEach((x) => tips.push(x.tip));
    downs
      .sort((a, z) => z.diff - a.diff)
      .slice(0, 1)
      .forEach((x) => tips.push(x.tip));
  }

  // 4. Budgets.
  const limited = Object.entries(limits).filter(([, v]) => v > 0);
  if (limited.length > 0) {
    const spent = new Map(cats.map((c) => [c.category, c.amount]));
    const over = limited.filter(([cat, lim]) => (spent.get(cat) ?? 0) > lim);
    for (const [cat, lim] of over.slice(0, 2)) {
      tips.push({ id: `over-${cat}`, tone: 'warn', title: `${catName(cat)}เกินงบ ${b((spent.get(cat) ?? 0) - lim)}`, action: kind === 'running' ? `หยุด${catName(cat)}ที่ไม่จำเป็นถึงสิ้นเดือน` : `ตั้งงบ${catName(cat)}ใหม่ให้ใกล้ของจริง หรือหาทางลด` });
    }
    if (kind === 'running' && day >= 5) {
      // Straight-line forecast from the pace so far; worded as "if", never as a promise.
      for (const [cat, lim] of limited) {
        const s = spent.get(cat) ?? 0;
        if (s === 0 || s > lim) continue;
        const perDay = s / day;
        const runOut = Math.ceil(lim / perDay);
        if (runOut < dim) {
          tips.push({
            id: `pace-${cat}`,
            tone: 'warn',
            title: `ถ้าจ่าย${catName(cat)}เท่านี้ต่อ งบจะหมดราววันที่ ${runOut}`,
            action: `ใช้ได้อีกวันละ ${b((lim - s) / (dim - day + 1))} ถึงสิ้นเดือน`,
          });
          break;
        }
      }
      const totalLim = limited.reduce((a, [, v]) => a + v, 0);
      const totalSpent = limited.reduce((a, [cat]) => a + (spent.get(cat) ?? 0), 0);
      if (totalSpent < totalLim) {
        tips.push({ id: 'per-day', tone: 'info', title: `งบที่ตั้งไว้ ใช้ได้อีกวันละ ${b((totalLim - totalSpent) / (dim - day + 1))}`, action: `เหลือ ${dim - day + 1} วัน รวม ${b(totalLim - totalSpent)}` });
      }
    } else if (kind === 'past' && over.length === 0) {
      tips.push({ id: 'budget-ok', tone: 'good', title: `อยู่ในงบครบทั้ง ${limited.length} หมวด` });
    }
  } else if (goal === 'control' && top) {
    // Suggest a first budget from real spending: the 3-month average of the top category.
    const months = [month, addMonths(month, -1), addMonths(month, -2)];
    const amounts = months.map((mk) => byCategory(inMonth(items, mk), 'expense').find((c) => c.category === top.category)?.amount ?? 0);
    const used = amounts.filter((a) => a > 0);
    const avg = used.reduce((a, v) => a + v, 0) / used.length;
    tips.push({
      id: 'set-budget',
      tone: 'info',
      title: `ยังไม่ได้ตั้งงบ`,
      action: `เริ่มที่${catName(top.category)} ตั้งไว้ราว ${b(Math.max(10000, Math.round((avg * 0.9) / 10000) * 10000))} (ต่ำกว่าเฉลี่ย ${used.length} เดือน 10%)`,
    });
  }

  // 5. One entry that ate a big part of the month.
  const big = cur.filter((x) => x.type === 'expense').sort((a, z) => z.amount - a.amount)[0];
  if (big && t.expense >= 100000 && big.amount / t.expense >= 0.3 && cats.length > 1) {
    tips.push({
      id: 'big-one',
      tone: 'info',
      title: `รายการเดียวคือ ${pct(big.amount / t.expense)} ของรายจ่าย (${catName(big.category)} ${b(big.amount)})`,
      action: 'ถ้าเป็นของจ่ายประจำ ลองแบ่งเก็บไว้ทุกเดือน',
    });
  }

  // 6. Weekday habit over 3 months, only when one day clearly stands out.
  const recent = items.filter((x) => x.type === 'expense' && x.date.slice(0, 7) >= addMonths(month, -2) && x.date.slice(0, 7) <= month);
  const byDow = new Map<number, { total: number; days: Set<string> }>();
  for (const x of recent) {
    const [yy, mm, dd] = x.date.split('-').map(Number);
    const dow = new Date(yy ?? 2000, (mm ?? 1) - 1, dd ?? 1).getDay();
    const row = byDow.get(dow) ?? { total: 0, days: new Set<string>() };
    row.total += x.amount;
    row.days.add(x.date);
    byDow.set(dow, row);
  }
  const avgs = [...byDow.entries()].filter(([, r]) => r.days.size >= 3).map(([dow, r]) => ({ dow, avg: r.total / r.days.size }));
  if (avgs.length >= 4) {
    avgs.sort((a, z) => z.avg - a.avg);
    const best = avgs[0]!;
    const rest = avgs.slice(1).map((a) => a.avg).sort((a, z) => a - z);
    const median = rest[Math.floor(rest.length / 2)] ?? 0;
    if (best.avg >= median * 1.5 && best.avg >= 10000) {
      const DOW = ['อาทิตย์', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัส', 'ศุกร์', 'เสาร์'];
      tips.push({
        id: 'weekday',
        tone: 'info',
        title: `วัน${DOW[best.dow]}จ่ายเยอะสุด เฉลี่ย ${b(best.avg)} (วันอื่น ${b(median)})`,
        action: `วางแผนก่อนวัน${DOW[best.dow]} จะคุมได้ง่ายขึ้น`,
      });
    }
  }

  // 7. Goal reminder when nothing above already covers it.
  if (goal === 'save' && t.income > 0 && !tips.some((x) => x.id.startsWith('save'))) {
    tips.push({ id: 'goal-save', tone: 'info', title: 'เป้าหมายคือเก็บเงิน', action: `ลองกันไว้ก่อน 10% คือ ${b(t.income * 0.1)}` });
  }

  const order: Record<Tone, number> = { warn: 0, good: 1, info: 2 };
  result.tips = tips
    .map((tip, i) => ({ tip, i }))
    .sort((a, z) => order[a.tip.tone] - order[z.tip.tone] || a.i - z.i)
    .slice(0, MAX_TIPS)
    .map((x) => x.tip);
  return result;
}
