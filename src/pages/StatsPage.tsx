import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { addDays, formatDayShort, toISODate, todayISO, weekdayIndex, weekdayShort } from '../lib/date';
import {
  completionRate,
  focusMinutesByDay,
  focusStreak,
  plannedMinutesByDay,
  sessionMinutes,
  tasksDoneByDay,
  totalFocusMinutes,
} from '../lib/stats';
import { formatDuration } from '../lib/time';
import { PageHeader } from '../components/layout/PageHeader';
import { Segmented } from '../components/ui/Segmented';
import { Icon, type IconName } from '../components/ui/Icon';
import { ProgressBar } from '../components/ui/ProgressBar';
import { EmptyState } from '../components/ui/EmptyState';

function StatTile({
  icon,
  label,
  value,
  sub,
}: {
  icon: IconName;
  label: string;
  value: string;
  sub?: string;
}) {
  return (
    <div className="rounded-2xl bg-white p-3.5 ring-1 ring-slate-200/70 dark:bg-slate-900 dark:ring-slate-800">
      <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide text-slate-400 dark:text-slate-500">
        <Icon name={icon} size={13} />
        {label}
      </div>
      <p className="mt-1 text-xl font-bold tabular-nums">{value}</p>
      {sub && <p className="text-[11px] text-slate-400 dark:text-slate-500">{sub}</p>}
    </div>
  );
}

