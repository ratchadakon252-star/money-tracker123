import type { TxInput } from '../types';
import { isCategoryFor } from './categories';
import { isValidDateKey } from './dates';
import { MAX_AMOUNT } from './money';

export const MAX_NOTE = 200;

/** Same limits as firestore.rules, so a bad entry is caught before it is sent. */
export function validateTx(tx: TxInput): string | null {
  if (tx.type !== 'income' && tx.type !== 'expense') return 'ประเภทไม่ถูกต้อง';
  if (!Number.isSafeInteger(tx.amount) || tx.amount <= 0) return 'ใส่จำนวนเงินมากกว่า 0';
  if (tx.amount > MAX_AMOUNT) return 'จำนวนเงินมากเกินไป';
  if (!isCategoryFor(tx.category, tx.type)) return 'เลือกหมวดก่อน';
  if (!isValidDateKey(tx.date)) return 'วันที่ไม่ถูกต้อง';
  if (tx.note.length > MAX_NOTE) return `โน้ตยาวได้ไม่เกิน ${MAX_NOTE} ตัว`;
  return null;
}
