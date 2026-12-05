import { useMemo } from 'react';
import type { Transaction } from '../types';
import { categoryOf } from '../lib/categories';
import { shortMonth } from '../lib/dates';
import { formatBaht } from '../lib/money';
import { byCategory, totals, yearByMonth } from '../lib/summary';
import { Bar, Baht, Chevron } from '../ui/bits';

export function YearScreen({
  year,
  onYear,
  items,
  onPickMonth,
}: {
  year: number;
  onYear: (y: number) => void;
  items: Transaction[];
  onPickMonth: (monthKey: string) => void;
}) {
  const months = useMemo(() => yearByMonth(items, year), [items, year]);
  const t = useMemo(() => totals(items), [items]);
  const cats = useMemo(() => byCategory(items, 'expense'), [items]);
  const peak = Math.max(1, ...months.map((m) => Math.max(m.income, m.expense)));

  return (
    <div className="screen">
      <div className="month-switch">
        <button type="button" className="icon-btn" onClick={() => onYear(year - 1)} aria-label="ปีก่อน">
          <Chevron dir="left" />
        </button>
        <h1 className="month-title">ปี {year + 543}</h1>
        <button type="button" className="icon-btn" onClick={() => onYear(year + 1)} aria-label="ปีถัดไป">
          <Chevron dir="right" />
        </button>
      </div>

      <section className="summary">
        <div className="summary-main">
          <span className="label">เหลือทั้งปี</span>
          <Baht value={t.net} className={`big ${t.net < 0 ? 'neg' : ''}`} />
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

      <section aria-label="รายเดือน">
        <h2 className="section-title">รายเดือน</h2>
        <div className="legend small">
          <span className="key key-inc" /> รับ <span className="key key-exp" /> จ่าย
        </div>
        <ol className="year-bars">
          {months.map((m) => (
            <li key={m.month}>
              <button
                type="button"
                className="year-bar"
                onClick={() => onPickMonth(`${year}-${String(m.month).padStart(2, '0')}`)}
                aria-label={`${shortMonth(m.month)} รับ ${formatBaht(m.income)} จ่าย ${formatBaht(m.expense)} บาท`}
              >
                <span className="cols" aria-hidden="true">
                  <span className="col col-inc" style={{ height: `${(m.income / peak) * 100}%` }} />
                  <span className="col col-exp" style={{ height: `${(m.expense / peak) * 100}%` }} />
                </span>
                <span className="year-label">{shortMonth(m.month)}</span>
              </button>
            </li>
          ))}
        </ol>
      </section>

      {cats.length > 0 && (
        <section aria-label="หมวดที่จ่ายทั้งปี">
          <h2 className="section-title">จ่ายทั้งปีแยกหมวด</h2>
          <ul className="cat-totals">
            {cats.map((c) => {
              const cat = categoryOf(c.category, 'expense');
              return (
                <li key={c.category}>
                  <div className="cat-line">
                    <span>{cat.name}</span>
                    <span className="num">
                      <Baht value={c.amount} /> <span className="muted">{Math.round(c.share * 100)}%</span>
                    </span>
                  </div>
                  <Bar ratio={c.share} color={cat.color} label={`${cat.name} ${Math.round(c.share * 100)}%`} />
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
