import type { FocusSession, Task, TimeBlock } from '../types';
import { addDays, toISODate } from './date';

export function sessionMinutes(s: FocusSession): number {
  return Math.max(0, (s.endedAt - s.startedAt) / 60_000);
}

export function initDayMap(dates: string[]): Record<string, number> {
  return Object.fromEntries(dates.map((d) => [d, 0]));
}

export function focusMinutesByDay(
  sessions: FocusSession[],
  dates: string[],
): Record<string, number> {
  const map = initDayMap(dates);
  for (const s of sessions) {
    const day = toISODate(new Date(s.startedAt));
    if (day in map) map[day] += sessionMinutes(s);
  }
  return map;
}

export function plannedMinutesByDay(
  blocks: TimeBlock[],
  dates: string[],
): Record<string, number> {
  const map = initDayMap(dates);
  for (const b of blocks) {
    if (b.date in map) map[b.date] += Math.max(0, b.endMin - b.startMin);
  }
  return map;
}

export function tasksDoneByDay(tasks: Task[], dates: string[]): Record<string, number> {
  const map = initDayMap(dates);
  for (const t of tasks) {
    if (t.status !== 'done' || !t.completedAt) continue;
    const day = toISODate(new Date(t.completedAt));
    if (day in map) map[day] += 1;
  }
  return map;
}

/** Доля выполненных задач из всех, что были сделаны или были запланированы на этот день. */
export function completionRate(tasks: Task[]): number {
  const relevant = tasks.filter((t) => t.status === 'done' || t.dueDate);
  if (relevant.length === 0) return 0;
  const done = relevant.filter((t) => t.status === 'done').length;
  return done / relevant.length;
}

/** Сколько дней подряд (включая сегодня или вчера) была фокус-сессия. */
export function focusStreak(sessions: FocusSession[], today: string): number {
  const days = new Set(sessions.map((s) => toISODate(new Date(s.startedAt))));
  if (days.size === 0) return 0;
  let cursor = today;
  if (!days.has(cursor)) {
    cursor = addDays(cursor, -1);
    if (!days.has(cursor)) return 0;
  }
  let streak = 0;
  while (days.has(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

export function totalFocusMinutes(sessions: FocusSession[]): number {
  return sessions.reduce((sum, s) => sum + sessionMinutes(s), 0);
}

export interface WeekSummary {
  weekStart: string;
  dates: string[];
  plannedMin: number;
  focusMin: number;
  tasksDone: number;
  sessionsCount: number;
  activeDays: number;
  plannedByDay: Record<string, number>;
  focusByDay: Record<string, number>;
}

/** Итоги недели (weekStart — понедельник) для страницы «Итоги недели». */
export function weekSummary(
  weekStart: string,
  blocks: TimeBlock[],
  sessions: FocusSession[],
  tasks: Task[],
): WeekSummary {
  const dates = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const inWeek = sessions.filter((s) => dates.includes(toISODate(new Date(s.startedAt))));
  const focus = focusMinutesByDay(inWeek, dates);
  const planned = plannedMinutesByDay(blocks, dates);
  const done = tasksDoneByDay(tasks, dates);
  return {
    weekStart,
    dates,
    plannedMin: Object.values(planned).reduce((a, b) => a + b, 0),
    focusMin: totalFocusMinutes(inWeek),
    tasksDone: Object.values(done).reduce((a, b) => a + b, 0),
    sessionsCount: inWeek.length,
    activeDays: dates.filter((d) => (focus[d] ?? 0) > 0 || (done[d] ?? 0) > 0).length,
    plannedByDay: planned,
    focusByDay: focus,
  };
}
