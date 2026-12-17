import { describe, expect, it } from 'vitest';
import {
  completionRate,
  focusMinutesByDay,
  focusStreak,
  plannedMinutesByDay,
  sessionMinutes,
  weekSummary,
} from './stats';
import type { FocusSession, Task, TimeBlock } from '../types';

const dates = ['2026-12-15', '2026-12-16', '2026-12-17'];

function mkSession(id: string, day: string, minutes: number): FocusSession {
  const startedAt = new Date(`${day}T10:00:00`).getTime();
  return { id, startedAt, endedAt: startedAt + minutes * 60_000, mode: 'pomodoro' };
}

describe('sessionMinutes', () => {
  it('computes duration', () => {
    expect(sessionMinutes(mkSession('a', '2026-12-15', 25))).toBe(25);
  });
});

describe('focusMinutesByDay', () => {
  it('aggregates by local day', () => {
    const map = focusMinutesByDay(
      [
        mkSession('a', '2026-12-15', 25),
        mkSession('b', '2026-12-15', 30),
        mkSession('c', '2026-12-17', 10),
      ],
      dates,
    );
    expect(map).toEqual({ '2026-12-15': 55, '2026-12-16': 0, '2026-12-17': 10 });
  });
});

describe('plannedMinutesByDay', () => {
  it('aggregates blocks inside the date range', () => {
    const blocks: TimeBlock[] = [
      { id: '1', date: '2026-12-15', startMin: 540, endMin: 600 },
      { id: '2', date: '2026-12-15', startMin: 600, endMin: 630 },
      { id: '3', date: '2026-12-18', startMin: 0, endMin: 30 },
    ];
    expect(plannedMinutesByDay(blocks, dates)).toEqual({
      '2026-12-15': 90,
      '2026-12-16': 0,
      '2026-12-17': 0,
    });
  });
});

describe('focusStreak', () => {
  it('counts consecutive days ending today', () => {
    const sessions = [
      mkSession('a', '2026-12-15', 25),
      mkSession('b', '2026-12-16', 25),
      mkSession('c', '2026-12-17', 25),
    ];
    expect(focusStreak(sessions, '2026-12-17')).toBe(3);
  });

  it('counts from yesterday when today has no session', () => {
    const sessions = [mkSession('a', '2026-12-15', 25), mkSession('b', '2026-12-16', 25)];
    expect(focusStreak(sessions, '2026-12-17')).toBe(2);
  });

  it('breaks on a gap', () => {
    const sessions = [
      mkSession('a', '2026-12-13', 25),
      mkSession('b', '2026-12-16', 25),
      mkSession('c', '2026-12-17', 25),
    ];
    expect(focusStreak(sessions, '2026-12-17')).toBe(2);
  });

  it('is zero without sessions', () => {
    expect(focusStreak([], '2026-12-17')).toBe(0);
  });
});

describe('completionRate', () => {
  it('counts done among done + scheduled tasks', () => {
    const tasks: Task[] = [
      { id: '1', title: 'a', priority: 'low', estimateMin: 10, status: 'done', createdAt: 0, dueDate: '2026-12-15' },
      { id: '2', title: 'b', priority: 'low', estimateMin: 10, status: 'todo', createdAt: 0, dueDate: '2026-12-15' },
      { id: '3', title: 'c', priority: 'low', estimateMin: 10, status: 'done', createdAt: 0 },
      { id: '4', title: 'd', priority: 'low', estimateMin: 10, status: 'todo', createdAt: 0 },
    ];
    expect(completionRate(tasks)).toBeCloseTo(2 / 3);
  });
});

describe('weekSummary', () => {
  it('summarizes a week from blocks, sessions and tasks', () => {
    const blocks: TimeBlock[] = [
      { id: '1', date: '2026-12-17', startMin: 540, endMin: 600 },
      { id: '2', date: '2026-12-21', startMin: 540, endMin: 600 },
    ];
    const sessions = [mkSession('s', '2026-12-17', 20)];
    const tasks: Task[] = [
      {
        id: 't',
        title: 'x',
        priority: 'low',
        estimateMin: 10,
        status: 'done',
        createdAt: 0,
        completedAt: new Date('2026-12-16T12:00:00').getTime(),
      },
    ];
    const w = weekSummary('2026-12-14', blocks, sessions, tasks);
    expect(w.dates[0]).toBe('2026-12-14');
    expect(w.dates[6]).toBe('2026-12-20');
    expect(w.plannedMin).toBe(60);
    expect(w.focusMin).toBe(20);
    expect(w.tasksDone).toBe(1);
    expect(w.sessionsCount).toBe(1);
    expect(w.activeDays).toBe(2);
    expect(w.focusByDay['2026-12-17']).toBe(20);
  });
});
