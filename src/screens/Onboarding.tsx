import { useState } from 'react';
import { ArrowLeft, Check } from 'lucide-react';
import { GOALS, OCCUPATIONS, OTHER, SKIP, saveProfile, type Answer, type Choice, type Profile } from '../lib/profile';
import { Brand, Mascot } from '../ui/Brand';

const STEPS: { title: string; sub: string; list: readonly Choice[]; key: 'occupation' | 'goal' }[] = [
  { key: 'occupation', title: 'ตอนนี้ทำงานอะไรอยู่', sub: 'ช่วยให้แอปแนะนำได้ตรงขึ้น', list: OCCUPATIONS },
  { key: 'goal', title: 'อยากใช้แอปนี้เพื่ออะไร', sub: 'เลือกเรื่องที่สำคัญที่สุดตอนนี้', list: GOALS },
];

/** Two quick questions before sign-in. Answers stay on this device. */
export function Onboarding({ initial, onDone }: { initial?: Profile | null; onDone: (p: Profile) => void }) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<'occupation' | 'goal', Answer | null>>({
    occupation: initial?.occupation ?? null,
    goal: initial?.goal ?? null,
  });
  const s = STEPS[step]!;
  const current = answers[s.key];
  const otherEmpty = current?.id === OTHER && !current.text?.trim();

  const set = (a: Answer) => setAnswers((x) => ({ ...x, [s.key]: a }));

  const next = (override?: Answer) => {
    const filled = { ...answers, [s.key]: override ?? current };
    setAnswers(filled);
    if (step < STEPS.length - 1) {
      setStep(step + 1);
      return;
    }
    const p: Profile = {
      occupation: filled.occupation ?? { id: SKIP },
      goal: filled.goal ?? { id: SKIP },
      answeredAt: Date.now(),
    };
    saveProfile(p);
    onDone(p);
  };

  return (
    <div className="auth onboarding">
      <div className="auth-card">
        <Brand size="lg" />

        <div className="steps" aria-label={`ข้อ ${step + 1} จาก ${STEPS.length}`}>
          {STEPS.map((_, i) => (
            <span key={i} className={`step-dot ${i <= step ? 'step-on' : ''}`} />
          ))}
          <span className="muted small">
            {step + 1}/{STEPS.length}
          </span>
        </div>

        <div className="q-head">
          <Mascot pose={step === 0 ? 'thinking' : 'standing'} size={96} className="q-mascot" />
          <div className="q-bubble">
            <h1 className="q-title">{s.title}</h1>
            <p className="muted small">{s.sub}</p>
          </div>
        </div>

        <div className="choices" role="radiogroup" aria-label={s.title}>
          {s.list.map((c) => (
            <button
              key={c.id}
              type="button"
              role="radio"
              aria-checked={current?.id === c.id}
              className={`choice ${current?.id === c.id ? 'choice-on' : ''}`}
              onClick={() => set({ id: c.id })}
            >
              <span>{c.label}</span>
              {current?.id === c.id && <Check size={16} aria-hidden="true" />}
            </button>
          ))}
          <button
            type="button"
            role="radio"
            aria-checked={current?.id === OTHER}
            className={`choice ${current?.id === OTHER ? 'choice-on' : ''}`}
            onClick={() => set({ id: OTHER, text: current?.id === OTHER ? current.text : '' })}
          >
            <span>อื่นๆ</span>
            {current?.id === OTHER && <Check size={16} aria-hidden="true" />}
          </button>
          {current?.id === OTHER && (
            <input
              className="choice-input"
              autoFocus
              maxLength={60}
              placeholder="พิมพ์คำตอบ"
              value={current.text ?? ''}
              onChange={(e) => set({ id: OTHER, text: e.target.value })}
              aria-label="คำตอบอื่นๆ"
            />
          )}
        </div>

        <div className="form-actions spread">
          {step > 0 ? (
            <button type="button" className="btn btn-quiet" onClick={() => setStep(step - 1)}>
              <ArrowLeft size={16} aria-hidden="true" /> ย้อนกลับ
            </button>
          ) : (
            <span />
          )}
          <div className="row-gap">
            <button type="button" className="link" onClick={() => next({ id: SKIP })}>
              ไม่ระบุ
            </button>
            <button type="button" className="btn btn-main" disabled={!current || otherEmpty} onClick={() => next()}>
              {step < STEPS.length - 1 ? 'ถัดไป' : 'เริ่มใช้'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
