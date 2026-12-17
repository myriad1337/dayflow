import type { Routine } from '../../types';
import { weekdayShort } from '../../lib/date';
import { IconButton } from '../ui/Button';
import { Icon } from '../ui/Icon';
import { EmptyState } from '../ui/EmptyState';

export function RoutineList({
  routines,
  onEdit,
}: {
  routines: Routine[];
  onEdit: (routine: Routine) => void;
}) {
  if (routines.length === 0) {
    return (
      <EmptyState
        icon="repeat"
        title="Рутин пока нет"
        description="Добавьте повторяющиеся задачи — они будут появляться в дне автоматически."
      />
    );
  }

  return (
    <ul className="divide-y divide-slate-100 dark:divide-slate-800">
      {routines.map((r) => (
        <li key={r.id} className="flex items-center gap-3 py-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-500 dark:bg-indigo-500/10 dark:text-indigo-400">
            <Icon name="repeat" size={16} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{r.title}</p>
            <div className="mt-0.5 flex flex-wrap items-center gap-1">
              {Array.from({ length: 7 }, (_, i) => (
                <span
                  key={i}
                  className={`rounded px-1 text-[10px] font-medium ${
                    r.daysOfWeek.includes(i)
                      ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300'
                      : 'text-slate-300 dark:text-slate-600'
                  }`}
                >
                  {weekdayShort(i)}
                </span>
              ))}
              <span className="ml-1 text-[10px] text-slate-400">{r.defaultEstimateMin} мин</span>
            </div>
          </div>
          <IconButton label="Редактировать рутину" onClick={() => onEdit(r)}>
            <Icon name="pencil" size={15} />
          </IconButton>
        </li>
      ))}
    </ul>
  );
}
