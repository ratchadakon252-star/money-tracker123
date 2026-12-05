import { describe, expect, it } from 'vitest';
import type { Transaction } from '../types';
import { importCsv, parseCsv, toCsv } from './csv';

const t = (p: Partial<Transaction>): Transaction => ({
  id: 'x',
  type: 'expense',
  amount: 12050,
  category: 'food',
  note: '',
  date: '2026-12-05',
  createdAt: 1,
  updatedAt: 1,
  ...p,
});

describe('parseCsv', () => {
  it('handles quotes, commas, new lines, CRLF and BOM', () => {
    const rows = parseCsv('\uFEFFa,b\r\n"x, y","say ""hi""\nok"\r\n\r\nlast,');
    expect(rows).toEqual([
      ['a', 'b'],
      ['x, y', 'say "hi"\nok'],
      ['last', ''],
    ]);
  });
});

describe('toCsv', () => {
  it('blocks Excel formulas in text', () => {
    const csv = toCsv([t({ note: '=HYPERLINK("http://bad")' })]);
    expect(csv).toContain(`"'=HYPERLINK(""http://bad"")"`);
  });
  it('starts with a BOM so Excel reads Thai', () => {
    expect(toCsv([]).charCodeAt(0)).toBe(0xfeff);
  });
});

describe('importCsv', () => {
  it('round-trips an export', () => {
    const src = [
      t({ id: 'a', note: 'ข้าวมันไก่, ไข่ดาว' }),
      t({ id: 'b', type: 'income', category: 'sales', amount: 150000, date: '2026-12-01', note: '-ลดราคา' }),
    ];
    const { rows, errors } = importCsv(toCsv(src));
    expect(errors).toEqual([]);
    expect(rows.map(({ id: _id, ...r }) => r)).toEqual([
      { type: 'income', amount: 150000, category: 'sales', note: '-ลดราคา', date: '2026-12-01' },
      { type: 'expense', amount: 12050, category: 'food', note: 'ข้าวมันไก่, ไข่ดาว', date: '2026-12-05' },
    ]);
  });

  it('gives the same ids when the same file is imported twice, and different ids for twin rows', () => {
    const file = 'date,type,category,amount,note\n2026-12-05,expense,อาหาร,50,\n2026-12-05,expense,อาหาร,50,\n';
    const a = importCsv(file).rows.map((r) => r.id);
    const b = importCsv(file).rows.map((r) => r.id);
    expect(a).toEqual(b);
    expect(new Set(a).size).toBe(2);
  });

  it('reads Thai type words and unknown categories go to อื่นๆ', () => {
    const { rows } = importCsv('date,type,category,amount\n2026-12-05,รายจ่าย (Expense),ค่ากาแฟ,45\n');
    expect(rows[0]).toMatchObject({ type: 'expense', category: 'other-out', amount: 4500 });
  });

  it('reports bad rows by line and keeps good ones', () => {
    const { rows, errors } = importCsv(
      'date,type,amount\n2026-12-05,expense,10\n2026-02-30,expense,10\n2026-12-05,loan,10\n2026-12-05,expense,-3\n',
    );
    expect(rows).toHaveLength(1);
    expect(errors.map((e) => e.line)).toEqual([3, 4, 5]);
  });

  it('needs the required headers', () => {
    expect(importCsv('foo,bar\n1,2\n').errors[0]?.line).toBe(1);
    expect(importCsv('').errors[0]?.reason).toBe('ไฟล์ว่าง');
  });
});
