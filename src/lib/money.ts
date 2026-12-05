/** Largest single entry: 100 million baht. Mirrors firestore.rules. */
export const MAX_AMOUNT = 10_000_000_000;

/**
 * Reads what the user typed ("1,250.5", "฿ 80") into satang.
 * Returns null for anything that is not a positive amount with at most 2 decimals.
 */
export function parseAmount(input: string): number | null {
  const clean = input.replace(/[฿,\s]/g, '');
  if (!/^\d+(\.\d{0,2})?$/.test(clean)) return null;
  const [whole = '0', frac = ''] = clean.split('.');
  const satang = Number(whole) * 100 + Number(frac.padEnd(2, '0'));
  if (!Number.isSafeInteger(satang) || satang <= 0 || satang > MAX_AMOUNT) return null;
  return satang;
}

/** Satang back to an editable string, "1250.50" or "80". */
export function amountToInput(satang: number): string {
  const whole = Math.trunc(satang / 100);
  const frac = Math.abs(satang % 100);
  return frac === 0 ? String(whole) : `${whole}.${String(frac).padStart(2, '0')}`;
}

const whole = new Intl.NumberFormat('th-TH', { maximumFractionDigits: 0 });
const cents = new Intl.NumberFormat('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** "1,250" or "1,250.50". Decimals only show when there are satang. */
export function formatBaht(satang: number): string {
  const abs = Math.abs(satang);
  const text = abs % 100 === 0 ? whole.format(abs / 100) : cents.format(abs / 100);
  return satang < 0 ? `-${text}` : text;
}

/** "+1,250" / "-80" for list rows. */
export function formatSigned(satang: number, type: 'income' | 'expense'): string {
  return `${type === 'income' ? '+' : '-'}${formatBaht(satang)}`;
}
