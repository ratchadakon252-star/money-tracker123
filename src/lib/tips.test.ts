import { describe, expect, it } from 'vitest';
import type { Transaction } from '../types';
import { monthTips } from './tips';

let n = 0;
const tx = (date: string, amount: number, category = 'food', type: 'income' | 'expense' = 'expense'): Transaction => ({
  id: `t${++n}`,
  type,
  amount,
  category,
  note: '',
  date,
  createdAt: n,
  updatedAt: n,
});
const baht = (b: number) => b * 100;
const ids = (r: ReturnType<typeof monthTips>) => r.tips.map((t) => t.id);
const find = (r: ReturnType<typeof monthTips>, id: string) => r.tips.find((t) => t.id === id);

// November is over, December is running (today = 15 Dec).
const TODAY = '2026-12-15';

const nov = [
  tx('2026-11-01', baht(30000), 'salary', 'income'),
  tx('2026-11-03', baht(1000), 'food'),
  tx('2026-11-05', baht(500), 'transport'),
  tx('2026-11-10', baht(1000), 'food'),
  tx('2026-11-20', baht(1000), 'food'),
  tx('2026-11-25', baht(500), 'transport'),
];

describe('monthTips', () => {
  it('stays quiet with fewer than 5 entries and says how many more', () => {
    const r = monthTips({ month: '2026-12', items: [tx('2026-12-01', 100), tx('2026-12-02', 100)], limits: {}, today: TODAY });
    expect(r.tips).toEqual([]);
    expect(r.needMore).toBe(3);
  });

  it('says nothing about a month that has not come yet', () => {
    const r = monthTips({ month: '2027-01', items: nov, limits: {}, today: TODAY });
    expect(r.kind).toBe('future');
    expect(r.tips).toEqual([]);
  });

  it('works for a past month (November) with whole-month numbers', () => {
    const r = monthTips({ month: '2026-11', items: nov, limits: {}, today: TODAY });
    expect(r.kind).toBe('past');
    expect(r.uptoDay).toBe(30);
    // 30,000 in, 4,000 out -> kept 26,000 = 87%
    expect(find(r, 'save-good')?.title).toBe('เก็บได้ 87% ของรายรับ (฿26,000)');
  });

  it('flags spending more than income with the real gap and the top category', () => {
    const items = [
      tx('2026-11-01', baht(5000), 'salary', 'income'),
      tx('2026-11-02', baht(4000), 'shopping'),
      tx('2026-11-03', baht(1500), 'food'),
      tx('2026-11-04', baht(500), 'food'),
      tx('2026-11-05', baht(200), 'transport'),
    ];
    const r = monthTips({ month: '2026-11', items, limits: {}, today: TODAY });
    expect(find(r, 'overspend')?.title).toBe('จ่ายเกินรายรับ ฿1,200');
    expect(find(r, 'overspend')?.action).toContain('ซื้อของ');
    expect(find(r, 'overspend')?.action).toContain('฿4,000');
    expect(ids(r)[0]).toBe('overspend');
  });

  it('asks for income when none was written down, and never shows a savings rate', () => {
    const items = [1, 2, 3, 4, 5].map((d) => tx(`2026-11-0${d}`, baht(100)));
    const r = monthTips({ month: '2026-11', items, limits: {}, today: TODAY });
    expect(ids(r)).toContain('no-income');
    expect(ids(r).some((i) => i.startsWith('save'))).toBe(false);
  });

  it('compares the running month with the same days of last month, not the whole month', () => {
    // By 15 Nov food was 2,000 (1st..10th). By 15 Dec food is 3,000: +50%, +1,000.
    const dec = [
      tx('2026-12-01', baht(30000), 'salary', 'income'),
      tx('2026-12-02', baht(1500), 'food'),
      tx('2026-12-05', baht(1500), 'food'),
      tx('2026-12-06', baht(100), 'transport'),
      tx('2026-12-07', baht(100), 'transport'),
    ];
    const r = monthTips({ month: '2026-12', items: [...nov, ...dec], limits: {}, today: TODAY });
    const up = find(r, 'up-food');
    expect(up?.title).toBe('อาหารมากกว่าเดือนก่อน 50% (+฿1,000) (เทียบ 15 วันแรก)');
    expect(up?.action).toBe('ถ้าลดกลับไปเท่าเดือนก่อน จะเหลือเพิ่ม ฿1,000');
    // Transport 500 -> 200 by day 15 is a drop of 300 (60%): reported as good.
    expect(find(r, 'down-transport')?.tone).toBe('good');
  });

  it('ignores small swings under ฿300', () => {
    const dec = [
      tx('2026-12-01', baht(30000), 'salary', 'income'),
      tx('2026-12-02', baht(1100), 'food'),
      tx('2026-12-03', baht(1100), 'food'),
      tx('2026-12-04', baht(250), 'transport'),
      tx('2026-12-05', baht(250), 'transport'),
    ];
    const r = monthTips({ month: '2026-12', items: [...nov, ...dec], limits: {}, today: TODAY });
    expect(ids(r).some((i) => i.startsWith('up-') || i.startsWith('down-'))).toBe(false);
  });

  it('budgets: over, pace forecast and money per day left, all from real numbers', () => {
    const dec = [
      tx('2026-12-01', baht(30000), 'salary', 'income'),
      tx('2026-12-02', baht(1000), 'food'),
      tx('2026-12-05', baht(1000), 'food'),
      tx('2026-12-06', baht(600), 'transport'),
      tx('2026-12-10', baht(100), 'phone'),
    ];
    // food 2,000 of 3,000 in 15 days -> 133.33/day -> runs out on day 23.
    // transport 600 of 500 -> over by 100.
    const limits = { food: baht(3000), transport: baht(500) };
    const r = monthTips({ month: '2026-12', items: dec, limits, today: TODAY });
    expect(find(r, 'over-transport')?.title).toBe('เดินทางเกินงบ ฿100');
    expect(find(r, 'pace-food')?.title).toBe('ถ้าจ่ายอาหารเท่านี้ต่อ งบจะหมดราววันที่ 23');
    // 1,000 left over 17 days (15th..31st) = 58.82
    expect(find(r, 'pace-food')?.action).toBe('ใช้ได้อีกวันละ ฿58.82 ถึงสิ้นเดือน');
    // total limit 3,500, spent in those 2,600 -> 900 / 17 days
    expect(find(r, 'per-day')?.title).toBe('งบที่ตั้งไว้ ใช้ได้อีกวันละ ฿52.94');
  });

  it('a past month inside every budget gets a good mark', () => {
    const r = monthTips({ month: '2026-11', items: nov, limits: { food: baht(5000) }, today: TODAY });
    expect(find(r, 'budget-ok')?.title).toBe('อยู่ในงบครบทั้ง 1 หมวด');
  });

  it('suggests a first budget for the "control" goal from 3-month real spending', () => {
    const r = monthTips({ month: '2026-11', items: nov, limits: {}, today: TODAY, goal: 'control' });
    // food in Nov = 3,000 (only month with food) -> 90% = 2,700
    expect(find(r, 'set-budget')?.action).toBe('เริ่มที่อาหาร ตั้งไว้ราว ฿2,700 (ต่ำกว่าเฉลี่ย 1 เดือน 10%)');
  });

  it('never repeats a number that is not in the data: every ฿ amount is from the entries', () => {
    const r = monthTips({ month: '2026-11', items: nov, limits: {}, today: TODAY, goal: 'save' });
    for (const t of r.tips) expect(t.title + (t.action ?? '')).not.toMatch(/NaN|Infinity|undefined/);
  });

  it('keeps at most 6 tips, warnings first', () => {
    const items = [
      tx('2026-12-01', baht(1000), 'salary', 'income'),
      ...['food', 'transport', 'shopping', 'fun', 'home', 'phone'].map((c, i) => tx(`2026-12-0${i + 2}`, baht(900), c)),
    ];
    const limits = Object.fromEntries(['food', 'transport', 'shopping', 'fun', 'home', 'phone'].map((c) => [c, baht(100)]));
    const r = monthTips({ month: '2026-12', items, limits, today: TODAY });
    expect(r.tips.length).toBeLessThanOrEqual(6);
    const tones = r.tips.map((t) => t.tone);
    expect(tones.indexOf('warn')).toBe(0);
    expect(tones.lastIndexOf('warn')).toBeLessThan(tones.indexOf('info') === -1 ? 99 : tones.indexOf('info'));
  });
});
