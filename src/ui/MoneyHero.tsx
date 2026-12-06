import type { ReactNode } from 'react';
import { ArrowDownLeft, ArrowUpRight, TrendingDown, TrendingUp } from 'lucide-react';
import { formatBaht } from '../lib/money';
import { change, savingsRate, type Totals } from '../lib/summary';
import { Baht } from './bits';

/**
 * Money left is the headline. Income and spending sit under it as two tiles,
 * the savings rate is the footer.
 */
export function MoneyHero({
  title,
  t,
  prev,
  prevName,
  note,
}: {
  title: string;
  t: Totals;
  prev?: Totals;
  prevName: string;
  note?: ReactNode;
}) {
  const rate = savingsRate(t);
  const hasPrev = prev && (prev.income > 0 || prev.expense > 0);
  const diff = hasPrev ? t.net - prev.net : null;
  const incCh = prev ? change(t.income, prev.income) : null;
  const expCh = prev ? change(t.expense, prev.expense) : null;
  // "+1900%" reads badly; past 10x say how many times instead.
  const pct = (r: number | null) => {
    if (r === null) return null;
    if (Math.abs(r) < 0.005) return `เท่ากับ${prevName}`;
    if (r >= 9) return `${Math.round(r + 1)} เท่าของ${prevName}`;
    return `${r > 0 ? '+' : ''}${Math.round(r * 100)}% จาก${prevName}`;
  };

  return (
    <section className={`hero ${t.net < 0 ? 'hero-neg' : ''}`} aria-label={title} data-tour="hero">
      <div className="hero-top">
        <span className="hero-label">{title}</span>
        <Baht value={t.net} className="hero-net" />
        <div className="hero-sub">
          {diff !== null && Math.abs(diff) >= 1 ? (
            <span className={`hero-diff ${diff > 0 ? 'up' : 'down'}`}>
              {diff > 0 ? <TrendingUp size={14} aria-hidden="true" /> : <TrendingDown size={14} aria-hidden="true" />}
              {`${diff > 0 ? 'มากกว่า' : 'น้อยกว่า'}${prevName} ฿${formatBaht(Math.abs(diff))}`}
            </span>
          ) : (
            hasPrev && <span className="hero-diff">เท่ากับ{prevName}</span>
          )}
          {note && <span className="hero-note">{note}</span>}
        </div>
      </div>

      <div className="hero-split">
        <div className="hero-tile">
          <span className="hero-ico inc" aria-hidden="true">
            <ArrowDownLeft size={16} />
          </span>
          <span className="hero-tile-label">รายรับ</span>
          <Baht value={t.income} className="hero-tile-val" />
          {pct(incCh) && <span className="hero-tile-ch">{pct(incCh)}</span>}
        </div>
        <div className="hero-tile">
          <span className="hero-ico exp" aria-hidden="true">
            <ArrowUpRight size={16} />
          </span>
          <span className="hero-tile-label">รายจ่าย</span>
          <Baht value={t.expense} className="hero-tile-val" />
          {pct(expCh) && <span className="hero-tile-ch">{pct(expCh)}</span>}
        </div>
      </div>

      <div className="hero-foot">
        <div className="hero-foot-line">
          <span>อัตราการออม</span>
          <span className="num">{rate === null ? '-' : `${Math.round(rate * 100)}%`}</span>
        </div>
        <div className="hero-bar" aria-hidden="true">
          <span style={{ width: `${Math.max(0, Math.min(1, rate ?? 0)) * 100}%` }} />
        </div>
      </div>
    </section>
  );
}
