import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import type { EntResult } from '../types';
import { formatDayShort, todayISO } from '../lib/date';
import { daysUntilStart, entWindowStatus, upcomingEntWindows } from '../lib/entDates';
import { pluralRu } from '../lib/plural';
import { PageHeader } from '../components/layout/PageHeader';
import { Button } from '../components/ui/Button';
import { Icon } from '../components/ui/Icon';
import { ProgressBar } from '../components/ui/ProgressBar';
import { EmptyState } from '../components/ui/EmptyState';
import { EntEditor } from '../components/ent/EntEditor';

function daysLabel(n: number): string {
  return `${n} ${pluralRu(n, ['день', 'дня', 'дней'])}`;
}

export function EntPage() {
  const today = todayISO();
  const windows = useMemo(() => upcomingEntWindows(today), [today]);
  const results = useLiveQuery(() => db.entResults.orderBy('date').reverse().toArray(), []) ?? [];
  const [editor, setEditor] = useState<{ open: boolean; result: EntResult | null }>({
    open: false,
    result: null,
  });

  const nearest = windows[0];
  const nearestStatus = nearest ? entWindowStatus(nearest, today) : 'past';
  const nearestDays = nearest ? daysUntilStart(nearest, today) : 0;
  const subtitle = nearest
    ? nearestStatus === 'active'
      ? `${nearest.name} идёт до ${formatDayShort(nearest.end)}`
      : nearestStatus === 'registration'
        ? `Регистрация на ${nearest.name.toLowerCase()}, до старта ${daysLabel(nearestDays)}`
        : `До ближайшего ЕНТ (${nearest.short.toLowerCase()}) ${daysLabel(nearestDays)}`
    : 'Окна ЕНТ не найдены';

  const maxScore = Math.max(140, ...results.map((r) => r.max || 140));
  const chart = [...results].slice(0, 12).reverse();
  const best = results.reduce<EntResult | null>((acc, r) => (!acc || r.total > acc.total ? r : acc), null);
  const avg = results.length ? results.reduce((s, r) => s + r.total, 0) / results.length : 0;
  const latest = results[0];
  const previous = results[1];
  const deltaLatest = latest && previous ? latest.total - previous.total : null;
  const subjectRows =
    latest?.subjects.map((s) => {
      const p = previous?.subjects.find((x) => x.name === s.name);
      return { name: s.name, latest: s.score, prev: p?.score, max: s.max };
    }) ?? [];

  const deltaById = useMemo(() => {
    const map = new Map<string, number>();
    const asc = [...results].sort(
      (a, b) => a.date.localeCompare(b.date) || a.createdAt - b.createdAt,
    );
    asc.forEach((r, i) => {
      if (i > 0) map.set(r.id, r.total - asc[i - 1].total);
    });
    return map;
  }, [results]);

  return (
    <div>
      <PageHeader title="ЕНТ" subtitle={subtitle}>
        <Button size="sm" onClick={() => setEditor({ open: true, result: null })}>
          <Icon name="plus" size={15} /> Пробник
        </Button>
      </PageHeader>

      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
        {windows.map((w, i) => {
          const status = entWindowStatus(w, today);
          const days = daysUntilStart(w, today);
          const primary = i === 0;
          return (
            <div
              key={w.id}
              className={`rounded-2xl p-3 ring-1 ${
                primary
                  ? 'bg-indigo-600 text-white ring-indigo-500'
                  : 'bg-white ring-slate-200/70 dark:bg-slate-900 dark:ring-slate-800'
              }`}
            >
              <p className={`text-[10px] font-medium uppercase tracking-wide ${primary ? 'text-indigo-200' : 'text-slate-400 dark:text-slate-500'}`}>
                {w.name}
              </p>
              <p className="mt-1 text-2xl font-bold tabular-nums">
                {status === 'active' ? 'Идёт' : status === 'registration' ? daysLabel(days) : daysLabel(days)}
              </p>
              <p className={`text-[11px] ${primary ? 'text-indigo-100' : 'text-slate-500 dark:text-slate-400'}`}>
                {formatDayShort(w.start)} – {formatDayShort(w.end)}
              </p>
              <p className={`mt-1 text-[10px] ${primary ? 'text-indigo-200' : 'text-slate-400 dark:text-slate-500'}`}>
                Заявления: {formatDayShort(w.registrationStart)}–{formatDayShort(w.registrationEnd)}
              </p>
              {status === 'registration' && (
                <span className={`mt-1.5 inline-block rounded-full px-2 py-0.5 text-[10px] font-medium ${primary ? 'bg-white/20' : 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-300'}`}>
                  Регистрация открыта
                </span>
              )}
              {status === 'active' && (
                <span className={`mt-1.5 inline-block rounded-full px-2 py-0.5 text-[10px] font-medium ${primary ? 'bg-white/20' : 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-300'}`}>
                  Окно тестирования
                </span>
              )}
            </div>
          );
        })}
      </div>
      <p className="mt-1.5 px-1 text-[10px] text-slate-400 dark:text-slate-600">
        Даты окон по Правилам проведения ЕНТ (п. 74, 74-1). Точные дни внутри окон объявляет НЦТ на
        testcenter.kz.
      </p>

      <div className="mt-4 grid grid-cols-2 gap-2 md:grid-cols-4 md:gap-3">
        <div className="rounded-2xl bg-white p-3 ring-1 ring-slate-200/70 dark:bg-slate-900 dark:ring-slate-800">
          <p className="text-[11px] uppercase tracking-wide text-slate-400">Последний</p>
          <p className="mt-1 text-xl font-bold tabular-nums">
            {latest ? latest.total : '—'}
            {latest && <span className="text-xs font-medium text-slate-400">/{latest.max}</span>}
          </p>
        </div>
        <div className="rounded-2xl bg-white p-3 ring-1 ring-slate-200/70 dark:bg-slate-900 dark:ring-slate-800">
          <p className="text-[11px] uppercase tracking-wide text-slate-400">Лучший</p>
          <p className="mt-1 text-xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
            {best ? best.total : '—'}
          </p>
        </div>
        <div className="rounded-2xl bg-white p-3 ring-1 ring-slate-200/70 dark:bg-slate-900 dark:ring-slate-800">
          <p className="text-[11px] uppercase tracking-wide text-slate-400">Средний</p>
          <p className="mt-1 text-xl font-bold tabular-nums">{results.length ? Math.round(avg) : '—'}</p>
        </div>
        <div className="rounded-2xl bg-white p-3 ring-1 ring-slate-200/70 dark:bg-slate-900 dark:ring-slate-800">
          <p className="text-[11px] uppercase tracking-wide text-slate-400">Пробников</p>
          <p className="mt-1 text-xl font-bold tabular-nums">{results.length}</p>
        </div>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl bg-white p-4 ring-1 ring-slate-200/70 dark:bg-slate-900 dark:ring-slate-800">
          <h2 className="text-sm font-semibold">Динамика результатов</h2>
          {chart.length > 0 ? (
            <>
              <div className="mt-3 flex h-40 items-end gap-1">
                {chart.map((r) => (
                  <div
                    key={r.id}
                    className="flex h-full flex-1 flex-col items-center justify-end gap-1"
                    title={`${formatDayShort(r.date)}: ${r.total}/${r.max}`}
                  >
                    <span className="text-[9px] tabular-nums text-slate-400">{r.total}</span>
                    <div
                      className={`w-full max-w-8 rounded-t-md ${
                        r.total === best?.total
                          ? 'bg-emerald-500'
                          : 'bg-indigo-500 dark:bg-indigo-400'
                      }`}
                      style={{ height: `${Math.max(2, (r.total / maxScore) * 100)}%` }}
                    />
                    <span className="text-[9px] text-slate-400">{r.date.slice(8)}</span>
                  </div>
                ))}
              </div>
              <div className="mt-2 flex items-center justify-between text-[10px] text-slate-400">
                <span>высота = балл из {maxScore}</span>
                <span>{chart.length > 1 ? `${chart[0].total} → ${chart[chart.length - 1].total}` : ''}</span>
              </div>
            </>
          ) : (
            <div className="mt-3">
              <EmptyState
                icon="chart"
                title="Нет результатов"
                description="Добавьте пробный ЕНТ, чтобы видеть динамику."
              />
            </div>
          )}
        </section>

        <section className="rounded-2xl bg-white p-4 ring-1 ring-slate-200/70 dark:bg-slate-900 dark:ring-slate-800">
          <h2 className="text-sm font-semibold">Последний vs предыдущий</h2>
          {latest ? (
            <>
              <div className="mt-2 flex items-end justify-between gap-2">
                <div>
                  <p className="text-3xl font-bold tabular-nums">
                    {latest.total}
                    <span className="text-base font-medium text-slate-400">/{latest.max}</span>
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {latest.title} · {formatDayShort(latest.date)}
                  </p>
                </div>
                {deltaLatest !== null && (
                  <span
                    className={`rounded-full px-2 py-1 text-xs font-semibold tabular-nums ${
                      deltaLatest >= 0
                        ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-300'
                        : 'bg-rose-50 text-rose-500 dark:bg-rose-500/10 dark:text-rose-300'
                    }`}
                  >
                    {deltaLatest >= 0 ? '+' : ''}
                    {deltaLatest}
                  </span>
                )}
              </div>
              <ProgressBar value={latest.max ? latest.total / latest.max : 0} className="mt-3" />
              {subjectRows.length > 0 && (
                <ul className="mt-3 space-y-2">
                  {subjectRows.map((row) => (
                    <li key={row.name}>
                      <div className="flex items-baseline justify-between gap-2 text-[11px]">
                        <span className="truncate text-slate-500 dark:text-slate-400">{row.name}</span>
                        <span className="shrink-0 tabular-nums text-slate-400">
                          {row.latest}/{row.max}
                          {row.prev !== undefined && (
                            <span
                              className={`ml-1 ${
                                row.latest - row.prev >= 0 ? 'text-emerald-500' : 'text-rose-400'
                              }`}
                            >
                              ({row.latest - row.prev >= 0 ? '+' : ''}
                              {row.latest - row.prev})
                            </span>
                          )}
                        </span>
                      </div>
                      <ProgressBar value={row.max ? row.latest / row.max : 0} className="mt-0.5" />
                    </li>
                  ))}
                </ul>
              )}
            </>
          ) : (
            <div className="mt-3">
              <EmptyState
                icon="cap"
                title="Пока нет пробников"
                description="Введите первый результат — и здесь появится сравнение."
              />
            </div>
          )}
        </section>
      </div>

      <section className="mt-4 rounded-2xl bg-white p-4 ring-1 ring-slate-200/70 dark:bg-slate-900 dark:ring-slate-800">
        <h2 className="mb-2 text-sm font-semibold">Все пробники</h2>
        {results.length > 0 ? (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {results.map((r) => {
              const delta = deltaById.get(r.id);
              return (
                <li key={r.id}>
                  <button
                    type="button"
                    onClick={() => setEditor({ open: true, result: r })}
                    className="flex w-full items-center gap-3 py-2.5 text-left"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-xs font-bold tabular-nums text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-300">
                      {r.total}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{r.title}</p>
                      <p className="text-[11px] text-slate-400">
                        {formatDayShort(r.date)}
                        {r.subjects.length > 0 && ` · предметов: ${r.subjects.length}`}
                      </p>
                    </div>
                    {delta !== undefined && (
                      <span
                        className={`shrink-0 text-xs font-semibold tabular-nums ${
                          delta >= 0 ? 'text-emerald-500' : 'text-rose-400'
                        }`}
                      >
                        {delta >= 0 ? '+' : ''}
                        {delta}
                      </span>
                    )}
                    <Icon name="chevron-right" size={16} className="shrink-0 text-slate-300" />
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState
            icon="cap"
            title="Список пуст"
            description="Каждый пробник сохраняется: балл, дата и разбивка по предметам."
          />
        )}
      </section>

      <EntEditor
        open={editor.open}
        result={editor.result}
        onClose={() => setEditor({ open: false, result: null })}
      />
    </div>
  );
}
