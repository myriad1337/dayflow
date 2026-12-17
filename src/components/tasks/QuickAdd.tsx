import { useState } from 'react';
import type { FormEvent } from 'react';
import { db, uid } from '../../db/db';
import { Button } from '../ui/Button';
import { Icon } from '../ui/Icon';
import { inputClass } from '../ui/Field';

export function QuickAdd({ date }: { date: string }) {
  const [title, setTitle] = useState('');

  async function submit(e: FormEvent) {
    e.preventDefault();
    const clean = title.trim();
    if (!clean) return;
    await db.tasks.add({
      id: uid(),
      title: clean,
      priority: 'medium',
      estimateMin: 30,
      dueDate: date,
      status: 'todo',
      createdAt: Date.now(),
    });
    setTitle('');
  }

  return (
    <form onSubmit={submit} className="flex gap-2">
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Быстрая задача…"
        className={inputClass}
        aria-label="Новая задача"
      />
      <Button type="submit" disabled={!title.trim()} aria-label="Добавить задачу">
        <Icon name="plus" size={18} />
      </Button>
    </form>
  );
}