export function StatsPage() {
  const [range, setRange] = useState<'7' | '30'>('7');
  const days = Number(range);
  const today = todayISO();
  const dates = useMemo(
    () => Array.from({ length: days }, (_, i) => addDays(today, -(days - 1 - i))),
    [days, today],
  );

  const blocks = useLiveQuery(() => db.blocks.where('date').anyOf(dates).toArray(), [dates]) ?? [];
  const sessions = useLiveQuery(() => db.sessions.toArray(), []) ?? [];
  const tasks = useLiveQuery(() => db.tasks.toArray(), []) ?? [];

  const sessionsInRange = sessions.filter((s) => dates.includes(toISODate(new Date(s.startedAt))));
  const planned = plannedMinutesByDay(blocks, dates);
  const focus = focusMinutesByDay(sessionsInRange, dates);
  const done = tasksDoneByDay(tasks, dates);

  const plannedTotal = Object.values(planned).reduce((a, b) => a + b, 0);
  const focusTotal = totalFocusMinutes(sessionsInRange);
  const doneTotal = Object.values(done).reduce((a, b) => a + b, 0);
  const streak = focusStreak(sessions, today);
  const max = Math.max(60, ...Object.values(planned), ...Object.values(focus));
  const avgLoad = plannedTotal / (days * 8 * 60);

  const relevantTasks = tasks.filter(
    (t) =>
      (t.dueDate && dates.includes(t.dueDate)) ||
      (t.completedAt && dates.includes(toISODate(new Date(t.completedAt)))),
  );
  const completion = completionRate(relevantTasks);

  const byTask = new Map<string, number>();
  for (const s of sessionsInRange) {
    const key = s.taskId ?? '__none';
    byTask.set(key, (byTask.get(key) ?? 0) + sessionMinutes(s));
  }
  const topTasks = [...byTask.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  const maxTask = Math.max(1, ...topTasks.map(([, m]) => m));
  const taskMap = new Map(tasks.map((t) => [t.id, t]));

  const hasData = blocks.length > 0 || sessionsInRange.length > 0;

  return (
    <div>
      <PageHeader title="Статистика" subtitle={`План и факт за последние ${days} дней`}>
        <div className="w-44">
          <Segmented
            value={range}
            onChange={setRange}
            options={[
              { value: '7', label: '7 дней' },
              { value: '30', label: '30 дней' },
            ]}
          />
        </div>
      </PageHeader>

      <div className="mb-4 grid grid-cols-2 gap-2 md:grid-cols-4 md:gap-3">
        <StatTile
          icon="timer"
          label="Фокус"
          value={formatDuration(focusTotal)}
          sub="суммарно за период"
        />
        <StatTile icon="check" label="Выполнено" value={String(doneTotal)} sub="задач закрыто" />
        <StatTile
          icon="flame"
          label="Серия"
          value={`${streak} дн.`}
          sub={streak > 0 ? 'подряд с фокусом' : 'начните сессию сегодня'}
        />
        <StatTile
          icon="briefcase"
          label="Загрузка плана"
          value={`${Math.round(avgLoad * 100)}%`}
          sub="от 8 рабочих часов"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl bg-white p-4 ring-1 ring-slate-200/70 dark:bg-slate-900 dark:ring-slate-800">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold">План и фокус по дням</h2>
            <div className="flex items-center gap-3 text-[10px] text-slate-400">
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-sm bg-indigo-200 dark:bg-indigo-500/40" /> план
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-sm bg-indigo-600" /> фокус
              </span>
            </div>
          </div>

          <div className="flex h-36 items-end gap-[2px] md:gap-1">
            {dates.map((d) => (
              <div
                key={d}
                className="flex h-full flex-1 flex-col items-center justify-end gap-1"
                title={`${formatDayShort(d)}: план ${formatDuration(planned[d] ?? 0)}, фокус ${formatDuration(
                  Math.round(focus[d] ?? 0),
                )}`}
              >
                <div className="flex h-28 w-full items-end justify-center gap-[1px]">
                  <div
                    className="w-[45%] rounded-t-sm bg-indigo-200 dark:bg-indigo-500/30"
                    style={{ height: `${Math.max(planned[d] ? 2 : 0, ((planned[d] ?? 0) / max) * 100)}%` }}
                  />
                  <div
                    className="w-[45%] rounded-t-sm bg-indigo-600"
                    style={{ height: `${Math.max(focus[d] ? 2 : 0, ((focus[d] ?? 0) / max) * 100)}%` }}
                  />
                </div>
                <span className="text-[9px] text-slate-400 dark:text-slate-500">
                  {days === 7
                    ? weekdayShort(weekdayIndex(d))
                    : Number(d.slice(8)) % 5 === 0
                      ? Number(d.slice(8))
                      : ''}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
            <span>
              План: <b className="tabular-nums">{formatDuration(plannedTotal)}</b>
            </span>
            <span>
              Фокус: <b className="tabular-nums">{formatDuration(focusTotal)}</b>
            </span>
          </div>

          {!hasData && (
            <p className="mt-3 rounded-xl bg-slate-50 px-3 py-2 text-center text-xs text-slate-400 dark:bg-slate-800/60 dark:text-slate-500">
              Пока нет данных за период. Запланируйте день и запустите таймер.
            </p>
          )}
        </section>

        <section className="rounded-2xl bg-white p-4 ring-1 ring-slate-200/70 dark:bg-slate-900 dark:ring-slate-800">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold">Где прошло время</h2>
            <span className="text-xs text-slate-400">{formatDuration(focusTotal)}</span>
          </div>

          {topTasks.length > 0 ? (
            <ul className="space-y-3">
              {topTasks.map(([id, min]) => {
                const title = id === '__none' ? 'Без задачи' : (taskMap.get(id)?.title ?? 'Удалённая задача');
                return (
                  <li key={id}>
                    <div className="flex items-baseline justify-between gap-2 text-xs">
                      <span className="truncate font-medium">{title}</span>
                      <span className="shrink-0 tabular-nums text-slate-400">{formatDuration(min)}</span>
                    </div>
                    <ProgressBar value={min / maxTask} className="mt-1" />
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyState
              icon="chart"
              title="Нет фокус-сессий"
              description="Запустите таймер на экране «Фокус» — здесь появится распределение времени."
            />
          )}

          <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>Выполнение задач за период</span>
              <b className="tabular-nums">{Math.round(completion * 100)}%</b>
            </div>
            <ProgressBar value={completion} className="mt-1.5" barClassName="bg-emerald-500" />
          </div>
        </section>
      </div>
    </div>
  );
}
