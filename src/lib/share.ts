import { categoryOf } from './categories';
import { monthLabel } from './dates';
import { formatBaht } from './money';
import type { CategoryTotal, Totals } from './summary';

/** Plain text for LINE, Messenger or notes. Replaces the old Gmail report. */
export function monthSummaryText(month: string, t: Totals, cats: readonly CategoryTotal[]): string {
  const lines = [
    `สรุปเงิน ${monthLabel(month)}`,
    `รับ ${formatBaht(t.income)} บาท`,
    `จ่าย ${formatBaht(t.expense)} บาท`,
    `เหลือ ${formatBaht(t.net)} บาท`,
  ];
  if (cats.length > 0) {
    lines.push('', 'จ่ายมากสุด');
    cats.slice(0, 3).forEach((c, i) => {
      lines.push(`${i + 1}. ${categoryOf(c.category, 'expense').name} ${formatBaht(c.amount)} บาท`);
    });
  }
  return lines.join('\n');
}
