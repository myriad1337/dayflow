import { describe, expect, it } from 'vitest';
import {
  daysUntilStart,
  entWindowStatus,
  entWindowsForYear,
  upcomingEntWindows,
} from './entDates';

describe('entWindowsForYear', () => {
  it('builds four windows with the dates from the ЕНТ rules', () => {
    const [jan, mar, main, aug] = entWindowsForYear(2027);
    expect(jan.start).toBe('2027-01-10');
    expect(jan.end).toBe('2027-02-10');
    expect(jan.registrationStart).toBe('2026-12-20');
    expect(jan.registrationEnd).toBe('2026-12-30');
    expect(mar.start).toBe('2027-03-01');
    expect(mar.end).toBe('2027-04-06');
    expect(main.start).toBe('2027-05-10');
    expect(main.end).toBe('2027-07-10');
    expect(aug.start).toBe('2027-08-10');
    expect(aug.end).toBe('2027-08-20');
  });
});

describe('upcomingEntWindows', () => {
  it('returns the nearest windows from today', () => {
    const list = upcomingEntWindows('2026-12-17');
    expect(list.map((w) => w.start)).toEqual([
      '2027-01-10',
      '2027-03-01',
      '2027-05-10',
      '2027-08-10',
    ]);
  });

  it('moves on after a window ends', () => {
    const list = upcomingEntWindows('2027-02-11');
    expect(list[0].start).toBe('2027-03-01');
  });

  it('keeps the current window while it is still running', () => {
    const list = upcomingEntWindows('2027-06-01');
    expect(list[0].start).toBe('2027-05-10');
    expect(list[1].start).toBe('2027-08-10');
    expect(list[2].start).toBe('2028-01-10');
  });
});

describe('entWindowStatus', () => {
  const jan = entWindowsForYear(2027)[0];
  it('detects registration, upcoming, active and past', () => {
    expect(entWindowStatus(jan, '2026-12-21')).toBe('registration');
    expect(entWindowStatus(jan, '2027-01-05')).toBe('upcoming');
    expect(entWindowStatus(jan, '2027-01-11')).toBe('active');
    expect(entWindowStatus(jan, '2027-02-11')).toBe('past');
  });
});

describe('daysUntilStart', () => {
  it('counts days to the window', () => {
    expect(daysUntilStart(entWindowsForYear(2027)[0], '2026-12-17')).toBe(24);
  });

  it('never returns negative values', () => {
    expect(daysUntilStart(entWindowsForYear(2027)[0], '2027-01-20')).toBe(0);
  });
});
