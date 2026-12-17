import { useEffect, useState } from 'react';
import { db, uid } from '../../db/db';
import type { EntResult, EntSubject } from '../../types';
import { todayISO } from '../../lib/date';
import { Modal } from '../ui/Modal';
import { Button, IconButton } from '../ui/Button';
import { Field, inputClass } from '../ui/Field';
import { Icon } from '../ui/Icon';

export function EntEditor({
  open,
  result,
  onClose,
}: {
  open: boolean;
  result?: EntResult | null;
  onClose: () => void;
}) {
  const [title, setTitle] = useState('Пробник');
  const [date, setDate] = useState(todayISO());
  const [total, setTotal] = useState(0);
  const [max, setMax] = useState(140);
  const [subjects, setSubjects] = useState<EntSubject[]>([]);
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!open) return;
    setTitle(result?.title ?? 'Пробник');
    setDate(result?.date ?? todayISO());
    setTotal(result?.total ?? 0);
    setMax(result?.max ?? 140);
    setSubjects(result?.subjects ?? []);
    setNotes(result?.notes ?? '');
  }, [open, result]);

  function updateSubject(index: number, patch: Partial<EntSubject>) {
    setSubjects((prev) => prev.map((s, i) => (i === index ? { ...s, ...patch } : s)));
  }

  async function save() {
    const data = {
      title: title.trim() || 'Пробник',
      date,
      total: Math.max(0, Math.round(total)),
      max: Math.max(1, Math.round(max)),
      subjects: subjects
        .filter((s) => s.name.trim())
        .map((s) => ({
          name: s.name.trim(),
          score: Math.max(0, Math.round(s.score)),
          max: Math.max(0, Math.round(s.max)),
        })),
      notes: notes.trim() || undefined,
    };
    if (result) {
      await db.entResults.update(result.id, data);
    } else {
      await db.entResults.add({ id: uid(), createdAt: Date.now(), ...data });
    }
    onClose();
  }

  async function remove() {
    if (!result) return;
    if (!window.confirm(`Удалить результат «${result.title}» от ${result.date}?`)) return;
    await db.entResults.delete(result.id);
    onClose();
  }

  return (
    <Modal open={open} onClose={onClose} title={result ? 'Результат ЕНТ' : 'Новый пробник'}>
      <div className="space-y-4">
        <div className="grid grid-cols-[1fr_130px] gap-3">
          <Field label="Название">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Пробник №1"
              className={inputClass}
              autoFocus
            />
          </Field>
          <Field label="Дата">
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputClass} />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Балл">
            <input
              type="number"
              min={0}
              value={total}
              onChange={(e) => setTotal(Number(e.target.value))}
              className={inputClass}
            />
          </Field>
          <Field label="Максимум">
            <input
              type="number"
              min={1}
              value={max}
              onChange={(e) => setMax(Number(e.target.value))}
              className={inputClass}
            />
          </Field>
        </div>
        {total > max && <p className="text-xs text-amber-500">Балл больше максимума — проверьте цифры.</p>}

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Разбивка по предметам
            </span>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setSubjects((prev) => [...prev, { name: '', score: 0, max: 0 }])}
            >
              <Icon name="plus" size={14} /> Предмет
            </Button>
          </div>
          {subjects.length === 0 && (
            <p className="text-xs text-slate-400 dark:text-slate-500">
              Необязательно: добавьте предметы, чтобы сравнивать их отдельно.
            </p>
          )}
          <div className="space-y-2">
            {subjects.map((s, i) => (
              <div key={i} className="flex items-center gap-1.5">
                <input
                  value={s.name}
                  onChange={(e) => updateSubject(i, { name: e.target.value })}
                  placeholder="Математическая грамотность"
                  className={`${inputClass} min-w-0 flex-1`}
                  aria-label="Название предмета"
                />
                <input
                  type="number"
                  min={0}
                  value={s.score}
                  onChange={(e) => updateSubject(i, { score: Number(e.target.value) })}
                  className={`${inputClass} w-16 shrink-0`}
                  aria-label="Балл за предмет"
                />
                <span className="shrink-0 text-slate-400">/</span>
                <input
                  type="number"
                  min={0}
                  value={s.max}
                  onChange={(e) => updateSubject(i, { max: Number(e.target.value) })}
                  className={`${inputClass} w-16 shrink-0`}
                  aria-label="Максимум за предмет"
                />
                <IconButton
                  label="Удалить предмет"
                  onClick={() => setSubjects((prev) => prev.filter((_, j) => j !== i))}
                  className="h-8 w-8 shrink-0"
                >
                  <Icon name="x" size={14} />
                </IconButton>
              </div>
            ))}
          </div>
        </div>

        <Field label="Заметка">
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
            placeholder="Что просело, что улучшилось…"
            className={inputClass}
          />
        </Field>

        <div className="flex items-center justify-between gap-3 pt-1">
          {result ? (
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
            <Button onClick={() => void save()}>Сохранить</Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
