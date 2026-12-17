import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, uid } from '../../db/db';
import type { RecordEntry } from '../../types';
import { todayISO } from '../../lib/date';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Field, inputClass } from '../ui/Field';

export function RecordEditor({
  open,
  onClose,
  record,
}: {
  open: boolean;
  onClose: () => void;
  record?: RecordEntry | null;
}) {
  const all = useLiveQuery(() => db.records.toArray(), []) ?? [];
  const spheres = [...new Set(all.map((r) => r.sphere))];

  const [sphere, setSphere] = useState('');
  const [title, setTitle] = useState('');
  const [value, setValue] = useState('');
  const [unit, setUnit] = useState('');
  const [date, setDate] = useState(todayISO());
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!open) return;
    setSphere(record?.sphere ?? '');
    setTitle(record?.title ?? '');
    setValue(record?.value ?? '');
    setUnit(record?.unit ?? '');
    setDate(record?.date ?? todayISO());
    setNotes(record?.notes ?? '');
  }, [open, record]);

  async function save() {
    const s = sphere.trim();
    const t = title.trim();
    const v = value.trim();
    if (!s || !t || !v) return;
    const data = {
      sphere: s,
      title: t,
      value: v,
      unit: unit.trim() || undefined,
      date,
      notes: notes.trim() || undefined,
    };
    if (record) {
      await db.records.update(record.id, data);
    } else {
      await db.records.add({ id: uid(), createdAt: Date.now(), ...data });
    }
    onClose();
  }

  async function remove() {
    if (!record) return;
    if (!window.confirm(`Удалить рекорд «${record.title}»?`)) return;
    await db.records.delete(record.id);
    onClose();
  }

  return (
    <Modal open={open} onClose={onClose} title={record ? 'Рекорд' : 'Новый рекорд'}>
      <div className="space-y-4">
        <Field label="Сфера" hint="Например: Спорт, Учёба, Работа, Творчество">
          <input
            value={sphere}
            onChange={(e) => setSphere(e.target.value)}
            list="record-spheres"
            placeholder="Спорт"
            className={inputClass}
            autoFocus
          />
          <datalist id="record-spheres">
            {spheres.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
        </Field>

        <Field label="Что за рекорд">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Подтягивания за подход"
            className={inputClass}
          />
        </Field>

        <div className="grid grid-cols-[1fr_100px] gap-3">
          <Field label="Результат">
            <input
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="12"
              className={inputClass}
            />
          </Field>
          <Field label="Единица">
            <input
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              placeholder="раз"
              className={inputClass}
            />
          </Field>
        </div>

        <Field label="Дата">
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputClass} />
        </Field>

        <Field label="Заметка">
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
            placeholder="Как получилось, что помогло…"
            className={inputClass}
          />
        </Field>

        <div className="flex items-center justify-between gap-3 pt-1">
          {record ? (
            <Button variant="ghost" className="text-rose-500 hover:text-rose-600" onClick={() => void remove()}>
              Удалить
            </Button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <Button variant="secondary" onClick={onClose}>
              Отмена
            </Button>
            <Button onClick={() => void save()} disabled={!sphere.trim() || !title.trim() || !value.trim()}>
              Сохранить
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
