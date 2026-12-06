import { useMemo } from 'react';
import { CalendarDays, Flame, Receipt, TrendingDown, TrendingUp } from 'lucide-react';
import type { BudgetLimits, Transaction } from '../types';
import { categoryOf } from '../lib/categories';
import { addMonths, dayLabel, monthLabel, monthOf, shortMonth, todayKey } from '../lib/dates';
import { TipsCard } from '../ui/TipsCard';
import { formatBaht } from '../lib/money';
import { avgPerDay, biggestExpense, byCategory, change, inMonth, monthSeries, weekdaySpend } from '../lib/summary';
import { Baht, Empty, MonthSwitch } from '../ui/bits';
import { CategoryIcon } from '../ui/CategoryIcon';
import { GrowthChart, toBaht, TrendChart, WeekdayChart } from '../ui/charts';

const DOW = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'];

const mLabel = (key: string) => {
  const [y, m] = key.split('-').map(Number);
  return `${shortMonth(m ?? 1)} ${String(((y ?? 2000) + 543) % 100).padStart(2, '0')}`;
};

export function InsightsScreen({
  month,
  onMonth,
  items,
  limits,
}: {
  month: string;
  onMonth: (m: string) => void;
  items: Transaction[];
  limits: BudgetLimits;
}) {
  // Every month with at least one entry, newest first, plus this month.
  const months = useMemo(() => {
    const set = new Set(items.map((t) => t.date.slice(0, 7)));
    set.add(monthOf(todayKey()));
    return [...set].filter((m) => m <= monthOf(todayKey())).sort().reverse();
  }, [items]);
  const six = useMemo(() => monthSeries(items, month, 6), [items, month]);
  const twelve = useMemo(() => monthSeries(items, month, 12), [items, month]);
  const monthTx = useMemo(() => inMonth(items, month), [items, month]);
  const prevTx = useMemo(() => inMonth(items, addMonths(month, -1)), [items, month]);

  // Weekday pattern over the last 3 months, so one odd week does not decide it.
  const recent = useMemo(() => {
    const from = addMonths(month, -2);
    return items.filter((t) => t.date.slice(0, 7) >= from && t.date.slice(0, 7) <= month);
  }, [items, month]);
  const week = weekdaySpend(recent).map((w) => ({
    label: DOW[w.dow] ?? '',
    avg: w.days ? toBaht(Math.round(w.total / w.days)) : 0,
  }));
  const topDay = week.reduce((a, b) => (b.avg > a.avg ? b : a), week[0] ?? { label: '', avg: 0 });

  const now = byCategory(monthTx, 'expense');
  const before = new Map(byCategory(prevTx, 'expense').map((c) => [c.category, c.amount]));
  const compare = now.slice(0, 8).map((c) => ({ ...c, prev: before.get(c.category) ?? 0 }));

  const big = biggestExpense(monthTx);
  const avg = avgPerDay(monthTx, month, todayKey());
  const counts = new Map<string, number>();
  for (const t of monthTx) if (t.type === 'expense') counts.set(t.category, (counts.get(t.category) ?? 0) + 1);
  const often = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];

  const avgNet6 = Math.round(six.reduce((s, m) => s + m.net, 0) / six.length);
  const hasAny = items.length > 0;

  return (
    <div className="screen">
      <MonthSwitch month={month} onChange={onMonth} />

      <TipsCard month={month} items={items} limits={limits} months={months} onMonth={onMonth} />

      {!hasAny ? (
        <section className="card">
          <Empty title="ยังไม่มีข้อมูลให้ดูสถิติ" />
        </section>
      ) : (
        <>
          <section className="facts-grid" aria-label="จุดเด่นเดือนนี้">
            <div className="fact card">
              <Receipt size={18} className="fact-icon" aria-hidden="true" />
              <span className="label">จำนวนรายการ</span>
              <span className="strong num">{monthTx.length.toLocaleString('th-TH')}</span>
            </div>
            <div className="fact card">
              <CalendarDays size={18} className="fact-icon" aria-hidden="true" />
              <span className="label">จ่ายเฉลี่ยต่อวัน</span>
              <span className="strong num">{avg === null ? '-' : `฿${formatBaht(avg)}`}</span>
            </div>
            <div className="fact card">
              <Flame size={18} className="fact-icon" aria-hidden="true" />
              <span className="label">จ่ายก้อนใหญ่สุด</span>
              <span className="strong num">{big ? `฿${formatBaht(big.amount)}` : '-'}</span>
              {big && (
                <span className="muted small">
                  {categoryOf(big.category, 'expense').name} · {dayLabel(big.date)}
                </span>
              )}
            </div>
            <div className="fact card">
              <TrendingUp size={18} className="fact-icon" aria-hidden="true" />
              <span className="label">จ่ายบ่อยสุด</span>
              <span className="strong">{often ? categoryOf(often[0], 'expense').name : '-'}</span>
              {often && <span className="muted small">{often[1]} ครั้ง</span>}
            </div>
          </section>

          <section className="card">
            <div className="card-head">
              <h2 className="card-title">6 เดือนล่าสุด</h2>
              <span className="muted small">
                เหลือเฉลี่ยเดือนละ <Baht value={avgNet6} className={avgNet6 < 0 ? 'neg' : ''} />
              </span>
            </div>
            <TrendChart
              height={220}
              data={six.map((m) => ({
                label: mLabel(m.month),
                income: toBaht(m.income),
                expense: toBaht(m.expense),
                net: toBaht(m.net),
              }))}
            />
          </section>

          <div className="grid-2">
            <section className="card">
              <div className="card-head">
                <h2 className="card-title">เงินเก็บโตขึ้นแค่ไหน</h2>
                <span className="muted small">12 เดือน</span>
              </div>
              <GrowthChart data={twelve.map((m) => ({ label: mLabel(m.month), saved: toBaht(m.saved) }))} />
              <p className="muted small">
                รวม 12 เดือนเก็บได้{' '}
                <Baht value={twelve[twelve.length - 1]?.saved ?? 0} className="strong" />
              </p>
            </section>

            <section className="card">
              <div className="card-head">
                <h2 className="card-title">จ่ายวันไหนเยอะ</h2>
                <span className="muted small">3 เดือนล่าสุด</span>
              </div>
              <WeekdayChart data={week} />
              {topDay.avg > 0 && (
                <p className="muted small">
                  วัน{topDay.label} จ่ายเฉลี่ยมากสุด ฿{formatBaht(Math.round(topDay.avg * 100))}
                </p>
              )}
            </section>
          </div>

          <section className="card table-card">
            <div className="card-head">
              <h2 className="card-title">เทียบหมวดกับเดือนก่อน</h2>
              <span className="muted small">
                {monthLabel(addMonths(month, -1))} → {monthLabel(month)}
              </span>
            </div>
            {compare.length === 0 ? (
              <p className="muted pad">เดือนนี้ยังไม่มีรายจ่าย</p>
            ) : (
              <ul className="compare">
                {compare.map((c) => {
                  const r = change(c.amount, c.prev);
                  const up = r !== null && r > 0.005;
                  const down = r !== null && r < -0.005;
                  return (
                    <li key={c.category}>
                      <CategoryIcon id={c.category} type="expense" size={30} />
                      <span className="grow">{categoryOf(c.category, 'expense').name}</span>
                      <span className="num muted small">{c.prev ? formatBaht(c.prev) : '-'}</span>
                      <span className="num strong">{formatBaht(c.amount)}</span>
                      <span className={`chip ${up ? 'chip-bad' : down ? 'chip-good' : ''}`}>
                        {r === null ? (
                          'ใหม่'
                        ) : up ? (
                          <>
                            <TrendingUp size={12} aria-hidden="true" /> {Math.round(r * 100)}%
                          </>
                        ) : down ? (
                          <>
                            <TrendingDown size={12} aria-hidden="true" /> {Math.abs(Math.round(r * 100))}%
                          </>
                        ) : (
                          'เท่าเดิม'
                        )}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}
