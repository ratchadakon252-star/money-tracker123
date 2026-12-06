/** Largest single entry: 100 million baht. Mirrors firestore.rules. */
export const MAX_AMOUNT = 10_000_000_000;

/**
 * Reads what the user typed ("1,250.5", "฿ 80") into satang.
 * Returns null for anything that is not a positive amount with at most 2 decimals.
 */
export function parseAmount(input: string): number | null {
  const clean = normalizeAmount(input);
  if (!/^\d+(\.\d{0,2})?$/.test(clean)) return null;
  const [whole = '0', frac = ''] = clean.split('.');
  const satang = Number(whole) * 100 + Number(frac.padEnd(2, '0'));
  if (!Number.isSafeInteger(satang) || satang <= 0 || satang > MAX_AMOUNT) return null;
  return satang;
}

/**
 * Turns whatever a keyboard produced into plain "1250.50".
 * Thai keyboards and phone IMEs can send Thai digits (๔๗๕), full-width digits (４７５),
 * Arabic-Indic digits, or invisible marks (zero-width space) next to the number.
 * A comma followed by 1-2 digits at the end is a decimal comma ("59,50").
 */
export function normalizeAmount(input: string): string {
  let s = '';
  for (const ch of input) {
    const c = ch.codePointAt(0) ?? 0;
    if (c >= 0x30 && c <= 0x39) s += ch;
    else if (c >= 0x0e50 && c <= 0x0e59) s += String(c - 0x0e50); // Thai ๐-๙
    else if (c >= 0xff10 && c <= 0xff19) s += String(c - 0xff10); // full-width ０-９
    else if (c >= 0x0660 && c <= 0x0669) s += String(c - 0x0660); // Arabic-Indic
    else if (c >= 0x06f0 && c <= 0x06f9) s += String(c - 0x06f0); // Persian
    else if (ch === '.' || ch === '．' || ch === '。') s += '.';
    else if (ch === ',' || ch === '，') s += ',';
    // Spaces, zero-width marks and the baht sign are noise; drop them.
    else if (/[\s\u00a0\u200b-\u200d\u2060\ufeff฿]/.test(ch)) continue;
    // Anything else (a letter, "-", "e") stays, so the number is refused instead of guessed.
    else s += ch;
  }
  s = s.replace(/บาท$/, '');
  if (!s.includes('.') && /,\d{1,2}$/.test(s) && !/,\d{3}/.test(s)) s = s.replace(/,(\d{1,2})$/, '.$1');
  return s.replace(/,/g, '');
}

/** What the amount box keeps while typing: digits and one dot, at most 2 decimals. */
export function cleanAmountTyping(input: string): string {
  const s = normalizeAmount(input).replace(/[^0-9.]/g, '');
  const dot = s.indexOf('.');
  if (dot < 0) return s.replace(/^0+(?=\d)/, '');
  const whole = s.slice(0, dot).replace(/^0+(?=\d)/, '');
  const frac = s.slice(dot + 1).replace(/\./g, '').slice(0, 2);
  return `${whole || '0'}.${frac}`;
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
