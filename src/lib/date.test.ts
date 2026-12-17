import { describe, expect, it } from 'vitest';
import { addDays, diffDays, fromISODate, startOfWeek, toISODate, weekDates, weekdayIndex } from './date';

describe('date utils', () => {
  it('adds days across month boundaries', () => {
    expect(addDays('2026-01-31', 1)).toBe('2026-02-01');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-12-16', -7)).toBe('2026-12-09');
  });

  it('starts the week on Monday', () => {
    expect(startOfWeek('2026-12-16')).toBe('2026-12-14');
    expect(startOfWeek('2026-12-14')).toBe('2026-12-14');
    expect(startOfWeek('2026-12-20')).toBe('2026-12-14');
  });

  it('builds a seven-day week', () => {
    const week = weekDates('2026-12-16');
    expect(week).toHaveLength(7);
    expect(week[0]).toBe('2026-12-14');
    expect(week[6]).toBe('2026-12-20');
  });

  it('maps weekday index with Monday = 0', () => {
    expect(weekdayIndex('2026-12-14')).toBe(0);
    expect(weekdayIndex('2026-12-20')).toBe(6);
  });

  it('roundtrips ISO dates', () => {
    expect(toISODate(fromISODate('2026-12-16'))).toBe('2026-12-16');
  });

  it('diffs days', () => {
    expect(diffDays('2026-12-20', '2026-12-14')).toBe(6);
  });
});
