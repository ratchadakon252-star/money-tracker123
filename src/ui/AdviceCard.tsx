import { useEffect, useRef, useState } from 'react';
import type { Advice } from '../lib/advice';
import { aiModel } from '../lib/firebase';
import type { CategoryTotal, Totals } from '../lib/summary';
import { useOnline } from './hooks';

type State = { kind: 'idle' } | { kind: 'busy' } | { kind: 'done'; advice: Advice } | { kind: 'fail'; reason: string };

/** Asks only when the user taps, so the AI quota is not spent on every visit. */
export function AdviceCard({ month, totals, cats }: { month: string; totals: Totals; cats: CategoryTotal[] }) {
  const online = useOnline();
  const key = `${month}|${totals.income}|${totals.expense}`;
  const [state, setState] = useState<State>({ kind: 'idle' });
  const current = useRef(key);

  // New month or new numbers: the old answer no longer fits.
  useEffect(() => {
    current.current = key;
    setState({ kind: 'idle' });
  }, [key]);

  if (!aiModel || totals.expense === 0) return null;

  const ask = () => {
    const askedFor = key;
    setState({ kind: 'busy' });
    // The AI library is big, so it only downloads the first time someone taps.
    import('../lib/advice').then(
      (m) =>
        m.getAdvice(month, totals, cats).then(
          (advice) => {
            if (current.current === askedFor) setState({ kind: 'done', advice });
          },
          (e: unknown) => {
            // Logged so the real cause shows in the browser console / AI Studio.
            console.error('AI advice failed:', e);
            if (current.current === askedFor) setState({ kind: 'fail', reason: m.ADVICE_ERROR_TEXT[m.adviceError(e)] });
          },
        ),
      () => {
        if (current.current === askedFor) setState({ kind: 'fail', reason: 'โหลดส่วน AI ไม่ได้ ลองรีเฟรชหน้า' });
      },
    );
  };

  return (
    <div className="advice">
      <h2 className="section-title">ความเห็นจาก AI</h2>
      {state.kind === 'done' ? (
        <>
          <p>{state.advice.summary}</p>
          {state.advice.tips.length > 0 && (
            <ul className="tips">
              {state.advice.tips.map((tip, i) => (
                <li key={i}>{tip}</li>
              ))}
            </ul>
          )}
          <p className="muted small">ส่งไปแค่ยอดรวมแต่ละหมวด ไม่ส่งโน้ต AI อาจตอบผิดได้</p>
        </>
      ) : (
        <>
          {state.kind === 'fail' && <p className="form-error">{state.reason}</p>}
          <button type="button" className="btn btn-quiet" onClick={ask} disabled={!online || state.kind === 'busy'}>
            {state.kind === 'busy' ? 'กำลังคิด…' : online ? 'ขอความเห็นเดือนนี้' : 'ต้องต่อเน็ตก่อน'}
          </button>
        </>
      )}
    </div>
  );
}
