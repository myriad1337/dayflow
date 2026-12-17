import { db } from '../../db/db';
import type { Task, TimeBlock } from '../../types';
import { PRIORITY_ORDER } from '../../types';
import { minutesToLabel } from '../../lib/time';
import { Icon } from '../ui/Icon';
import { Button, IconButton } from '../ui/Button';
import { ProgressBar } from '../ui/ProgressBar';
import { EmptyState } from '../ui/EmptyState';

export function DayMap({
  date,
  tasks,
  blocks,
  onEdit,
  onFocus,
}: {
  date: string;
  tasks: Task[];
  blocks: TimeBlock[];
  onEdit: (task: Task) => void;
  onFocus: (task: Task) => void;
}) {
  const blockByTask = new Map(
    blocks.filter((b) => b.taskId).map((b) => [b.taskId as string, b]),
  );
  const ordered = tasks
    .filter((t) => t.dueDate === date || blockByTask.has(t.id))
    .sort((a, b) => {
      const ba = blockByTask.get(a.id)?.startMin ?? 10_000;
      const bb = blockByTask.get(b.id)?.startMin ?? 10_000;
      if (ba !== bb) return ba - bb;
      const da = a.status === 'done' ? 1 : 0;
      const dbb = b.status === 'done' ? 1 : 0;
      if (da !== dbb) return da - dbb;
      return PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority] || a.createdAt - b.createdAt;
    });

  const total = ordered.length;
  const done = ordered.filter((t) => t.status === 'done').length;
  const next = ordered.find((t) => t.status !== 'done');
  const allDone = total > 0 && done === total;

  async function toggle(task: Task) {
    if (task.status === 'done') {
      await db.tasks.update(task.id, { status: 'todo', completedAt: undefined });
    } else {
      await db.tasks.update(task.id, { status: 'done', completedAt: Date.now() });
    }
  }

  return (
    <section className="rounded-2xl bg-white p-3.5 ring-1 ring-slate-200/70 dark:bg-slate-900 dark:ring-slate-800">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-1.5 text-sm font-semibold">
            <Icon name="target" size={15} className="text-indigo-500" /> Карта дня
          </h2>
          <p className="text-[11px] text-slate-400 dark:text-slate-500">
            {total > 0 ? `${done} из ${total} пройдено` : 'Пошаговый маршрут по задачам'}
          </p>
        </div>
        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-slate-500 dark:bg-slate-800 dark:text-slate-400">
          {total ? Math.round((done / total) * 100) : 0}%
        </span>
      </div>

      {total > 0 && (
        <ProgressBar
          value={done / total}
          className="mt-2"
          barClassName={allDone ? 'bg-emerald-500' : 'bg-indigo-500'}
        />
      )}

      {allDone && (
        <div className="mt-3 flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2.5 text-emerald-700 animate-[pop_0.25s_ease-out] dark:bg-emerald-500/10 dark:text-emerald-300">
          <Icon name="sparkles" size={18} />
          <div>
            <p className="text-sm font-semibold">День закрыт!</p>
            <p className="text-[11px] opacity-80">Все задачи выполнены. Отличная работа.</p>
          </div>
        </div>
      )}

      {total === 0 ? (
        <div className="mt-3">
          <EmptyState
            icon="target"
            title="День ещё не размечен"
            description="Добавьте задачи или примените пресет дня."
          />
        </div>
      ) : (
        <ol className="mt-3 space-y-1">
          {ordered.map((task, i) => {
            const block = blockByTask.get(task.id);
            const isDone = task.status === 'done';
            const isNext = next?.id === task.id;
            return (
              <li key={task.id} className="relative flex gap-2.5">
                {i < ordered.length - 1 && (
                  <span
                    className="absolute left-[13px] top-8 h-[calc(100%-1.75rem)] w-px bg-slate-200 dark:bg-slate-800"
                    aria-hidden
                  />
                )}
                <button
                  type="button"
                  onClick={() => void toggle(task)}
                  aria-label={isDone ? 'Вернуть в работу' : 'Выполнить задачу'}
                  className={`relative z-10 mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold transition-colors ${
                    isDone
                      ? 'bg-emerald-500 text-white animate-[pop_0.25s_ease-out]'
                      : isNext
                        ? 'bg-indigo-600 text-white ring-4 ring-indigo-100 dark:ring-indigo-500/20'
                        : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                  }`}
                >
                  {isDone ? <Icon name="check" size={14} strokeWidth={3} /> : i + 1}
                </button>

                <div
                  className={`min-w-0 flex-1 rounded-xl px-2 py-1.5 ${
                    isNext
                      ? 'bg-indigo-50/80 ring-1 ring-indigo-100 dark:bg-indigo-500/10 dark:ring-indigo-500/20'
                      : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p
                      className={`min-w-0 flex-1 text-sm leading-snug ${
                        isDone
                          ? 'text-slate-400 line-through dark:text-slate-500'
                          : isNext
                            ? 'font-semibold'
                            : 'font-medium'
                      }`}
                    >
                      {task.title}
                    </p>
                    <IconButton
                      label="Редактировать задачу"
                      onClick={() => onEdit(task)}
                      className="h-6 w-6"
                    >
                      <Icon name="pencil" size={12} />
                    </IconButton>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] text-slate-400 dark:text-slate-500">
                    <span className="inline-flex items-center gap-0.5">
                      <Icon name="clock" size={10} /> {task.estimateMin} мин
                    </span>
                    {block && (
                      <span className="inline-flex items-center gap-0.5 text-indigo-500 dark:text-indigo-400">
                        <Icon name="calendar" size={10} />
                        {minutesToLabel(block.startMin)}–{minutesToLabel(block.endMin)}
                      </span>
                    )}
                    {task.priority === 'high' && !isDone && (
                      <span className="text-rose-400">высокий приоритет</span>
                    )}
                  </div>

                  {isNext && (
                    <div className="mt-1.5 flex gap-1.5">
                      <Button size="sm" onClick={() => void toggle(task)}>
                        <Icon name="check" size={14} /> Готово
                      </Button>
                      <Button size="sm" variant="secondary" onClick={() => onFocus(task)}>
                        <Icon name="play" size={13} /> Фокус
                      </Button>
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
