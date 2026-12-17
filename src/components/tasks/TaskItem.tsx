import { db } from '../../db/db';
import type { Task } from '../../types';
import { PRIORITY_LABEL } from '../../types';
import { Icon } from '../ui/Icon';
import { IconButton } from '../ui/Button';

const priorityDot: Record<Task['priority'], string> = {
  high: 'bg-rose-500',
  medium: 'bg-amber-400',
  low: 'bg-sky-400',
};

export function TaskItem({
  task,
  onEdit,
  onSchedule,
  onFocus,
  draggable = false,
  hideDate = false,
}: {
  task: Task;
  onEdit: (task: Task) => void;
  onSchedule?: (task: Task) => void;
  onFocus?: (task: Task) => void;
  draggable?: boolean;
  hideDate?: boolean;
}) {
  const done = task.status === 'done';

  async function toggle() {
    await db.tasks.update(
      task.id,
      done ? { status: 'todo', completedAt: undefined } : { status: 'done', completedAt: Date.now() },
    );
  }

  return (
    <div
      className={`group flex items-start gap-2.5 rounded-xl bg-white p-2.5 ring-1 ring-slate-200/70 transition-shadow hover:shadow-sm dark:bg-slate-900 dark:ring-slate-800 ${
        done ? 'opacity-60' : ''
      } ${draggable ? 'cursor-grab active:cursor-grabbing' : ''}`}
      draggable={draggable}
      onDragStart={(e) => {
        e.dataTransfer.setData('text/task-id', task.id);
        e.dataTransfer.effectAllowed = 'move';
      }}
    >
      <button
        type="button"
        onClick={toggle}
        aria-label={done ? 'Вернуть в работу' : 'Отметить выполненной'}
        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
          done
            ? 'border-emerald-500 bg-emerald-500 text-white'
            : 'border-slate-300 text-transparent hover:border-emerald-400 dark:border-slate-600'
        }`}
      >
        <Icon name="check" size={12} strokeWidth={3} />
      </button>

      <div className="min-w-0 flex-1">
        <p className={`truncate text-sm font-medium ${done ? 'line-through' : ''}`}>{task.title}</p>
        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-400 dark:text-slate-500">
          <span className="inline-flex items-center gap-1">
            <span className={`h-1.5 w-1.5 rounded-full ${priorityDot[task.priority]}`} />
            {PRIORITY_LABEL[task.priority]}
          </span>
          <span className="inline-flex items-center gap-0.5">
            <Icon name="clock" size={11} /> {task.estimateMin} мин
          </span>
          {!hideDate && task.dueDate && (
            <span className="inline-flex items-center gap-0.5">
              <Icon name="calendar" size={11} /> {task.dueDate.slice(5).replace('-', '.')}
            </span>
          )}
          {task.routineId && (
            <span className="inline-flex items-center gap-0.5 text-indigo-400 dark:text-indigo-400">
              <Icon name="repeat" size={11} /> рутина
            </span>
          )}
          {task.notes && <Icon name="pencil" size={11} />}
        </div>
      </div>

      <div className="flex shrink-0 items-center opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100">
        {onFocus && !done && (
          <IconButton label="Начать фокус" onClick={() => onFocus(task)} className="h-7 w-7">
            <Icon name="play" size={14} />
          </IconButton>
        )}
        {onSchedule && !done && (
          <IconButton label="Поставить в день" onClick={() => onSchedule(task)} className="h-7 w-7">
            <Icon name="plus" size={15} />
          </IconButton>
        )}
        <IconButton label="Редактировать" onClick={() => onEdit(task)} className="h-7 w-7">
          <Icon name="pencil" size={14} />
        </IconButton>
      </div>
    </div>
  );
}
