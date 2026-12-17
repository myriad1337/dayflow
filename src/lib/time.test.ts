import { describe, expect, it } from 'vitest';
import {
  distributeIntoGaps,
  formatDuration,
  freeGaps,
  freeMinutes,
  labelToMinutes,
  mergeIntervals,
  minutesToLabel,
  nextFreeSlot,
  snap,
} from './time';

describe('minutesToLabel / labelToMinutes', () => {
  it('formats minutes as HH:MM', () => {
    expect(minutesToLabel(0)).toBe('00:00');
    expect(minutesToLabel(570)).toBe('09:30');
    expect(minutesToLabel(1440)).toBe('24:00');
  });

  it('parses HH:MM back to minutes', () => {
    expect(labelToMinutes('09:30')).toBe(570);
    expect(labelToMinutes('00:00')).toBe(0);
    expect(labelToMinutes('24:00')).toBe(1440);
  });

  it('roundtrips', () => {
    for (const m of [0, 15, 60, 725, 1440]) expect(labelToMinutes(minutesToLabel(m))).toBe(m);
  });
});

describe('snap', () => {
  it('snaps to a step', () => {
    expect(snap(7, 15)).toBe(0);
    expect(snap(8, 15)).toBe(15);
    expect(snap(37, 15)).toBe(30);
    expect(snap(38, 15)).toBe(45);
  });
});

describe('formatDuration', () => {
  it('formats short and long durations', () => {
    expect(formatDuration(45)).toBe('45 мин');
    expect(formatDuration(60)).toBe('1 ч');
    expect(formatDuration(90)).toBe('1 ч 30 мин');
  });
});

describe('mergeIntervals', () => {
  it('merges overlapping and touching intervals', () => {
    expect(
      mergeIntervals([
        { start: 10, end: 20 },
        { start: 15, end: 25 },
        { start: 25, end: 30 },
        { start: 40, end: 45 },
      ]),
    ).toEqual([
      { start: 10, end: 30 },
      { start: 40, end: 45 },
    ]);
  });
});

describe('freeGaps', () => {
  it('returns the whole range when nothing is planned', () => {
    expect(freeGaps(540, 1080, [])).toEqual([{ start: 540, end: 1080 }]);
  });

  it('finds gaps around and between blocks', () => {
    expect(
      freeGaps(540, 1080, [
        { start: 600, end: 660 },
        { start: 700, end: 800 },
      ]),
    ).toEqual([
      { start: 540, end: 600 },
      { start: 660, end: 700 },
      { start: 800, end: 1080 },
    ]);
  });

  it('merges overlapping blocks and clips to the range', () => {
    expect(
      freeGaps(540, 660, [
        { start: 500, end: 570 },
        { start: 560, end: 620 },
      ]),
    ).toEqual([{ start: 620, end: 660 }]);
  });

  it('counts free minutes', () => {
    expect(freeMinutes(540, 660, [{ start: 570, end: 600 }])).toBe(90);
  });
});

describe('nextFreeSlot', () => {
  it('finds the first gap that fits', () => {
    expect(nextFreeSlot([{ start: 540, end: 570 }], 540, 45)).toBe(570);
  });

  it('returns null when the day is full', () => {
    expect(nextFreeSlot([{ start: 0, end: 1440 }], 0, 15)).toBeNull();
  });
});

describe('distributeIntoGaps', () => {
  it('places tasks in order into free windows', () => {
    expect(
      distributeIntoGaps(
        [{ start: 600, end: 660 }],
        [{ duration: 30 }, { duration: 60 }, { duration: 120 }],
        540,
        720,
      ),
    ).toEqual([
      { start: 540, end: 570 },
      { start: 660, end: 720 },
    ]);
  });

  it('returns empty when nothing fits', () => {
    expect(distributeIntoGaps([{ start: 0, end: 1440 }], [{ duration: 30 }], 0, 1440)).toEqual([]);
  });
});
