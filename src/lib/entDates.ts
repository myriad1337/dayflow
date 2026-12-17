import { diffDays } from './date';

export interface EntWindow {
  id: string;
  name: string;
  short: string;
  start: string; // yyyy-mm-dd
  end: string;
  registrationStart: string;
  registrationEnd: string;
}

/**
 * Окна ЕНТ по Правилам проведения ЕНТ (п. 74, 74-1): даты повторяются каждый
 * календарный год. Точные дни внутри окон НЦТ объявляет на testcenter.kz.
 * Источник: adilet.zan.kz/rus/docs/V1700015173, testcenter.kz (ЕНТ-2027).
 */
export function entWindowsForYear(year: number): EntWindow[] {
  const y = String(year);
  const prev = String(year - 1);
  return [
    {
      id: `${y}-jan`,
      name: 'Январское ЕНТ',
      short: 'Январь',
      start: `${y}-01-10`,
      end: `${y}-02-10`,
      registrationStart: `${prev}-12-20`,
      registrationEnd: `${prev}-12-30`,
    },
    {
      id: `${y}-mar`,
      name: 'Мартовское ЕНТ',
      short: 'Март',
      start: `${y}-03-01`,
      end: `${y}-04-06`,
      registrationStart: `${y}-02-15`,
      registrationEnd: `${y}-02-25`,
    },
    {
      id: `${y}-main`,
      name: 'Основное ЕНТ',
      short: 'Основное',
      start: `${y}-05-10`,
      end: `${y}-07-10`,
      registrationStart: `${y}-04-10`,
      registrationEnd: `${y}-04-25`,
    },
    {
      id: `${y}-aug`,
      name: 'Августовское ЕНТ',
      short: 'Август',
      start: `${y}-08-10`,
      end: `${y}-08-20`,
      registrationStart: `${y}-07-25`,
      registrationEnd: `${y}-08-05`,
    },
  ];
}

/** Ближайшие окна ЕНТ, начиная с сегодняшнего дня. */
export function upcomingEntWindows(today: string, limit = 4): EntWindow[] {
  const year = Number(today.slice(0, 4));
  const all = [...entWindowsForYear(year), ...entWindowsForYear(year + 1)];
  return all
    .filter((w) => w.end >= today)
    .sort((a, b) => a.start.localeCompare(b.start))
    .slice(0, limit);
}

export type EntWindowStatus = 'upcoming' | 'registration' | 'active' | 'past';

export function entWindowStatus(w: EntWindow, today: string): EntWindowStatus {
  if (today > w.end) return 'past';
  if (today >= w.start) return 'active';
  if (today >= w.registrationStart && today <= w.registrationEnd) return 'registration';
  return 'upcoming';
}

export function daysUntilStart(w: EntWindow, today: string): number {
  return Math.max(0, diffDays(w.start, today));
}
