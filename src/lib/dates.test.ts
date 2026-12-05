import { describe, expect, it } from 'vitest';
import { addMonths, dayLabel, isValidDateKey, monthLabel, todayKey } from './dates';

describe('todayKey', () => {
  it('uses the local day, not UTC (the 00:00-07:00 Thailand bug)', () => {
    // 1 Jan 2026 at 00:30 local time. toISOString() would give 2025-12-31 in UTC+7.
    const justAfterMidnight = new Date(2026, 0, 1, 0, 30);
    expect(todayKey(justAfterMidnight)).toBe('2026-01-01');
    const lateNight = new Date(2026, 0, 1, 23, 59);
    expect(todayKey(lateNight)).toBe('2026-01-01');
  });
});

describe('isValidDateKey', () => {
  it.each(['2026-01-01', '2024-02-29', '2026-12-31'])('accepts %s', (k) => expect(isValidDateKey(k)).toBe(true));
  it.each(['2026-02-29', '2026-13-01', '2026-04-31', '26-01-01', '2026-1-1', '', '1999-12-31', 'abcd-ef-gh'])(
    'rejects %s',
    (k) => expect(isValidDateKey(k)).toBe(false),
  );
});

describe('addMonths', () => {
  it('crosses years both ways', () => {
    expect(addMonths('2026-12', 1)).toBe('2027-01');
    expect(addMonths('2026-01', -1)).toBe('2025-12');
    expect(addMonths('2026-03', -14)).toBe('2025-01');
  });
});

describe('labels', () => {
  it('uses the Buddhist year', () => {
    expect(monthLabel('2026-12')).toBe('ธันวาคม 2569');
  });
  it('says today and yesterday', () => {
    const now = new Date(2026, 11, 5, 9, 0);
    expect(dayLabel('2026-12-05', now)).toBe('วันนี้');
    expect(dayLabel('2026-12-04', now)).toBe('เมื่อวาน');
    expect(dayLabel('2026-12-01', now)).toBe('อ. 1 ธ.ค.');
  });
  it('yesterday works across a month edge', () => {
    expect(dayLabel('2026-11-30', new Date(2026, 11, 1, 8))).toBe('เมื่อวาน');
  });
});
