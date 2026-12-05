import type { Transaction, TxInput, TxType } from '../types';
import { categoryOf, findCategory, OTHER_ID } from './categories';
import { isValidDateKey } from './dates';
import { amountToInput, parseAmount } from './money';
import { MAX_NOTE, validateTx } from './validate';

const HEADER = ['date', 'type', 'category', 'amount', 'note'];

/** Excel runs cells that start with these as formulas. */
const FORMULA_START = /^[=+\-@\t\r]/;

function cell(value: string): string {
  const safe = FORMULA_START.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

/** UTF-8 BOM first so Excel shows Thai correctly. */
export function toCsv(txs: readonly Transaction[]): string {
  const rows = [...txs]
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.createdAt - b.createdAt))
    .map((t) =>
      [
        t.date,
        t.type,
        categoryOf(t.category, t.type).name,
        amountToInput(t.amount),
        t.note,
      ]
        .map(cell)
        .join(','),
    );
  return '\uFEFF' + [HEADER.join(','), ...rows].join('\r\n') + '\r\n';
}

/** RFC 4180 reader: quoted cells, "" escapes, CRLF or LF, commas and newlines inside quotes. */
export function parseCsv(text: string): string[][] {
  const src = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
  const rows: string[][] = [];
  let row: string[] = [];
  let value = '';
  let quoted = false;

  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          value += '"';
          i++;
        } else {
          quoted = false;
        }
      } else {
        value += ch;
      }
      continue;
    }
    if (ch === '"' && value === '') quoted = true;
    else if (ch === ',') {
      row.push(value);
      value = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i++;
      row.push(value);
      rows.push(row);
      row = [];
      value = '';
    } else value += ch;
  }
  if (value !== '' || row.length > 0) {
    row.push(value);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ''));
}

export interface ImportRow extends TxInput {
  /** Same row content always gets the same id, so importing a file twice adds nothing. */
  id: string;
}

export interface ImportResult {
  rows: ImportRow[];
  errors: { line: number; reason: string }[];
}

function readType(v: string): TxType | null {
  const s = v.trim().toLowerCase();
  if (s === 'income' || s.startsWith('รายรับ')) return 'income';
  if (s === 'expense' || s.startsWith('รายจ่าย')) return 'expense';
  return null;
}

function unguard(v: string): string {
  return v.startsWith("'") && FORMULA_START.test(v.slice(1)) ? v.slice(1) : v;
}

export function importCsv(text: string): ImportResult {
  const table = parseCsv(text);
  const result: ImportResult = { rows: [], errors: [] };
  if (table.length === 0) {
    result.errors.push({ line: 1, reason: 'ไฟล์ว่าง' });
    return result;
  }

  const head = (table[0] ?? []).map((h) => h.trim().toLowerCase());
  const col = (name: string) => head.indexOf(name);
  const idx = { date: col('date'), type: col('type'), category: col('category'), amount: col('amount'), note: col('note') };
  if (idx.date < 0 || idx.type < 0 || idx.amount < 0) {
    result.errors.push({ line: 1, reason: 'ต้องมีหัวตาราง date, type, amount' });
    return result;
  }

  const seen = new Map<string, number>();
  table.slice(1).forEach((r, i) => {
    const line = i + 2;
    const get = (k: number) => (k >= 0 ? unguard((r[k] ?? '').trim()) : '');
    const type = readType(get(idx.type));
    if (!type) return result.errors.push({ line, reason: 'type ต้องเป็น income หรือ expense' });
    const date = get(idx.date);
    if (!isValidDateKey(date)) return result.errors.push({ line, reason: 'date ต้องเป็นแบบ 2026-12-31' });
    const amount = parseAmount(get(idx.amount));
    if (amount === null) return result.errors.push({ line, reason: 'amount ไม่ถูกต้อง' });
    const category = findCategory(get(idx.category), type)?.id ?? OTHER_ID[type];
    const note = get(idx.note).slice(0, MAX_NOTE);

    const tx: TxInput = { type, amount, category, note, date };
    const bad = validateTx(tx);
    if (bad) return result.errors.push({ line, reason: bad });

    const key = `${date}|${type}|${amount}|${category}|${note}`;
    const n = (seen.get(key) ?? 0) + 1;
    seen.set(key, n);
    result.rows.push({ ...tx, id: `imp-${hash(`${key}|${n}`)}` });
  });
  return result;
}

/** FNV-1a, 2 rounds for 64 bits of id. Not for security, only for stable ids. */
function hash(s: string): string {
  let a = 0x811c9dc5;
  let b = 0x01000193 ^ s.length;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    a = Math.imul(a ^ c, 0x01000193);
    b = Math.imul(b ^ c, 0x5bd1e995);
  }
  return (a >>> 0).toString(16).padStart(8, '0') + (b >>> 0).toString(16).padStart(8, '0');
}
