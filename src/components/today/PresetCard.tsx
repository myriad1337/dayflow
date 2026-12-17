import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, uid } from '../../db/db';
import { weekdayFull, weekdayIndex } from '../../lib/date';
import { Button, IconButton } from '../ui/Button';
import { Icon } from '../ui/Icon';

export function PresetCard({ date, onEdit }: { date: string; onEdit: (weekday: number) => void }) {
  const weekday = weekdayIndex(date);
  const preset = useLiveQuery(() => db.presets.get(`wd-${weekday}`), [weekday]);
  const appliedCount =
    useLiveQuery(
      () =>
        db.tasks
          .where('dueDate')
          .equals(date)
          .filter((t) => !!preset && t.presetId === preset.id)
          .count(),
      [date, preset?.id],
    ) ?? 0;
  const [message, setMessage] = useState<string | null>(null);

  async function apply() {
    if (!preset) return;
    const existing = await db.tasks
      .where('dueDate')
      .equals(date)
      .filter((t) => t.presetId === preset.id)
      .toArray();
    const existingTitles = new Set(existing.map((t) => t.title));
    const toAdd = preset.items
      .filter((item) => !existingTitles.has(item.title))
      .map((item) => ({
        id: uid(),
        title: item.title,
        priority: item.priority,
        estimateMin: item.estimateMin,
        dueDate: date,
        presetId: preset.id,
        status: 'todo' as const,
        createdAt: Date.now(),
      }));
    if (toAdd.length === 0) {
      setMessage('Пресет уже применён.');
      return;
    }
    await db.tasks.bulkAdd(toAdd);
    setMessage(`Добавлено задач: ${toAdd.length}.`);
  }

  return (
    <section className="rounded-2xl bg-white p-3 ring-1 ring-slate-200/70 dark:bg-slate-900 dark:ring-slate-800">
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex min-w-0 items-center gap-1.5 text-sm font-semibold">
          <Icon name="calendar" size={15} className="shrink-0 text-indigo-500" />
          <span className="truncate">Пресет на {weekdayFull(weekday).toLowerCase()}</span>
        </h2>
        <IconButton label="Изменить пресет" onClick={() => onEdit(weekday)} className="h-7 w-7">
          <Icon name="pencil" size={14} />
        </IconButton>
      </div>

      {preset && preset.items.length > 0 ? (
        <>
          <div className="mt-2 flex flex-wrap gap-1">
            {preset.items.map((item, i) => (
              <span
                key={i}
                className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600 dark:bg-slate-800 dark:text-slate-300"
              >
                {item.title} · {item.estimateMin} мин
              </span>
            ))}
          </div>
          <div className="mt-2 flex items-center justify-between gap-2">
            <span className="text-[11px] text-slate-400 dark:text-slate-500">
              {appliedCount > 0 ? `Применено: ${appliedCount}` : 'Ещё не применён'}
            </span>
            <Button size="sm" variant="secondary" onClick={() => void apply()}>
              <Icon name="plus" size={14} /> Применить
            </Button>
          </div>
        </>
      ) : (
        <p className="mt-2 text-xs text-slate-400 dark:text-slate-500">
          На этот день недели пресет не задан.
        </p>
      )}

      {message && (
        <p className="mt-1 text-center text-[11px] text-slate-500 dark:text-slate-400">{message}</p>
      )}
    </section>
  );
}
