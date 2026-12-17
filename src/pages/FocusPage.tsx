import { useEffect, useRef } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, getSettings, uid } from '../db/db';
import { DEFAULT_SETTINGS } from '../types';
import { elapsedMs, formatClock, useTimerStore } from '../store/useTimerStore';
import { useNow } from '../hooks/useNow';
import { notify } from '../hooks/useBlockReminders';
import { sortTasksForPlanning } from '../components/timeline/Timeline';
import { PageHeader } from '../components/layout/PageHeader';
import { Button } from '../components/ui/Button';
import { Icon } from '../components/ui/Icon';
import { Segmented } from '../components/ui/Segmented';
import { inputClass } from '../components/ui/Field';
import { clamp, formatDuration } from '../lib/time';
import { fromISODate, todayISO } from '../lib/date';

const RING_R = 120;
const RING_C = 2 * Math.PI * RING_R;

export function FocusPage() {
  const settings = useLiveQuery(() => getSettings(), []) ?? DEFAULT_SETTINGS;
  const tasks = useLiveQuery(() => db.tasks.toArray(), []) ?? [];
  const dayStart = fromISODate(todayISO()).getTime();
  const todaySessions =
    useLiveQuery(() => db.sessions.where('startedAt').aboveOrEqual(dayStart).toArray(), [dayStart]) ??
    [];
  const recent =
    useLiveQuery(() => db.sessions.orderBy('startedAt').reverse().limit(10).toArray(), []) ?? [];

  const timer = useTimerStore();
  const now = useNow(1000, timer.running);
  const elapsed = elapsedMs(timer, now);

  const phaseMinutes = timer.phase === 'work' ? settings.pomodoroWork : settings.pomodoroBreak;
  const targetMs = timer.mode === 'pomodoro' ? (timer.targetMs ?? phaseMinutes * 60_000) : null;
  const remaining = targetMs ? Math.max(0, targetMs - elapsed) : elapsed;
  const progress = targetMs ? clamp(elapsed / targetMs, 0, 1) : 0;
  const display = formatClock(remaining);

  const taskMap = new Map(tasks.map((t) => [t.id, t]));
  const todo = sortTasksForPlanning(tasks.filter((t) => t.status === 'todo'));
  const queue = todo.slice(0, 6);
  const selectable = tasks.filter((t) => t.status !== 'done' || t.id === timer.taskId);

  const pomodorosToday = todaySessions.filter((s) => s.mode === 'pomodoro').length;
  const focusToday = todaySessions.reduce((sum, s) => sum + Math.max(0, s.endedAt - s.startedAt), 0);

  const autoDoneKey = useRef<string | null>(null);

  async function saveSession(ms: number) {
    if (ms < 30_000) return;
    await db.sessions.add({
      id: uid(),
      taskId: timer.taskId ?? undefined,
      startedAt: Date.now() - ms,
      endedAt: Date.now(),
      mode: timer.mode,
    });
  }

  async function complete(automatic: boolean) {
    const ms = elapsedMs(useTimerStore.getState(), Date.now());
    await saveSession(ms);
    if (automatic && timer.mode === 'pomodoro') {
      if (timer.phase === 'work') {
        notify('Помодоро завершён', 'Пора на перерыв');
        timer.setPhase('break', settings.pomodoroBreak * 60_000);
      } else {
        notify('Перерыв закончен', 'Возвращаемся к работе');
        timer.setPhase('work', settings.pomodoroWork * 60_000);
      }
    } else if (timer.phase === 'break') {
      timer.setPhase('work', settings.pomodoroWork * 60_000);
    } else {
      timer.reset();
    }
  }

  useEffect(() => {
    if (!timer.running || !targetMs || timer.mode !== 'pomodoro') return;
    if (elapsed < targetMs) return;
    const key = `${timer.phase}:${timer.startedAt}`;
    if (autoDoneKey.current === key) return;
    autoDoneKey.current = key;
    void complete(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [elapsed, targetMs, timer.running, timer.mode, timer.phase, timer.startedAt]);

  function toggleRun() {
    if (timer.running) {
      timer.pause();
      return;
    }
    if (timer.mode === 'pomodoro' && timer.targetMs === null) {
      timer.restore({ targetMs: phaseMinutes * 60_000 });
    }
    timer.start();
  }

  return (
    <div>
      <PageHeader title="Фокус" subtitle="Одна задача, один таймер, никаких отвлечений" />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section className="rounded-2xl bg-white p-4 ring-1 ring-slate-200/70 md:p-6 dark:bg-slate-900 dark:ring-slate-800">
          <div className="mx-auto max-w-xs">
            <Segmented
              value={timer.mode}
              onChange={(mode) => timer.setMode(mode)}
              options={[
                { value: 'pomodoro', label: 'Помодоро' },
                { value: 'stopwatch', label: 'Секундомер' },
              ]}
            />
          </div>

          <div className="relative mx-auto mt-5 h-64 w-64 md:h-72 md:w-72">
            <svg viewBox="0 0 280 280" className="h-full w-full -rotate-90">
              <circle
                cx="140"
                cy="140"
                r={RING_R}
                fill="none"
                strokeWidth="10"
                className="stroke-slate-100 dark:stroke-slate-800"
              />
              <circle
                cx="140"
                cy="140"
                r={RING_R}
                fill="none"
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={RING_C}
                strokeDashoffset={RING_C * (1 - progress)}
                className={timer.phase === 'break' ? 'stroke-emerald-500' : 'stroke-indigo-500'}
                style={{ transition: 'stroke-dashoffset 0.5s linear' }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-[11px] font-medium uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500">
                {timer.mode === 'pomodoro' ? (timer.phase === 'work' ? 'Работа' : 'Перерыв') : 'Секундомер'}
              </span>
              <span className="mt-1 text-5xl font-bold tabular-nums tracking-tight md:text-6xl">
                {display}
              </span>
              {targetMs !== null && timer.mode === 'pomodoro' && (
                <span className="mt-1 text-xs text-slate-400 dark:text-slate-500">
                  из {formatClock(targetMs)}
                </span>
              )}
            </div>
          </div>

          <div className="mx-auto mt-4 max-w-md">
            <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-slate-400">
              Текущая задача
            </label>
            <select
              value={timer.taskId ?? ''}
              onChange={(e) => timer.setTask(e.target.value || null)}
              className={inputClass}
            >
              <option value="">Без задачи</option>
              {selectable.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.status === 'done' ? '✓ ' : ''}
                  {t.title}
                </option>
              ))}
            </select>
          </div>

          <div className="mt-6 flex flex-col items-center gap-2">
            <Button size="lg" className="w-full max-w-xs" onClick={toggleRun}>
              <Icon name={timer.running ? 'pause' : 'play'} size={18} />
              {timer.running ? 'Пауза' : elapsed > 0 ? 'Продолжить' : 'Старт'}
            </Button>
            <div className="flex gap-2">
              <Button
                variant="secondary"
                onClick={() => void complete(false)}
                disabled={elapsed < 1000}
              >
                <Icon name="stop" size={15} /> Завершить
              </Button>
              <Button variant="ghost" onClick={() => timer.reset()} disabled={elapsed === 0}>
                Сброс
              </Button>
            </div>
          </div>
        </section>

        <aside className="flex flex-col gap-3">
          <section className="rounded-2xl bg-white p-4 ring-1 ring-slate-200/70 dark:bg-slate-900 dark:ring-slate-800">
            <h2 className="text-sm font-semibold">Сегодня в фокусе</h2>
            <p className="mt-1 text-2xl font-bold tabular-nums">{formatDuration(focusToday / 60_000)}</p>
            <div className="mt-2 flex gap-1">
              {Array.from({ length: 8 }, (_, i) => (
                <span
                  key={i}
                  className={`h-2.5 w-2.5 rounded-full ${
                    i < pomodorosToday ? 'bg-rose-500' : 'bg-slate-200 dark:bg-slate-700'
                  }`}
                />
              ))}
            </div>
            <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
              {pomodorosToday} помодоро · сессий: {todaySessions.length}
            </p>
          </section>

          <section className="rounded-2xl bg-white p-4 ring-1 ring-slate-200/70 dark:bg-slate-900 dark:ring-slate-800">
            <div className="mb-1 flex items-center justify-between">
              <h2 className="text-sm font-semibold">Дальше в очереди</h2>
              <span className="text-xs text-slate-400">{todo.length}</span>
            </div>
            {queue.length > 0 ? (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {queue.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => timer.setTask(t.id)}
                    className={`max-w-full truncate rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${
                      timer.taskId === t.id
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                    }`}
                  >
                    {t.title}
                  </button>
                ))}
              </div>
            ) : (
              <p className="mt-2 text-xs text-slate-400 dark:text-slate-500">
                Нет открытых задач. Добавьте их на экране «Сегодня».
              </p>
            )}
          </section>

          <section className="rounded-2xl bg-white p-4 ring-1 ring-slate-200/70 dark:bg-slate-900 dark:ring-slate-800">
            <h2 className="mb-1 text-sm font-semibold">Последние сессии</h2>
            {recent.length > 0 ? (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {recent.map((s) => (
                  <li key={s.id} className="flex items-center gap-2 py-1.5 text-sm">
                    <Icon
                      name={s.mode === 'pomodoro' ? 'timer' : 'clock'}
                      size={15}
                      className="shrink-0 text-slate-400"
                    />
                    <span className="min-w-0 flex-1 truncate">
                      {s.taskId ? (taskMap.get(s.taskId)?.title ?? 'Задача удалена') : 'Без задачи'}
                    </span>
                    <span className="shrink-0 text-xs tabular-nums text-slate-400">
                      {formatDuration((s.endedAt - s.startedAt) / 60_000)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-xs text-slate-400 dark:text-slate-500">
                Здесь появятся завершённые сессии.
              </p>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
