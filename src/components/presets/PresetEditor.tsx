import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/db';
import type { PresetItem, Priority } from '../../types';
import { weekdayShort } from '../../lib/date';
import { clamp } from '../../lib/time';
import { Modal } from '../ui/Modal';
import { Button, IconButton } from '../ui/Button';
import { Icon } from '../ui/Icon';
import { inputClass } from '../ui/Field';

export function PresetEditor({
  open,
  weekday: initialWeekday,
  onClose,
}: {
  open: boolean;
  weekday: number;
  onClose: () => void;
}) {
  const [weekday, setWeekday] = useState(initialWeekday);
  const preset = useLiveQuery(() => db.presets.get(`wd-${weekday}`), [weekday]);
  const [items, setItems] = useState<PresetItem[]>([]);
  const [title, setTitle] = useState('');
  const [estimate, setEstimate] = useState(30);
  const [priority, setPriority] = useState<Priority>('medium');

  useEffect(() => {
    if (open) setWeekday(initialWeekday);
  }, [open, initialWeekday]);

  useEffect(() => {
    setItems(preset?.items ?? []);
  }, [preset]);

  function addItem() {
    const clean = title.trim();
    if (!clean) return;
    setItems((prev) => [
      ...prev,
      { title: clean, estimateMin: clamp(Math.round(estimate) || 15, 5, 480), priority },
    ]);
    setTitle('');
  }

  async function save() {
    await db.presets.put({
      id: `wd-${weekday}`,
      weekday,
      items,
      updatedAt: Date.now(),
    });
    onClose();
  }

  async function removePreset() {
    await db.presets.delete(`wd-${weekday}`);
    onClose();
  }

  return (
    <Modal open={open} onClose={onClose} title="Пресеты дня">
      <div className="space-y-4">
        <div className="flex gap-1">
          {Array.from({ length: 7 }, (_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setWeekday(i)}
              className={`h-9 flex-1 rounded-lg text-xs font-medium transition-colors ${
                weekday === i
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700'
              }`}
            >
              {weekdayShort(i)}
            </button>
          ))}
        </div>

        <div className="rounded-xl bg-slate-50 p-2.5 dark:bg-slate-800/60">
          <div className="flex gap-2">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addItem();
                }
              }}
              placeholder="Задача пресета…"
              className={inputClass}
            />
            <input
              type="number"
              min={5}
              max={480}
              step={5}
              value={estimate}
              onChange={(e) => setEstimate(Number(e.target.value))}
              className={`${inputClass} w-20 shrink-0`}
              aria-label="Оценка, мин"
            />
          </div>
          <div className="mt-2 flex items-center justify-between gap-2">
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as Priority)}
              className={`${inputClass} w-32`}
              aria-label="Приоритет"
            >
              <option value="low">Низкий</option>
              <option value="medium">Средний</option>
              <option value="high">Высокий</option>
            </select>
            <Button size="sm" variant="secondary" onClick={addItem} disabled={!title.trim()}>
              <Icon name="plus" size={14} /> В пресет
            </Button>
          </div>
        </div>

        {items.length > 0 ? (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {items.map((item, i) => (
              <li key={`${item.title}-${i}`} className="flex items-center gap-2 py-2">
                <span
                  className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                    item.priority === 'high'
                      ? 'bg-rose-500'
                      : item.priority === 'medium'
                        ? 'bg-amber-400'
                        : 'bg-sky-400'
                  }`}
                />
                <span className="min-w-0 flex-1 truncate text-sm">{item.title}</span>
                <span className="shrink-0 text-[11px] text-slate-400">{item.estimateMin} мин</span>
                <IconButton
                  label="Убрать из пресета"
                  onClick={() => setItems((prev) => prev.filter((_, j) => j !== i))}
                  className="h-7 w-7"
                >
                  <Icon name="x" size={14} />
                </IconButton>
              </li>
            ))}
          </ul>
        ) : (
          <p className="py-2 text-center text-xs text-slate-400 dark:text-slate-500">
            Пока пусто. Добавьте задачи, которые должны появляться в этот день недели.
          </p>
        )}

        <div className="flex items-center justify-between gap-2 pt-1">
          <Button
            variant="ghost"
            className="text-rose-500 hover:text-rose-600"
            onClick={() => void removePreset()}
            disabled={!preset}
          >
            Удалить пресет
          </Button>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={onClose}>
              Отмена
            </Button>
            <Button onClick={() => void save()}>Сохранить</Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
