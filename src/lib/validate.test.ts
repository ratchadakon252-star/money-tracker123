import { describe, expect, it } from 'vitest';
import type { TxInput } from '../types';
import { monthSummaryText } from './share';
import { validateTx } from './validate';

const ok: TxInput = { type: 'expense', amount: 100, category: 'food', note: '', date: '2026-12-05' };

describe('validateTx', () => {
  it('passes a normal entry', () => expect(validateTx(ok)).toBeNull());
  it.each<[string, Partial<TxInput>]>([
    ['zero', { amount: 0 }],
    ['float', { amount: 1.5 }],
    ['too big', { amount: 10_000_000_001 }],
    ['income category on expense', { category: 'salary' }],
    ['unknown category', { category: 'nope' }],
    ['bad date', { date: '2026-02-30' }],
    ['long note', { note: 'x'.repeat(201) }],
  ])('blocks %s', (_name, patch) => {
    expect(validateTx({ ...ok, ...patch })).not.toBeNull();
  });
});

describe('monthSummaryText', () => {
  it('lists totals and top spending', () => {
    const text = monthSummaryText('2026-12', { income: 3000000, expense: 60000, net: 2940000 }, [
      { category: 'transport', amount: 40000, share: 0.66 },
      { category: 'food', amount: 20000, share: 0.33 },
    ]);
    expect(text).toContain('สรุปเงิน ธันวาคม 2569');
    expect(text).toContain('เหลือ 29,400 บาท');
    expect(text).toContain('1. เดินทาง 400 บาท');
  });
});
