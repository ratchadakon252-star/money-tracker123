import { describe, expect, it } from 'vitest';
import { amountToInput, cleanAmountTyping, formatBaht, MAX_AMOUNT, parseAmount } from './money';

describe('parseAmount', () => {
  it.each([
    ['120', 12000],
    ['59.5', 5950],
    ['59.50', 5950],
    ['0.01', 1],
    ['1,250.75', 125075],
    ['฿ 80', 8000],
    ['80.', 8000],
    ['0.1', 10],
  ])('%s -> %d satang', (input, out) => {
    expect(parseAmount(input)).toBe(out);
  });

  it.each(['', '0', '0.00', '-5', 'abc', '1.234', '1e5', '12.3.4', '100000001'])('rejects %s', (input) => {
    expect(parseAmount(input)).toBeNull();
  });

  it('accepts the max and rejects one satang more', () => {
    expect(parseAmount('100000000')).toBe(MAX_AMOUNT);
    expect(parseAmount('100000000.01')).toBeNull();
  });

  it('has no float drift: 0.1 + 0.2 baht is exactly 30 satang', () => {
    expect((parseAmount('0.1') ?? 0) + (parseAmount('0.2') ?? 0)).toBe(30);
  });
});

describe('other keyboards', () => {
  it.each([
    ['๔๗๕', 47500],
    ['４７５', 47500],
    ['475\u200b', 47500],
    ['\u200b4\u200b7\u200b5', 47500],
    ['\u00a0475\u00a0', 47500],
    ['59,50', 5950],
    ['1,250', 125000],
    ['1,250,000', 125000000],
    ['๑๒.๕', 1250],
  ])('%j -> %d', (input, out) => {
    expect(parseAmount(input)).toBe(out);
  });

  it('keeps the box tidy while typing', () => {
    expect(cleanAmountTyping('00475')).toBe('475');
    expect(cleanAmountTyping('12.345')).toBe('12.34');
    expect(cleanAmountTyping('1.2.3')).toBe('1.23');
    expect(cleanAmountTyping('.5')).toBe('0.5');
    expect(cleanAmountTyping('12a')).toBe('12');
    expect(cleanAmountTyping('๔๗๕')).toBe('475');
  });
});

describe('amountToInput', () => {
  it('round-trips with parseAmount', () => {
    for (const s of [1, 10, 99, 100, 5950, 125075, MAX_AMOUNT]) {
      expect(parseAmount(amountToInput(s))).toBe(s);
    }
  });
  it('drops .00', () => {
    expect(amountToInput(12000)).toBe('120');
    expect(amountToInput(5905)).toBe('59.05');
  });
});

describe('formatBaht', () => {
  it('shows decimals only when there are satang', () => {
    expect(formatBaht(125000)).toBe('1,250');
    expect(formatBaht(125050)).toBe('1,250.50');
    expect(formatBaht(-8000)).toBe('-80');
    expect(formatBaht(0)).toBe('0');
  });
});
