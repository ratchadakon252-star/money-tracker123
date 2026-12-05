import { useMemo, useState, type FormEvent } from 'react';
import type { BudgetLimits, Transaction } from '../types';
import { categoriesOf, categoryOf } from '../lib/categories';
import { amountToInput, formatBaht, parseAmount } from '../lib/money';
import { saveBudgets } from '../lib/repo';
import { budgetRows, byCategory, inMonth } from '../lib/summary';
import { Bar, Baht, MonthSwitch } from '../ui/bits';
import { useToast } from '../ui/Toast';

export function BudgetScreen({
  uid,
  month,
  onMonth,
  items,
  limits,
}: {
  uid: string;
  month: string;
  onMonth: (m: string) => void;
  items: Transaction[];
  limits: BudgetLimits;
}) {
  const toast = useToast();
  const [editing, setEditing] = useState(false);
  const monthTx = useMemo(() => inMonth(items, month), [items, month]);
  const rows = useMemo(() => budgetRows(monthTx, limits), [monthTx, limits]);
  const spentNoLimit = useMemo(
    () => byCategory(monthTx, 'expense').filter((c) => !(limits[c.category] && limits[c.category]! > 0)),
    [monthTx, limits],
  );

  if (editing) {
    return (
      <div className="screen">
        <h1 className="screen-title">ตั้งงบต่อเดือน</h1>
        <BudgetForm
          limits={limits}
          onCancel={() => setEditing(false)}
          onSave={(next) => {
            saveBudgets(uid, next).catch(() => toast.show('บันทึกงบไม่สำเร็จ', { tone: 'error' }));
            toast.show('บันทึกงบแล้ว');
            setEditing(false);
          }}
        />
      </div>
    );
  }

  const totalLimit = rows.reduce((s, r) => s + r.limit, 0);
  const totalSpent = rows.reduce((s, r) => s + r.spent, 0);

  return (
    <div className="screen">
      <MonthSwitch month={month} onChange={onMonth} />

      {rows.length === 0 ? (
        <div className="empty">
          <p className="empty-title">ยังไม่ได้ตั้งงบ</p>
          <p className="muted">ตั้งว่าแต่ละหมวดใช้ได้เดือนละเท่าไร แล้วแอปจะเตือนเมื่อใกล้เกิน</p>
          <button type="button" className="btn btn-main" onClick={() => setEditing(true)}>
            ตั้งงบ
          </button>
        </div>
      ) : (
        <>
          <section className="summary budget-sum">
            <div className="summary-main">
              <span className="label">ใช้ไปแล้ว</span>
              <Baht value={totalSpent} className="big" />
              <span className="hint">
                จากงบ <Baht value={totalLimit} />
              </span>
            </div>
          </section>

          <ul className="budget-list">
            {rows.map((r) => {
              const c = categoryOf(r.category, 'expense');
              return (
                <li key={r.category} className={`budget budget-${r.state}`}>
                  <div className="cat-line">
                    <span>{c.name}</span>
                    <span className="num">
                      <Baht value={r.spent} /> <span className="muted">/ {formatBaht(r.limit)}</span>
                    </span>
                  </div>
                  <Bar ratio={r.ratio} color={c.color} label={`${c.name} ใช้ไป ${Math.round(r.ratio * 100)}%`} />
                  <p className="budget-left small">
                    {r.left >= 0 ? (
                      <>
                        เหลือ <Baht value={r.left} />
                      </>
                    ) : (
                      <>
                        เกินไป <Baht value={-r.left} />
                      </>
                    )}
                  </p>
                </li>
              );
            })}
          </ul>

          {spentNoLimit.length > 0 && (
            <p className="muted small pad">
              หมวดที่ยังไม่มีงบ: {spentNoLimit.map((c) => categoryOf(c.category, 'expense').name).join(', ')}
            </p>
          )}

          <button type="button" className="btn btn-quiet" onClick={() => setEditing(true)}>
            แก้งบ
          </button>
        </>
      )}
    </div>
  );
}

function BudgetForm({
  limits,
  onSave,
  onCancel,
}: {
  limits: BudgetLimits;
  onSave: (l: BudgetLimits) => void;
  onCancel: () => void;
}) {
  const cats = categoriesOf('expense');
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(cats.map((c) => [c.id, limits[c.id] ? amountToInput(limits[c.id]!) : ''])),
  );
  const [bad, setBad] = useState<string | null>(null);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const next: BudgetLimits = {};
    for (const c of cats) {
      const raw = (values[c.id] ?? '').trim();
      if (!raw) continue;
      const v = parseAmount(raw);
      if (v === null) {
        setBad(c.id);
        return;
      }
      next[c.id] = v;
    }
    onSave(next);
  };

  return (
    <form className="budget-form" onSubmit={submit} noValidate>
      <p className="muted small">เว้นว่างไว้ ถ้าไม่อยากตั้งงบหมวดนั้น</p>
      {cats.map((c) => (
        <label key={c.id} className="budget-input">
          <span>{c.name}</span>
          <input
            inputMode="decimal"
            placeholder="ไม่ตั้ง"
            value={values[c.id] ?? ''}
            aria-invalid={bad === c.id}
            onChange={(e) => {
              setValues((v) => ({ ...v, [c.id]: e.target.value }));
              if (bad === c.id) setBad(null);
            }}
          />
        </label>
      ))}
      {bad && (
        <p className="form-error" role="alert">
          งบหมวด{categoryOf(bad, 'expense').name}ไม่ถูกต้อง
        </p>
      )}
      <div className="form-actions">
        <button type="button" className="btn btn-quiet" onClick={onCancel}>
          ยกเลิก
        </button>
        <button type="submit" className="btn btn-main">
          บันทึก
        </button>
      </div>
    </form>
  );
}
