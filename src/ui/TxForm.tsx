import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import type { Transaction, TxInput, TxType } from '../types';
import { categoriesOf, isCategoryFor } from '../lib/categories';
import { amountToInput, cleanAmountTyping, parseAmount } from '../lib/money';
import { addTx, removeTx, restoreTx, updateTx } from '../lib/repo';
import { MAX_NOTE, validateTx } from '../lib/validate';
import { CategoryIcon } from './CategoryIcon';
import { useToast } from './Toast';

const lastKey = (type: TxType) => `mt.lastCategory.${type}`;

function lastCategory(type: TxType): string {
  try {
    const v = localStorage.getItem(lastKey(type)) ?? '';
    return isCategoryFor(v, type) ? v : '';
  } catch {
    return '';
  }
}

export function TxForm({
  uid,
  editing,
  defaultDate,
  onDone,
}: {
  uid: string;
  editing: Transaction | null;
  defaultDate: string;
  onDone: () => void;
}) {
  const toast = useToast();
  const [type, setType] = useState<TxType>(editing?.type ?? 'expense');
  const [amount, setAmount] = useState(editing ? amountToInput(editing.amount) : '');
  const [category, setCategory] = useState(editing?.category ?? lastCategory('expense'));
  const [date, setDate] = useState(editing?.date ?? defaultDate);
  const [note, setNote] = useState(editing?.note ?? '');
  const [error, setError] = useState<string | null>(null);
  const amountRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    amountRef.current?.focus();
  }, []);

  const switchType = (t: TxType) => {
    if (t === type) return;
    setType(t);
    setCategory(lastCategory(t));
    setError(null);
  };

  const failed = (e: unknown) =>
    toast.show(e instanceof Error && e.message ? `บันทึกไม่สำเร็จ: ${e.message}` : 'บันทึกไม่สำเร็จ', { tone: 'error' });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const satang = parseAmount(amount);
    if (satang === null) {
      setError('ใส่จำนวนเงิน เช่น 120 หรือ 59.50');
      amountRef.current?.focus();
      return;
    }
    const input: TxInput = { type, amount: satang, category, date, note: note.trim() };
    const bad = validateTx(input);
    if (bad) return setError(bad);

    try {
      localStorage.setItem(lastKey(type), category);
    } catch {
      /* private mode: remembering is optional */
    }

    // Close at once. Offline, the server reply may take a long time; the list already shows it.
    if (editing) {
      updateTx(uid, editing, input).catch(failed);
      toast.show('แก้แล้ว');
    } else {
      addTx(uid, input).saved.catch(failed);
      toast.show('จดแล้ว');
    }
    onDone();
  };

  const remove = () => {
    if (!editing) return;
    const copy = editing;
    removeTx(uid, copy.id).catch(failed);
    toast.show('ลบแล้ว', { action: { label: 'ย้อนกลับ', run: () => void restoreTx(uid, copy).catch(failed) } });
    onDone();
  };

  return (
    <form className="tx-form" onSubmit={submit} noValidate>
      <div className="segmented" role="radiogroup" aria-label="ประเภท">
        {(['expense', 'income'] as const).map((t) => (
          <button
            key={t}
            type="button"
            role="radio"
            aria-checked={type === t}
            className={`seg ${type === t ? `seg-on seg-${t}` : ''}`}
            onClick={() => switchType(t)}
          >
            {t === 'expense' ? 'จ่าย' : 'รับ'}
          </button>
        ))}
      </div>

      <label className="amount-field">
        <span className="sr-only">จำนวนเงิน (บาท)</span>
        <span className="amount-prefix" aria-hidden="true">฿</span>
        <input
          ref={amountRef}
          inputMode="decimal"
          autoComplete="off"
          placeholder="0"
          value={amount}
          onChange={(e) => {
            setAmount(cleanAmountTyping(e.target.value));
            setError(null);
          }}
          aria-invalid={error !== null && parseAmount(amount) === null}
        />
      </label>

      <fieldset className="cats">
        <legend>หมวด</legend>
        <div className="cat-grid">
          {categoriesOf(type).map((c) => (
            <button
              key={c.id}
              type="button"
              className={`cat ${category === c.id ? 'cat-on' : ''}`}
              aria-pressed={category === c.id}
              style={{ '--cat': c.color } as CSSProperties}
              onClick={() => {
                setCategory(c.id);
                setError(null);
              }}
            >
              <CategoryIcon id={c.id} type={type} size={26} />
              {c.name}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="row-2">
        <label className="field">
          <span>วันที่</span>
          <input type="date" value={date} required onChange={(e) => setDate(e.target.value)} />
        </label>
        <label className="field grow">
          <span>โน้ต</span>
          <input
            value={note}
            maxLength={MAX_NOTE}
            placeholder="ไม่ใส่ก็ได้"
            onChange={(e) => setNote(e.target.value)}
          />
        </label>
      </div>

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      <div className="form-actions">
        {editing && (
          <button type="button" className="btn btn-quiet danger" onClick={remove}>
            ลบ
          </button>
        )}
        <button type="submit" className="btn btn-main">
          {editing ? 'บันทึก' : 'จด'}
        </button>
      </div>
    </form>
  );
}
