import { useMemo } from 'react';
import { ArrowRight, CircleAlert, CircleCheck, Info } from 'lucide-react';
import type { BudgetLimits, Transaction } from '../types';
import { monthLabel, todayKey } from '../lib/dates';
import { loadProfile } from '../lib/profile';
import { inMonth, totals } from '../lib/summary';
import { monthTips, type Tip } from '../lib/tips';
import { Baht } from './bits';
import { Mascot } from './Brand';

const ICON = { warn: CircleAlert, good: CircleCheck, info: Info } as const;

function TipRow({ tip }: { tip: Tip }) {
  const Icon = ICON[tip.tone];
  return (
    <li className={`tip tip-${tip.tone}`}>
      <Icon size={18} className="tip-icon" aria-hidden="true" />
      <div>
        <p className="tip-title">{tip.title}</p>
        {tip.action && <p className="tip-action">→ {tip.action}</p>}
      </div>
    </li>
  );
}

function useTips(month: string, items: readonly Transaction[], limits: BudgetLimits) {
  return useMemo(
    () => monthTips({ month, items, limits, today: todayKey(), goal: loadProfile()?.goal.id }),
    [month, items, limits],
  );
}

/** Full summary and advice for any month, on the สรุป tab. */
export function TipsCard({
  month,
  items,
  limits,
  months,
  onMonth,
}: {
  month: string;
  items: readonly Transaction[];
  limits: BudgetLimits;
  /** Months the user can pick, newest first. */
  months: string[];
  onMonth: (m: string) => void;
}) {
  const r = useTips(month, items, limits);
  const t = totals(inMonth(items, month));
  const options = months.includes(month) ? months : [month, ...months];

  return (
    <section className="card tips-card" aria-label="สรุปและคำแนะนำ">
      <div className="tips-head">
        <Mascot pose={r.tips.some((x) => x.tone === 'warn') ? 'thinking' : 'sparkle'} size={72} className="tips-mascot" />
        <div className="grow">
          <h2 className="card-title">น้องฝนสรุปให้</h2>
          <label className="month-pick">
            <span className="sr-only">เลือกเดือน</span>
            <select value={month} onChange={(e) => onMonth(e.target.value)}>
              {options.map((m) => (
                <option key={m} value={m}>
                  {monthLabel(m)}
                </option>
              ))}
            </select>
          </label>
          <p className="muted small">
            {r.kind === 'running' ? `ข้อมูลถึงวันที่ ${r.uptoDay}` : r.kind === 'past' ? 'ทั้งเดือน' : 'ยังไม่ถึงเดือนนี้'}
          </p>
        </div>
      </div>

      {r.kind !== 'future' && (
        <div className="tips-sum">
          <span>
            รับ <Baht value={t.income} className="inc" />
          </span>
          <span>
            จ่าย <Baht value={t.expense} className="exp" />
          </span>
          <span>
            เหลือ <Baht value={t.net} className={t.net < 0 ? 'neg' : 'strong'} />
          </span>
        </div>
      )}

      {r.kind === 'future' ? (
        <p className="muted pad">เดือนนี้ยังมาไม่ถึง เลือกเดือนที่ผ่านมาแล้วได้</p>
      ) : r.needMore > 0 ? (
        <p className="muted pad">จดอีก {r.needMore} รายการ แล้วน้องฝนจะสรุปให้</p>
      ) : r.tips.length === 0 ? (
        <p className="muted pad">เดือนนี้ไม่มีอะไรน่าห่วง ทำแบบนี้ต่อได้เลย</p>
      ) : (
        <ul className="tips">
          {r.tips.map((tip) => (
            <TipRow key={tip.id} tip={tip} />
          ))}
        </ul>
      )}
      <p className="muted small">คิดจากรายการที่จดในเครื่องนี้ ไม่ส่งข้อมูลไปไหน</p>
    </section>
  );
}

/** First tip on the overview, with a way to the full summary. */
export function TipsTeaser({
  month,
  items,
  limits,
  onOpen,
}: {
  month: string;
  items: readonly Transaction[];
  limits: BudgetLimits;
  onOpen: () => void;
}) {
  const r = useTips(month, items, limits);
  const first = r.tips[0];
  if (r.kind === 'future') return null;
  return (
    <section className="card tips-teaser" aria-label="คำแนะนำ" data-tour="tips">
      <Mascot pose="standing" size={52} className="tips-mascot" />
      <div className="grow">
        {first ? (
          <ul className="tips">
            <TipRow tip={first} />
          </ul>
        ) : (
          <p className="small">{r.needMore > 0 ? `จดอีก ${r.needMore} รายการ แล้วจะมีคำแนะนำ` : 'เดือนนี้ไม่มีอะไรน่าห่วง'}</p>
        )}
        <button type="button" className="link tips-more" onClick={onOpen}>
          ดูสรุปทั้งหมด{r.tips.length > 1 ? ` (${r.tips.length} ข้อ)` : ''} <ArrowRight size={14} aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
