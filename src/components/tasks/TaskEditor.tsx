import { useEffect, useState } from 'react';
import { db, uid } from '../../db/db';
import type { Priority, Task } from '../../types';
import { clamp } from '../../lib/time';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Field, inputClass } from '../ui/Field';
import { Segmented } from '../ui/Segmented';

const ESTIMATE_CHIPS = [15, 25, 30, 45, 60, 90];

export function TaskEditor({
  open,
  onClose,
  task,
  defaults,
}: {
  open: boolean;
  onClose: () => void;
  task?: Task | null;
  defaults?: Partial<Task>;
}) {
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [priority, setPriority] = useState<Priority>('medium');
  const [estimate, setEstimate] = useState(30);
  const [dueDate, setDueDate] = useState('');

  useEffect(() => {
    if (!open) return;
    setTitle(task?.title ?? defaults?.title ?? '');
    setNotes(task?.notes ?? '');
    setPriority(task?.priority ?? defaults?.priority ?? 'medium');
    setEstimate(task?.estimateMin ?? defaults?.estimateMin ?? 30);
    setDueDate(task?.dueDate ?? defaults?.dueDate ?? '');
  }, [open, task, defaults]);

  async function save() {
    const clean = title.trim();
    if (!clean) return;
    const data = {
      title: clean,
      notes: notes.trim() || undefined,
      priority,
      estimateMin: clamp(Math.round(estimate) || 15, 5, 480),
      dueDate: dueDate || undefined,
    };
    if (task) {
      await db.tasks.update(task.id, data);
    } else {
      await db.tasks.add({
        id: uid(),
        status: 'todo',
        createdAt: Date.now(),
        ...defaults,
        ...data,
      });
    }
    onClose();
  }

  async function remove() {
    if (!task) return;
    if (!window.confirm(`Удалить задачу «${task.title}»?`)) return;
    await db.transaction('rw', db.tasks, db.blocks, async () => {
      const linked = await db.blocks.where('taskId').equals(task.id).toArray();
      for (const b of linked) await db.blocks.update(b.id, { taskId: undefined, label: task.title });
      await db.tasks.delete(task.id);
    });
    onClose();
  }

  return (
    <Modal open={open} onClose={onClose} title={task ? 'Задача' : 'Новая задача'}>
      <div className="space-y-4">
        <Field label="Название">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Что нужно сделать?"
            className={inputClass}
            autoFocus
          />
        </Field>

        <Field label="Заметка">
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
            placeholder="Детали, ссылки, критерии готовности"
            className={inputClass}
          />
        </Field>

        <Field label="Приоритет">
          <Segmented
            value={priority}
            onChange={setPriority}
            options={[
              { value: 'low', label: 'Низкий' },
              { value: 'medium', label: 'Средний' },
              { value: 'high', label: 'Высокий' },
            ]}
          />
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
          <Field label="Дедлайн">
            <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className={inputClass} />
          </Field>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {ESTIMATE_CHIPS.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setEstimate(m)}
              className={`rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${
                estimate === m
                  ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300'
                  : 'bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700'
              }`}
            >
              {m} мин
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between gap-3 pt-1">
          {task ? (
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
            <Button onClick={save} disabled={!title.trim()}>
              Сохранить
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
