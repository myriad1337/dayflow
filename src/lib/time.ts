import type { TimeBlock } from '../types';

export const MIN_IN_DAY = 24 * 60;
export const SNAP_MIN = 15;
export const MIN_BLOCK = 15;

export interface Interval {
  start: number;
  end: number;
}

export function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

export function snap(min: number, step = SNAP_MIN): number {
  return Math.round(min / step) * step;
}

export function minutesToLabel(min: number): string {
  const m = clamp(Math.round(min), 0, MIN_IN_DAY);
  const h = Math.floor(m / 60);
  const mm = m % 60;
  return `${String(h).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function labelToMinutes(label: string): number {
  const [h, m] = label.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return clamp(h * 60 + m, 0, MIN_IN_DAY);
}

export function formatDuration(min: number): string {
  const m = Math.max(0, Math.round(min));
  if (m < 60) return `${m} мин`;
  const h = Math.floor(m / 60);
  const rest = m % 60;
  return rest ? `${h} ч ${rest} мин` : `${h} ч`;
}

export function blockDuration(b: TimeBlock): number {
  return Math.max(0, b.endMin - b.startMin);
}

export function totalBlockMinutes(blocks: TimeBlock[]): number {
  return blocks.reduce((sum, b) => sum + blockDuration(b), 0);
}

export function overlaps(aStart: number, aEnd: number, bStart: number, bEnd: number): boolean {
  return aStart < bEnd && bStart < aEnd;
}

/** Объединяет пересекающиеся интервалы. */
export function mergeIntervals(intervals: Interval[]): Interval[] {
  const sorted = intervals
    .filter((i) => i.end > i.start)
    .map((i) => ({ ...i }))
    .sort((a, b) => a.start - b.start);
  const merged: Interval[] = [];
  for (const cur of sorted) {
    const last = merged[merged.length - 1];
    if (last && cur.start <= last.end) {
      last.end = Math.max(last.end, cur.end);
    } else {
      merged.push(cur);
    }
  }
  return merged;
}

/** Свободные окна в диапазоне с учётом занятых блоков. */
export function freeGaps(rangeStart: number, rangeEnd: number, blocks: Interval[]): Interval[] {
  const busy = mergeIntervals(
    blocks
      .map((b) => ({ start: clamp(b.start, rangeStart, rangeEnd), end: clamp(b.end, rangeStart, rangeEnd) }))
      .filter((b) => b.end > b.start),
  );
  const gaps: Interval[] = [];
  let cursor = rangeStart;
  for (const b of busy) {
    if (b.start > cursor) gaps.push({ start: cursor, end: b.start });
    cursor = Math.max(cursor, b.end);
  }
  if (cursor < rangeEnd) gaps.push({ start: cursor, end: rangeEnd });
  return gaps;
}

export function freeMinutes(rangeStart: number, rangeEnd: number, blocks: Interval[]): number {
  return freeGaps(rangeStart, rangeEnd, blocks).reduce((s, g) => s + (g.end - g.start), 0);
}

export function findOverlapIds(blocks: TimeBlock[]): Set<string> {
  const ids = new Set<string>();
  for (let i = 0; i < blocks.length; i++) {
    for (let j = i + 1; j < blocks.length; j++) {
      const a = blocks[i];
      const b = blocks[j];
      if (overlaps(a.startMin, a.endMin, b.startMin, b.endMin)) {
        ids.add(a.id);
        ids.add(b.id);
      }
    }
  }
  return ids;
}

/** Первое свободное окно нужной длины, начиная с fromMin. */
export function nextFreeSlot(
  blocks: Interval[],
  fromMin: number,
  duration: number,
  dayEnd = MIN_IN_DAY,
): number | null {
  const start = clamp(fromMin, 0, dayEnd);
  for (const gap of freeGaps(start, dayEnd, blocks)) {
    if (gap.end - gap.start >= duration) return gap.start;
  }
  return null;
}

/** Раскладывает задачи по свободным окнам: [{start,end}] в порядке очереди. */
export function distributeIntoGaps(
  blocks: Interval[],
  tasks: { duration: number }[],
  rangeStart: number,
  rangeEnd: number,
): { start: number; end: number }[] {
  const result: { start: number; end: number }[] = [];
  const busy = mergeIntervals(blocks);
  let cursor = rangeStart;
  for (const task of tasks) {
    const duration = Math.max(MIN_BLOCK, task.duration);
    let placed = false;
    for (const gap of freeGaps(cursor, rangeEnd, busy)) {
      if (gap.end - gap.start >= duration) {
        result.push({ start: gap.start, end: gap.start + duration });
        busy.push({ start: gap.start, end: gap.start + duration });
        busy.sort((a, b) => a.start - b.start);
        cursor = gap.start + duration;
        placed = true;
        break;
      }
    }
    if (!placed) break;
  }
  return result;
}

export function minutesToTimeInput(min: number): string {
  return minutesToLabel(min);
}
