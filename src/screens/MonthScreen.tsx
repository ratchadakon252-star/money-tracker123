import { useMemo, useState } from 'react';
import { Plus, Search, TriangleAlert } from 'lucide-react';
import type { BudgetLimits, Transaction } from '../types';
import { categoryOf } from '../lib/categories';
import { addMonths, dayLabel, monthLabel, todayKey } from '../lib/dates';
import { formatBaht, formatSigned } from '../lib/money';
import {
  avgPerDay,
  budgetRows,
  byCategory,
  change,
  dailySeries,
  groupByDay,
  inMonth,
  savingsRate,
  totals,
} from '../lib/summary';
import { AdviceCard } from '../ui/AdviceCard';
import { Bar, Baht, Empty, MonthSwitch } from '../ui/bits';
import { CategoryIcon } from '../ui/CategoryIcon';
import { DailyChart, Delta, Donut, toBaht } from '../ui/charts';

export function MonthScreen({
  month,
  onMonth,
  items,
  loading,
  limits,
  onAdd,
  onEdit,
  onBudgets,
}: {
  month: string;
  onMonth: (m: string) => void;
  items: Transaction[];
  loading: boolean;
  limits: BudgetLimits;
  onAdd: () => void;
  onEdit: (t: Transaction) => void;
  onBudgets: () => void;
}) {
  const [search, setSearch] = useState('');

  const monthTx = useMemo(() => inMonth(items, month), [items, month]);
  const prevTx = useMemo(() => inMonth(items, addMonths(month, -1)), [items, month]);
  const t = useMemo(() => totals(monthTx), [monthTx]);
  const p = useMemo(() => totals(prevTx), [prevTx]);
  const cats = useMemo(() => byCategory(monthTx, 'expense'), [monthTx]);
  const budgets = useMemo(() => budgetRows(monthTx, limits), [monthTx, limits]);
  const over = budgets.filter((r) => r.state === 'over');
  const daily = useMemo(
    () =>
      dailySeries(monthTx, month).map((d) => ({
        day: d.day,
        income: toBaht(d.income),
        expense: toBaht(d.expense),
        balance: toBaht(d.balance),
      })),
    [monthTx, month],
  );
  const avg = avgPerDay(monthTx, month, todayKey());
  const rate = savingsRate(t);

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return monthTx;
    return monthTx.filter(
      (x) => x.note.toLowerCase().includes(q) || categoryOf(x.category, x.type).name.toLowerCase().includes(q),
    );
  }, [monthTx, search]);
  const days = useMemo(() => groupByDay(shown), [shown]);

  const budgetLimit = budgets.reduce((s, r) => s + r.limit, 0);
  const budgetSpent = budgets.reduce((s, r) => s + r.spent, 0);
  const budgetRatio = budgetLimit ? budgetSpent / budgetLimit : 0;

  return (
    <div className="screen">
      <MonthSwitch month={month} onChange={onMonth} />

      <section className="kpis" aria-label="สรุปเดือนนี้">
        <div className="kpi">
          <span className="label">รายรับ</span>
          <Baht value={t.income} className="kpi-val inc" />
          <Delta ratio={change(t.income, p.income)} goodWhenUp />
        </div>
        <div className="kpi">
          <span className="label">รายจ่าย</span>
          <Baht value={t.expense} className="kpi-val exp" />
          <Delta ratio={change(t.expense, p.expense)} goodWhenUp={false} />
        </div>
        <div className="kpi">
          <span className="label">คงเหลือ</span>
          <Baht value={t.net} className={`kpi-val ${t.net < 0 ? 'neg' : ''}`} />
          <span className="delta muted">{avg !== null ? `จ่ายเฉลี่ยวันละ ฿${formatBaht(avg)}` : 'ยังไม่ถึงเดือนนี้'}</span>
        </div>
        <div className="kpi">
          <span className="label">อัตราการออม</span>
          <span className="kpi-val num">{rate === null ? '-' : `${Math.round(rate * 100)}%`}</span>
          <Bar ratio={rate === null ? 0 : Math.max(0, rate)} color="var(--accent)" label="อัตราการออม" />
        </div>
      </section>

      {budgetLimit > 0 && (
        <button type="button" className="card budget-strip" onClick={onBudgets}>
          <div className="cat-line">
            <span className="strong">งบเดือนนี้</span>
            <span className="num small">
              ฿{formatBaht(budgetSpent)} <span className="muted">/ ฿{formatBaht(budgetLimit)}</span>
            </span>
          </div>
          <Bar ratio={budgetRatio} color={budgetRatio >= 0.8 ? 'var(--warn)' : 'var(--accent)'} label="ใช้งบไป" />
          {over.length > 0 && (
            <span className="over-note small">
              <TriangleAlert size={14} aria-hidden="true" /> เกินงบ:{' '}
              {over.map((r) => categoryOf(r.category, 'expense').name).join(', ')}
            </span>
          )}
        </button>
      )}

      {monthTx.length > 0 && (
        <section className="card" aria-label="รายวัน">
          <div className="card-head">
            <h2 className="card-title">ความเคลื่อนไหวรายวัน</h2>
            <div className="legend small">
              <span className="key" style={{ background: '#EF4444' }} /> จ่าย
              <span className="key" style={{ background: '#3B82F6' }} /> เหลือสะสม
            </div>
          </div>
          <DailyChart data={daily} monthName={monthLabel(month)} />
        </section>
      )}

      <div className="month-cols">
        <section className="card list-card" aria-label="รายการ">
          <div className="card-head">
            <h2 className="card-title">รายการ</h2>
            <span className="muted small">{monthTx.length.toLocaleString('th-TH')} รายการ</span>
          </div>

          {monthTx.length > 6 && (
            <label className="search">
              <Search size={16} aria-hidden="true" />
              <input
                type="search"
                placeholder="ค้นหาโน้ตหรือหมวด"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="ค้นหา"
              />
            </label>
          )}

          {loading && monthTx.length === 0 ? (
            <div className="skeleton-list" aria-busy="true">
              <span />
              <span />
              <span />
            </div>
          ) : monthTx.length === 0 ? (
            <Empty title="เดือนนี้ยังไม่มีรายการ">
              <button type="button" className="btn btn-main" onClick={onAdd}>
                <Plus size={18} aria-hidden="true" /> จดรายการแรก
              </button>
            </Empty>
          ) : days.length === 0 ? (
            <p className="muted pad">ไม่เจอรายการที่ค้นหา</p>
          ) : (
            days.map((d) => (
              <div className="day" key={d.date}>
                <div className="day-head">
                  <span>{dayLabel(d.date)}</span>
                  <span className="num">
                    {d.income > 0 && <span className="inc">+{formatBaht(d.income)} </span>}
                    {d.expense > 0 && <span className="exp">-{formatBaht(d.expense)}</span>}
                  </span>
                </div>
                <ul className="rows">
                  {d.items.map((x) => {
                    const c = categoryOf(x.category, x.type);
                    return (
                      <li key={x.id}>
                        <button type="button" className="row" onClick={() => onEdit(x)}>
                          <CategoryIcon id={x.category} type={x.type} />
                          <span className="row-text">
                            <span className="row-cat">{c.name}</span>
                            {x.note && <span className="row-note">{x.note}</span>}
                          </span>
                          <span className={`num row-amt ${x.type === 'income' ? 'inc' : 'exp'}`}>
                            {formatSigned(x.amount, x.type)}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))
          )}
        </section>

        {cats.length > 0 && (
          <section className="card side-col" aria-label="จ่ายไปกับอะไร">
            <h2 className="card-title">จ่ายไปกับอะไร</h2>
            <Donut
              label={`สัดส่วนรายจ่าย ${monthLabel(month)}`}
              data={cats.map((c) => {
                const cat = categoryOf(c.category, 'expense');
                return { id: c.category, name: cat.name, value: toBaht(c.amount), fill: cat.color };
              })}
              center={
                <>
                  <span className="label">จ่ายรวม</span>
                  <Baht value={t.expense} className="strong" />
                </>
              }
            />
            <ul className="cat-totals">
              {cats.slice(0, 6).map((c) => {
                const cat = categoryOf(c.category, 'expense');
                return (
                  <li key={c.category} className="cat-total">
                    <CategoryIcon id={c.category} type="expense" size={30} />
                    <div className="grow">
                      <div className="cat-line">
                        <span>{cat.name}</span>
                        <span className="num">
                          <Baht value={c.amount} /> <span className="muted small">{Math.round(c.share * 100)}%</span>
                        </span>
                      </div>
                      <Bar ratio={c.share} color={cat.color} label={`${cat.name} ${Math.round(c.share * 100)}%`} />
                    </div>
                  </li>
                );
              })}
            </ul>
            <AdviceCard month={month} totals={t} cats={cats} />
          </section>
        )}
      </div>
    </div>
  );
}
