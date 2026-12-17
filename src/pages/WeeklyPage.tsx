import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import {
  addDays,
  formatWeekRange,
  startOfWeek,
  todayISO,
  weekdayFull,
  weekdayIndex,
  weekdayShort,
} from '../lib/date';
import { weekSummary, type WeekSummary } from '../lib/stats';
import { formatDuration } from '../lib/time';
import { PageHeader } from '../components/layout/PageHeader';
import { IconButton } from '../components/ui/Button';
import { Icon, type IconName } from '../components/ui/Icon';
import { ProgressBar } from '../components/ui/ProgressBar';
import { EmptyState } from '../components/ui/EmptyState';

function DeltaBadge({
  delta,
  format,
  better,
}: {
  delta: number;
  format: (n: number) => string;
  better: 'up' | 'down' | 'neutral';
}) {
  if (delta === 0) {
    return (
      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-400 dark:bg-slate-800 dark:text-slate-500">
        0
      </span>
    );
  }
  const good = better === 'up' ? delta > 0 : better === 'down' ? delta < 0 : delta > 0;
  return (
    <span
      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold tabular-nums ${
        good
          ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-300'
          : 'bg-rose-50 text-rose-500 dark:bg-rose-500/10 dark:text-rose-300'
      }`}
    >
      {delta > 0 ? '+' : '−'}
      {format(Math.abs(delta))}
    </span>
  );
}

function buildInsights(cur: WeekSummary, prev: WeekSummary): string[] {
  const out: string[] = [];
  if (prev.focusMin > 0) {
    const d = Math.round(cur.focusMin - prev.focusMin);
    if (d > 0) {
      out.push(
        `Фокус вырос на ${formatDuration(d)} (+${Math.round((d / prev.focusMin) * 100)}%) к прошлой неделе.`,
      );
    } else if (d < 0) {
      out.push(`Фокус упал на ${formatDuration(-d)} к прошлой неделе.`);
    } else {
      out.push('Фокус на уровне прошлой недели.');
    }
  } else if (cur.focusMin > 0) {
    out.push(`Первый фокус за период: ${formatDuration(cur.focusMin)}.`);
  }

  if (cur.tasksDone !== prev.tasksDone) {
    out.push(
      `Задач выполнено: ${cur.tasksDone} (${cur.tasksDone > prev.tasksDone ? '+' : ''}${
        cur.tasksDone - prev.tasksDone
      } к прошлой неделе).`,
    );
  }

  const bestDay = cur.dates.reduce(
    (best, d) => ((cur.focusByDay[d] ?? 0) > (cur.focusByDay[best] ?? 0) ? d : best),
    cur.dates[0],
  );
  if ((cur.focusByDay[bestDay] ?? 0) > 0) {
    out.push(
      `Лучший день: ${weekdayFull(weekdayIndex(bestDay))} — ${formatDuration(
        cur.focusByDay[bestDay],
      )} в фокусе.`,
    );
  }

  if (cur.plannedMin > cur.focusMin * 1.5 && cur.plannedMin > 0) {
    out.push('План заметно опережает факт: защитите время под фокус или уменьшите загрузку.');
  }
  if (cur.activeDays >= 5) {
    out.push(`${cur.activeDays} активных дней из 7 — хорошая стабильность.`);
  }
  if (out.length === 0) {
    out.push('Пока мало данных: запланируйте день и проведите фокус-сессию.');
  }
  return out.slice(0, 4);
}

export function WeeklyPage() {
  const today = todayISO();
  const [anchor, setAnchor] = useState(today);
  const weekStart = startOfWeek(anchor);
  const isCurrentWeek = weekStart === startOfWeek(today);
  const isSunday = weekdayIndex(today) === 6;

  const rangeStart = addDays(weekStart, -7 * 4);
  const rangeDates = Array.from({ length: 35 }, (_, i) => addDays(rangeStart, i));

  const blocks = useLiveQuery(() => db.blocks.where('date').anyOf(rangeDates).toArray(), [rangeDates.join('|')]) ?? [];
  const sessions = useLiveQuery(() => db.sessions.toArray(), []) ?? [];
  const tasks = useLiveQuery(() => db.tasks.toArray(), []) ?? [];

  const current = weekSummary(weekStart, blocks, sessions, tasks);
  const previous = weekSummary(addDays(weekStart, -7), blocks, sessions, tasks);
  const history = Array.from({ length: 4 }, (_, i) =>
    weekSummary(addDays(weekStart, -7 * (i + 1)), blocks, sessions, tasks),
  );

  const max = Math.max(
    60,
    ...Object.values(current.plannedByDay),
    ...Object.values(current.focusByDay),
  );
  const insights = buildInsights(current, previous);

  const rows: {
    label: string;
    icon: IconName;
    cur: number;
    prev: number;
    format: (n: number) => string;
    better: 'up' | 'down' | 'neutral';
  }[] = [
    { label: 'Запланировано', icon: 'briefcase', cur: current.plannedMin, prev: previous.plannedMin, format: formatDuration, better: 'neutral' },
    { label: 'В фокусе', icon: 'timer', cur: current.focusMin, prev: previous.focusMin, format: formatDuration, better: 'up' },
    { label: 'Задач выполнено', icon: 'check', cur: current.tasksDone, prev: previous.tasksDone, format: String, better: 'up' },
    { label: 'Фокус-сессий', icon: 'flame', cur: current.sessionsCount, prev: previous.sessionsCount, format: String, better: 'up' },
    { label: 'Активных дней', icon: 'sun', cur: current.activeDays, prev: previous.activeDays, format: (n) => `${n}/7`, better: 'up' },
  ];

  const weekIsEmpty =
    current.plannedMin === 0 && current.focusMin === 0 && current.tasksDone === 0;

  return (
    <div>
      <PageHeader
        title="Итоги недели"
        subtitle={`${formatWeekRange(current.dates[0], current.dates[6])}${
          isCurrentWeek ? ' · неделя идёт' : ''
        }`}
      >
        <div className="flex items-center gap-0.5 rounded-xl bg-white p-1 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
          <IconButton label="Прошлая неделя" onClick={() => setAnchor(addDays(anchor, -7))} className="h-8 w-8">
            <Icon name="chevron-left" size={17} />
          </IconButton>
          <button
            type="button"
            onClick={() => setAnchor(today)}
            className="px-1.5 text-xs font-medium text-slate-600 hover:text-indigo-600 dark:text-slate-300 dark:hover:text-indigo-400"
          >
            Сейчас
          </button>
          <IconButton label="Следующая неделя" onClick={() => setAnchor(addDays(anchor, 7))} className="h-8 w-8">
            <Icon name="chevron-right" size={17} />
          </IconButton>
        </div>
      </PageHeader>

      {isSunday && isCurrentWeek && (
        <div className="mb-4 flex items-center gap-2 rounded-2xl bg-emerald-50 px-4 py-3 text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-500/20">
          <Icon name="sparkles" size={18} />
          <div>
            <p className="text-sm font-semibold">Сегодня воскресенье — неделя закрыта</p>
            <p className="text-[11px] opacity-80">
              Ниже автоматическое сравнение с прошлой неделей и графики по дням.
            </p>
          </div>
        </div>
      )}

      {weekIsEmpty && (
        <div className="mb-4">
          <EmptyState
            icon="target"
            title="За эту неделю пока нет данных"
            description="Итоги считаются из тайм-блоков, фокус-сессий и выполненных задач."
          />
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl bg-white p-4 ring-1 ring-slate-200/70 dark:bg-slate-900 dark:ring-slate-800">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-sm font-semibold">Эта неделя vs прошлая</h2>
            <span className="text-[10px] text-slate-400">прошлая: {formatWeekRange(previous.dates[0], previous.dates[6])}</span>
          </div>
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {rows.map((row) => (
              <li key={row.label} className="flex items-center gap-2 py-2.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                  <Icon name={row.icon} size={14} />
                </span>
                <span className="min-w-0 flex-1 truncate text-sm">{row.label}</span>
                <span className="shrink-0 text-sm font-semibold tabular-nums">{row.format(row.cur)}</span>
                <span className="w-12 shrink-0 text-right text-[10px] tabular-nums text-slate-400">
                  было {row.format(row.prev)}
                </span>
                <DeltaBadge delta={row.cur - row.prev} format={row.format} better={row.better} />
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl bg-white p-4 ring-1 ring-slate-200/70 dark:bg-slate-900 dark:ring-slate-800">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold">График недели</h2>
            <div className="flex items-center gap-3 text-[10px] text-slate-400">
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-sm bg-indigo-200 dark:bg-indigo-500/40" /> план
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-sm bg-indigo-600" /> фокус
              </span>
            </div>
          </div>

          <div className="flex h-36 items-end gap-1">
            {current.dates.map((d) => (
              <div
                key={d}
                className="flex h-full flex-1 flex-col items-center justify-end gap-1"
                title={`${weekdayFull(weekdayIndex(d))}: план ${formatDuration(current.plannedByDay[d] ?? 0)}, фокус ${formatDuration(Math.round(current.focusByDay[d] ?? 0))}`}
              >
                <div className="flex h-28 w-full items-end justify-center gap-[2px]">
                  <div
                    className="w-2/5 rounded-t-sm bg-indigo-200 dark:bg-indigo-500/30"
                    style={{ height: `${Math.max(current.plannedByDay[d] ? 2 : 0, ((current.plannedByDay[d] ?? 0) / max) * 100)}%` }}
                  />
                  <div
                    className="w-2/5 rounded-t-sm bg-indigo-600"
                    style={{ height: `${Math.max(current.focusByDay[d] ? 2 : 0, ((current.focusByDay[d] ?? 0) / max) * 100)}%` }}
                  />
                </div>
                <span className="text-[9px] text-slate-400 dark:text-slate-500">
                  {weekdayShort(weekdayIndex(d))}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
            <span>
              План: <b className="tabular-nums">{formatDuration(current.plannedMin)}</b>
            </span>
            <span>
              Фокус: <b className="tabular-nums">{formatDuration(current.focusMin)}</b>
            </span>
          </div>
        </section>
      </div>

      <section className="mt-4 rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 p-4 text-white shadow-sm">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <Icon name="sparkles" size={16} /> Автоматические выводы
        </h2>
        <ul className="mt-2 space-y-1.5">
          {insights.map((text, i) => (
            <li key={i} className="flex items-start gap-2 text-sm text-indigo-50">
              <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-indigo-200" />
              {text}
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-4 rounded-2xl bg-white p-4 ring-1 ring-slate-200/70 dark:bg-slate-900 dark:ring-slate-800">
        <h2 className="mb-2 text-sm font-semibold">Прошлые недели</h2>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {history.map((w) => (
            <button
              key={w.weekStart}
              type="button"
              onClick={() => setAnchor(w.weekStart)}
              className="rounded-xl bg-slate-50 p-3 text-left transition-colors hover:bg-slate-100 dark:bg-slate-800/60 dark:hover:bg-slate-800"
            >
              <p className="text-[10px] font-medium uppercase tracking-wide text-slate-400">
                {formatWeekRange(w.dates[0], w.dates[6])}
              </p>
              <p className="mt-1 text-lg font-bold tabular-nums">{formatDuration(w.focusMin)}</p>
              <p className="text-[11px] text-slate-400">
                {w.tasksDone} задач · {w.activeDays}/7 дней
              </p>
              <ProgressBar
                value={w.plannedMin ? Math.min(1, w.focusMin / w.plannedMin) : 0}
                className="mt-1.5"
              />
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
