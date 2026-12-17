import { useEffect, useState } from 'react';
import { db } from '../../db/db';
import type { Priority, Routine } from '../../types';
import { clamp } from '../../lib/time';
import { newRoutine } from '../../lib/routines';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Field, inputClass } from '../ui/Field';
import { Segmented } from '../ui/Segmented';
import { weekdayShort } from '../../lib/date';

export function RoutineEditor({
  open,
  onClose,
  routine,
}: {
  open: boolean;
  onClose: () => void;
  routine?: Routine | null;
}) {
  const [title, setTitle] = useState('');
  const [days, setDays] = useState<number[]>([0, 1, 2, 3, 4]);
  const [estimate, setEstimate] = useState(30);
  const [priority, setPriority] = useState<Priority>('medium');

  useEffect(() => {
    if (!open) return;
    setTitle(routine?.title ?? '');
    setDays(routine?.daysOfWeek ?? [0, 1, 2, 3, 4]);
    setEstimate(routine?.defaultEstimateMin ?? 30);
    setPriority(routine?.priority ?? 'medium');
  }, [open, routine]);

  function toggleDay(index: number) {
    setDays((prev) => (prev.includes(index) ? prev.filter((d) => d !== index) : [...prev, index].sort()));
  }

  async function save() {
    const clean = title.trim();
    if (!clean || days.length === 0) return;
    const data = {
      title: clean,
      daysOfWeek: days,
      defaultEstimateMin: clamp(Math.round(estimate) || 15, 5, 480),
      priority,
    };
    if (routine) {
      await db.routines.update(routine.id, data);
    } else {
      await db.routines.add(newRoutine(data));
    }
    onClose();
  }

  async function remove() {
    if (!routine) return;
    if (!window.confirm(`Удалить рутину «${routine.title}»? Уже созданные задачи останутся.`)) return;
    await db.routines.delete(routine.id);
    onClose();
  }

  return (
    <Modal open={open} onClose={onClose} title={routine ? 'Рутина' : 'Новая рутина'}>
      <div className="space-y-4">
        <Field label="Название">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Например, зарядка или планёрка"
            className={inputClass}
            autoFocus
          />
        </Field>

        <Field label="Дни недели">
          <div className="flex gap-1.5">
            {Array.from({ length: 7 }, (_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => toggleDay(i)}
                className={`h-9 flex-1 rounded-lg text-xs font-medium transition-colors ${
                  days.includes(i)
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700'
                }`}
              >
                {weekdayShort(i)}
              </button>
            ))}
          </div>
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Оценка, мин">
            <input
              type="number"
              min={5}
              max={480}
              step={5}
              value={estimate}
              onChange={(e) => setEstimate(Number(e.target.value))}
              className={inputClass}
            />
          </Field>
          <Field label="Приоритет">
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as Priority)}
              className={inputClass}
            >
              <option value="low">Низкий</option>
              <option value="medium">Средний</option>
              <option value="high">Высокий</option>
            </select>
          </Field>
        </div>

        {days.length === 0 && <p className="text-xs text-rose-500">Выберите хотя бы один день.</p>}

        <div className="flex items-center justify-between gap-3 pt-1">
          {routine ? (
            <Button variant="ghost" className="text-rose-500 hover:text-rose-600" onClick={remove}>
              Удалить
            </Button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <Button variant="secondary" onClick={onClose}>
              Отмена
            </Button>
            <Button onClick={save} disabled={!title.trim() || days.length === 0}>
              Сохранить
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
