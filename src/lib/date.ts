const MONDAY_INDEX = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'] as const;
const MONDAY_FULL = [
  'Понедельник',
  'Вторник',
  'Среда',
  'Четверг',
  'Пятница',
  'Суббота',
  'Воскресенье',
] as const;

/** Локальная дата в формате yyyy-mm-dd (без сдвига часового пояса). */
export function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function fromISODate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function todayISO(): string {
  return toISODate(new Date());
}

export function addDays(iso: string, days: number): string {
  const d = fromISODate(iso);
  d.setDate(d.getDate() + days);
  return toISODate(d);
}

export function startOfWeek(iso: string): string {
  const d = fromISODate(iso);
  const diff = (d.getDay() + 6) % 7; // Пн = 0
  return addDays(iso, -diff);
}

export function weekDates(iso: string): string[] {
  const start = startOfWeek(iso);
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

/** 0 = Пн … 6 = Вс */
export function weekdayIndex(iso: string): number {
  return (fromISODate(iso).getDay() + 6) % 7;
}

export function weekdayShort(index: number): string {
  return MONDAY_INDEX[((index % 7) + 7) % 7];
}

export function weekdayFull(index: number): string {
  return MONDAY_FULL[((index % 7) + 7) % 7];
}

const dayFmt = new Intl.DateTimeFormat('ru-RU', {
  weekday: 'short',
  day: 'numeric',
  month: 'long',
});

const dayShortFmt = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric',
  month: 'short',
});

const monthFmt = new Intl.DateTimeFormat('ru-RU', { month: 'long', year: 'numeric' });

export function formatDayHuman(iso: string): string {
  return dayFmt.format(fromISODate(iso)).replace(' г.', '');
}

export function formatDayShort(iso: string): string {
  return dayShortFmt.format(fromISODate(iso)).replace('.', '');
}

export function formatMonth(iso: string): string {
  return monthFmt.format(fromISODate(iso));
}

export function isToday(iso: string): boolean {
  return iso === todayISO();
}

export function isPast(iso: string): boolean {
  return iso < todayISO();
}

export function formatWeekRange(startIso: string, endIso: string): string {
  return `${formatDayShort(startIso)} — ${formatDayShort(endIso)}`;
}

/** Разница в календарных днях между датами. */
export function diffDays(a: string, b: string): number {
  const ms = fromISODate(a).getTime() - fromISODate(b).getTime();
  return Math.round(ms / 86_400_000);
}
