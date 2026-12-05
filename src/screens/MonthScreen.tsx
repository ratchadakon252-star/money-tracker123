import { useMemo, useState } from 'react';
import type { BudgetLimits, Transaction } from '../types';
import { categoryOf } from '../lib/categories';
import { dayLabel } from '../lib/dates';
import { formatBaht, formatSigned } from '../lib/money';
import { AdviceCard } from '../ui/AdviceCard';
import { budgetRows, byCategory, groupByDay, inMonth, savingsRate, totals } from '../lib/summary';
import { Bar, Baht, Empty, MonthSwitch } from '../ui/bits';

export function MonthScreen({
  month,
  onMonth,
  items,
  loading,
  limits,
  onAdd,
  onEdit,
}: {
  month: string;
  onMonth: (m: string) => void;
  items: Transaction[];
  loading: boolean;
  limits: BudgetLimits;
  onAdd: () => void;
  onEdit: (t: Transaction) => void;
}) {
  const [search, setSearch] = useState('');

  const monthTx = useMemo(() => inMonth(items, month), [items, month]);
  const t = useMemo(() => totals(monthTx), [monthTx]);
  const cats = useMemo(() => byCategory(monthTx, 'expense'), [monthTx]);
  const over = useMemo(() => budgetRows(monthTx, limits).filter((r) => r.state === 'over'), [monthTx, limits]);

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return monthTx;
    return monthTx.filter(
      (x) => x.note.toLowerCase().includes(q) || categoryOf(x.category, x.type).name.toLowerCase().includes(q),
    );
  }, [monthTx, search]);
  const days = useMemo(() => groupByDay(shown), [shown]);
  const rate = savingsRate(t);

  return (
    <div className="screen month-screen">
      <MonthSwitch month={month} onChange={onMonth} />

      <section className="summary" aria-label="สรุปเดือนนี้">
        <div className="summary-main">
          <span className="label">เหลือ</span>
          <Baht value={t.net} className={`big ${t.net < 0 ? 'neg' : ''}`} />
          {rate !== null && <span className="hint">เก็บได้ {Math.round(rate * 100)}% ของรายรับ</span>}
        </div>
        <div className="summary-side">
          <div>
            <span className="label">รับ</span>
            <Baht value={t.income} className="inc" />
          </div>
          <div>
            <span className="label">จ่าย</span>
            <Baht value={t.expense} className="exp" />
          </div>
        </div>
      </section>

      {over.length > 0 && (
        <p className="notice" role="note">
          เกินงบ: {over.map((r) => categoryOf(r.category, 'expense').name).join(', ')}
        </p>
      )}

      <div className="month-cols">
        <section className="list-col" aria-label="รายการ">
          {monthTx.length > 6 && (
            <input
              className="search"
              type="search"
              placeholder="ค้นหาโน้ตหรือหมวด"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="ค้นหา"
            />
          )}

          {loading && monthTx.length === 0 ? (
            <p className="muted pad">กำลังโหลด…</p>
          ) : monthTx.length === 0 ? (
            <Empty title="เดือนนี้ยังไม่มีรายการ">
              <button type="button" className="btn btn-main" onClick={onAdd}>
                จดรายการแรก
              </button>
            </Empty>
          ) : days.length === 0 ? (
            <p className="muted pad">ไม่เจอรายการที่ค้นหา</p>
          ) : (
            days.map((d) => (
              <div className="day" key={d.date}>
                <div className="day-head">
                  <span>{dayLabel(d.date)}</span>
                  <span className="num muted">
                    {d.expense > 0 && `-${formatBaht(d.expense)}`}
                  </span>
                </div>
                <ul className="rows">
                  {d.items.map((x) => {
                    const c = categoryOf(x.category, x.type);
                    return (
                      <li key={x.id}>
                        <button type="button" className="row" onClick={() => onEdit(x)}>
                          <span className="dot" style={{ background: c.color }} aria-hidden="true" />
                          <span className="row-text">
                            <span className="row-cat">{c.name}</span>
                            {x.note && <span className="row-note">{x.note}</span>}
                          </span>
                          <span className={`num row-amt ${x.type === 'income' ? 'inc' : ''}`}>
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
          <section className="side-col" aria-label="จ่ายไปกับอะไร">
            <h2 className="section-title">จ่ายไปกับอะไร</h2>
            <ul className="cat-totals">
              {cats.slice(0, 6).map((c) => {
                const cat = categoryOf(c.category, 'expense');
                return (
                  <li key={c.category}>
                    <div className="cat-line">
                      <span>{cat.name}</span>
                      <Baht value={c.amount} />
                    </div>
                    <Bar ratio={c.share} color={cat.color} label={`${cat.name} ${Math.round(c.share * 100)}%`} />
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
