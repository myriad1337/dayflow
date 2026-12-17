import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import type { RecordEntry } from '../types';
import { formatDayShort } from '../lib/date';
import { PageHeader } from '../components/layout/PageHeader';
import { Button } from '../components/ui/Button';
import { Icon } from '../components/ui/Icon';
import { EmptyState } from '../components/ui/EmptyState';
import { RecordEditor } from '../components/records/RecordEditor';

const TONES = [
  'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-300',
  'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-300',
  'bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-300',
  'bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-300',
  'bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-300',
  'bg-violet-50 text-violet-600 dark:bg-violet-500/10 dark:text-violet-300',
];

function sphereTone(sphere: string): string {
  let hash = 0;
  for (const ch of sphere) hash = (hash * 31 + ch.charCodeAt(0)) | 0;
  return TONES[Math.abs(hash) % TONES.length];
}

export function RecordsPage() {
  const records = useLiveQuery(() => db.records.orderBy('createdAt').reverse().toArray(), []) ?? [];
  const [filter, setFilter] = useState<string | null>(null);
  const [editor, setEditor] = useState<{ open: boolean; record: RecordEntry | null }>({
    open: false,
    record: null,
  });

  const spheres = [...new Set(records.map((r) => r.sphere))];
  const shown = filter ? records.filter((r) => r.sphere === filter) : records;

  return (
    <div>
      <PageHeader title="Рекорды" subtitle="Личные достижения по сферам">
        <Button size="sm" onClick={() => setEditor({ open: true, record: null })}>
          <Icon name="plus" size={15} /> Рекорд
        </Button>
      </PageHeader>

      {spheres.length > 0 && (
        <div className="mb-3 flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setFilter(null)}
            className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
              filter === null
                ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                : 'bg-white text-slate-500 ring-1 ring-slate-200 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-400 dark:ring-slate-800 dark:hover:bg-slate-800'
            }`}
          >
            Все · {records.length}
          </button>
          {spheres.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setFilter(filter === s ? null : s)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                filter === s
                  ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                  : 'bg-white text-slate-500 ring-1 ring-slate-200 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-400 dark:ring-slate-800 dark:hover:bg-slate-800'
              }`}
            >
              {s} · {records.filter((r) => r.sphere === s).length}
            </button>
          ))}
        </div>
      )}

      {shown.length > 0 ? (
        <div className="grid grid-cols-2 gap-2 md:grid-cols-3 md:gap-3 xl:grid-cols-4">
          {shown.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setEditor({ open: true, record: r })}
              className="flex flex-col rounded-2xl bg-white p-3 text-left ring-1 ring-slate-200/70 transition-shadow hover:shadow-md dark:bg-slate-900 dark:ring-slate-800"
            >
              <div className="flex items-center justify-between gap-1">
                <span className={`truncate rounded-full px-2 py-0.5 text-[10px] font-medium ${sphereTone(r.sphere)}`}>
                  {r.sphere}
                </span>
                <span className="shrink-0 text-[10px] text-slate-400 dark:text-slate-500">
                  {formatDayShort(r.date)}
                </span>
              </div>
              <p className="mt-2 truncate text-2xl font-bold tabular-nums">
                {r.value}
                {r.unit && (
                  <span className="ml-1 text-sm font-medium text-slate-400 dark:text-slate-500">
                    {r.unit}
                  </span>
                )}
              </p>
              <p className="truncate text-xs font-medium text-slate-600 dark:text-slate-300">
                {r.title}
              </p>
              {r.notes && (
                <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-slate-400 dark:text-slate-500">
                  {r.notes}
                </p>
              )}
            </button>
          ))}
        </div>
      ) : (
        <EmptyState
          icon="trophy"
          title="Рекордов пока нет"
          description="Добавьте первый: сфера, название и результат. Например, «Спорт · подтягивания · 12 раз»."
          action={
            <Button size="sm" onClick={() => setEditor({ open: true, record: null })}>
              <Icon name="plus" size={14} /> Добавить рекорд
            </Button>
          }
        />
      )}

      <RecordEditor
        open={editor.open}
        record={editor.record}
        onClose={() => setEditor({ open: false, record: null })}
      />
    </div>
  );
}
