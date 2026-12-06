import { useMemo } from 'react';
import type { Transaction } from '../types';
import { categoryOf } from '../lib/categories';
import { shortMonth } from '../lib/dates';
import { formatBaht } from '../lib/money';
import { byCategory, change, savingsRate, totals, yearByMonth } from '../lib/summary';
import { Bar, Baht, Chevron, Empty } from '../ui/bits';
import { CategoryIcon } from '../ui/CategoryIcon';
import { Delta, Donut, GrowthChart, toBaht, TrendChart } from '../ui/charts';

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
  const yearTx = useMemo(() => items.filter((t) => t.date.startsWith(`${year}-`)), [items, year]);
  const lastYearTx = useMemo(() => items.filter((t) => t.date.startsWith(`${year - 1}-`)), [items, year]);
  const months = useMemo(() => yearByMonth(yearTx, year), [yearTx, year]);
  const t = useMemo(() => totals(yearTx), [yearTx]);
  const lt = useMemo(() => totals(lastYearTx), [lastYearTx]);
  const cats = useMemo(() => byCategory(yearTx, 'expense'), [yearTx]);
  const rate = savingsRate(t);

  const trend = months.map((m) => ({
    label: shortMonth(m.month),
    income: toBaht(m.income),
    expense: toBaht(m.expense),
    net: toBaht(m.net),
  }));
  let run = 0;
  const growth = months.map((m) => {
    run += m.net;
    return { label: shortMonth(m.month), saved: toBaht(run) };
  });
  const active = months.filter((m) => m.income > 0 || m.expense > 0);
  const best = active.length ? active.reduce((a, b) => (b.net > a.net ? b : a)) : null;
  const worst = active.length ? active.reduce((a, b) => (b.expense > a.expense ? b : a)) : null;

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

      <section className="kpis" aria-label="สรุปทั้งปี">
        <div className="kpi">
          <span className="label">รายรับทั้งปี</span>
          <Baht value={t.income} className="kpi-val inc" />
          <Delta ratio={change(t.income, lt.income)} goodWhenUp />
        </div>
        <div className="kpi">
          <span className="label">รายจ่ายทั้งปี</span>
          <Baht value={t.expense} className="kpi-val exp" />
          <Delta ratio={change(t.expense, lt.expense)} goodWhenUp={false} />
        </div>
        <div className="kpi">
          <span className="label">เก็บได้ทั้งปี</span>
          <Baht value={t.net} className={`kpi-val ${t.net < 0 ? 'neg' : ''}`} />
          <span className="delta muted">
            {active.length ? `เฉลี่ยเดือนละ ฿${formatBaht(Math.round(t.net / active.length))}` : '-'}
          </span>
        </div>
        <div className="kpi">
          <span className="label">อัตราการออม</span>
          <span className="kpi-val num">{rate === null ? '-' : `${Math.round(rate * 100)}%`}</span>
          <Bar ratio={rate === null ? 0 : Math.max(0, rate)} color="var(--accent)" label="อัตราการออม" />
        </div>
      </section>

      {yearTx.length === 0 ? (
        <section className="card">
          <Empty title={`ปี ${year + 543} ยังไม่มีรายการ`} />
        </section>
      ) : (
        <>
          <section className="card">
            <div className="card-head">
              <h2 className="card-title">รายรับ รายจ่าย รายเดือน</h2>
              <div className="legend small">
                <span className="key" style={{ background: '#10B981' }} /> รับ
                <span className="key" style={{ background: '#EF4444' }} /> จ่าย
                <span className="key" style={{ background: '#3B82F6' }} /> เหลือ
              </div>
            </div>
            <TrendChart data={trend} />
          </section>

          <div className="grid-2">
            <section className="card">
              <div className="card-head">
                <h2 className="card-title">เงินเก็บสะสมทั้งปี</h2>
                <Baht value={run} className={`strong ${run < 0 ? 'neg' : ''}`} />
              </div>
              <GrowthChart data={growth} />
              <div className="facts">
                {best && (
                  <p>
                    <span className="muted">เดือนที่เก็บได้มากสุด</span>
                    <span className="strong">
                      {shortMonth(best.month)} · ฿{formatBaht(best.net)}
                    </span>
                  </p>
                )}
                {worst && worst.expense > 0 && (
                  <p>
                    <span className="muted">เดือนที่จ่ายมากสุด</span>
                    <span className="strong">
                      {shortMonth(worst.month)} · ฿{formatBaht(worst.expense)}
                    </span>
                  </p>
                )}
              </div>
            </section>

            {cats.length > 0 && (
              <section className="card">
                <h2 className="card-title">จ่ายทั้งปีแยกหมวด</h2>
                <Donut
                  label={`สัดส่วนรายจ่ายปี ${year + 543}`}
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
                  {cats.slice(0, 5).map((c) => {
                    const cat = categoryOf(c.category, 'expense');
                    return (
                      <li key={c.category} className="cat-total">
                        <CategoryIcon id={c.category} type="expense" size={30} />
                        <div className="grow">
                          <div className="cat-line">
                            <span>{cat.name}</span>
                            <span className="num">
                              <Baht value={c.amount} />{' '}
                              <span className="muted small">{Math.round(c.share * 100)}%</span>
                            </span>
                          </div>
                          <Bar ratio={c.share} color={cat.color} label={`${cat.name} ${Math.round(c.share * 100)}%`} />
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}
          </div>

          <section className="card table-card">
            <h2 className="card-title">ตารางรายเดือน</h2>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th scope="col">เดือน</th>
                    <th scope="col" className="r">รับ</th>
                    <th scope="col" className="r">จ่าย</th>
                    <th scope="col" className="r">เหลือ</th>
                    <th scope="col" className="r">ออม</th>
                  </tr>
                </thead>
                <tbody>
                  {months.map((m) => {
                    const r = savingsRate(m);
                    const key = `${year}-${String(m.month).padStart(2, '0')}`;
                    const empty = m.income === 0 && m.expense === 0;
                    return (
                      <tr key={m.month} className={empty ? 'row-empty' : ''}>
                        <th scope="row">
                          <button type="button" className="link" onClick={() => onPickMonth(key)}>
                            {shortMonth(m.month)}
                          </button>
                        </th>
                        <td className="r num inc">{m.income ? formatBaht(m.income) : '-'}</td>
                        <td className="r num exp">{m.expense ? formatBaht(m.expense) : '-'}</td>
                        <td className={`r num ${m.net < 0 ? 'neg' : ''}`}>{empty ? '-' : formatBaht(m.net)}</td>
                        <td className="r num muted">{r === null ? '-' : `${Math.round(r * 100)}%`}</td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr>
                    <th scope="row">รวม</th>
                    <td className="r num inc">{formatBaht(t.income)}</td>
                    <td className="r num exp">{formatBaht(t.expense)}</td>
                    <td className={`r num ${t.net < 0 ? 'neg' : ''}`}>{formatBaht(t.net)}</td>
                    <td className="r num">{rate === null ? '-' : `${Math.round(rate * 100)}%`}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
