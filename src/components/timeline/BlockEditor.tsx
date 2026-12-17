import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, uid } from '../../db/db';
import type { TimeBlock } from '../../types';
import { labelToMinutes, minutesToLabel } from '../../lib/time';
import { todayISO } from '../../lib/date';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Field, inputClass } from '../ui/Field';

export function BlockEditor({
  open,
  initial,
  onClose,
}: {
  open: boolean;
  initial: Partial<TimeBlock> | null;
  onClose: () => void;
}) {
  const tasks = useLiveQuery(() => db.tasks.orderBy('createdAt').reverse().toArray(), []) ?? [];
  const [date, setDate] = useState(todayISO());
  const [start, setStart] = useState('09:00');
  const [end, setEnd] = useState('10:00');
  const [taskId, setTaskId] = useState('');
  const [label, setLabel] = useState('');

  useEffect(() => {
    if (!open || !initial) return;
    setDate(initial.date ?? todayISO());
    setStart(minutesToLabel(initial.startMin ?? 9 * 60));
    setEnd(minutesToLabel(initial.endMin ?? 10 * 60));
    setTaskId(initial.taskId ?? '');
    setLabel(initial.label ?? '');
  }, [open, initial]);

  const startMin = labelToMinutes(start);
  const endMin = labelToMinutes(end);
  const valid = endMin > startMin;

  async function save() {
    if (!valid) return;
    const data = {
      date,
      startMin,
      endMin,
      taskId: taskId || undefined,
      label: taskId ? undefined : label.trim() || 'Блок',
    };
    if (initial?.id) {
      await db.blocks.update(initial.id, data);
    } else {
      await db.blocks.add({ id: uid(), ...data });
    }
    onClose();
  }

  async function remove() {
    if (initial?.id) await db.blocks.delete(initial.id);
    onClose();
  }

  return (
    <Modal open={open} onClose={onClose} title={initial?.id ? 'Блок времени' : 'Новый блок'}>
      <div className="space-y-4">
        <Field label="Дата">
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputClass} />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Начало">
            <input type="time" step={300} value={start} onChange={(e) => setStart(e.target.value)} className={inputClass} />
          </Field>
          <Field label="Конец">
            <input type="time" step={300} value={end} onChange={(e) => setEnd(e.target.value)} className={inputClass} />
          </Field>
        </div>

        {!valid && <p className="text-xs text-rose-500">Конец должен быть позже начала.</p>}

        <Field label="Задача" hint="Или оставьте пустым и подпишите блок вручную.">
          <select value={taskId} onChange={(e) => setTaskId(e.target.value)} className={inputClass}>
            <option value="">Без задачи</option>
            {tasks.map((t) => (
              <option key={t.id} value={t.id}>
                {t.status === 'done' ? '✓ ' : ''}
                {t.title}
              </option>
            ))}
          </select>
        </Field>

        {!taskId && (
          <Field label="Подпись блока">
            <input
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Например, обед или созвон"
              className={inputClass}
            />
          </Field>
        )}

        <div className="flex items-center justify-between gap-3 pt-1">
          {initial?.id ? (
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
            <Button onClick={save} disabled={!valid}>
              Сохранить
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
