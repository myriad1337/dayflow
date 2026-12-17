import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, getSettings } from '../db/db';
import type { Routine, Task, TimeBlock } from '../types';
import { useAppStore } from '../store/useAppStore';
import {
  addDays,
  formatWeekRange,
  isToday,
  todayISO,
  weekDates,
  weekdayShort,
} from '../lib/date';
import { formatDuration, minutesToLabel } from '../lib/time';
import { ensureRoutineTasks } from '../lib/routines';
import { PageHeader } from '../components/layout/PageHeader';
import { Button, IconButton } from '../components/ui/Button';
import { Icon } from '../components/ui/Icon';
import { ProgressBar } from '../components/ui/ProgressBar';
import { BlockEditor } from '../components/timeline/BlockEditor';
import { RoutineEditor } from '../components/routines/RoutineEditor';
import { RoutineList } from '../components/routines/RoutineList';

function blockTone(block: TimeBlock, task: Task | undefined): string {
  if (task?.status === 'done') {
    return 'border-slate-300 bg-slate-100 text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400';
  }
  if (!block.taskId) {
    return 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-200';
  }
  return 'border-indigo-300 bg-indigo-50 text-indigo-900 dark:border-indigo-500/40 dark:bg-indigo-500/15 dark:text-indigo-200';
}

export function PlannerPage() {
  const navigate = useNavigate();
  const selectedDate = useAppStore((s) => s.selectedDate);
  const setSelectedDate = useAppStore((s) => s.setSelectedDate);
  const [anchor, setAnchor] = useState(selectedDate);

  const dates = useMemo(() => weekDates(anchor), [anchor]);
  const settings = useLiveQuery(() => getSettings(), []);
  const tasks = useLiveQuery(() => db.tasks.toArray(), []) ?? [];
  const blocks = useLiveQuery(() => db.blocks.where('date').anyOf(dates).toArray(), [dates]) ?? [];
  const routines = useLiveQuery(() => db.routines.toArray(), []) ?? [];

  const [blockEditor, setBlockEditor] = useState<{ open: boolean; initial: Partial<TimeBlock> | null }>({
    open: false,
    initial: null,
  });
  const [routineEditor, setRoutineEditor] = useState<{ open: boolean; routine: Routine | null }>({
    open: false,
    routine: null,
  });
  const [routineMessage, setRoutineMessage] = useState<string | null>(null);

  const workStart = settings?.workStart ?? 9 * 60;
  const workEnd = settings?.workEnd ?? 18 * 60;
  const taskMap = new Map(tasks.map((t) => [t.id, t]));

  function openBlock(block: TimeBlock) {
    setBlockEditor({ open: true, initial: block });
  }

  function createBlock(date: string) {
    setBlockEditor({
      open: true,
      initial: { date, startMin: workStart, endMin: Math.min(1440, workStart + 60) },
    });
  }

  async function generateToday() {
    const count = await ensureRoutineTasks(todayISO());
    setRoutineMessage(
      count > 0 ? `Создано задач из рутин: ${count}.` : 'На сегодня новых задач из рутин нет.',
    );
  }

  return (
    <div>
      <PageHeader title="Планер" subtitle={`Неделя ${formatWeekRange(dates[0], dates[6])}`}>
        <div className="flex items-center gap-0.5 rounded-xl bg-white p-1 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
          <IconButton label="Предыдущая неделя" onClick={() => setAnchor(addDays(anchor, -7))} className="h-8 w-8">
            <Icon name="chevron-left" size={17} />
          </IconButton>
          <button
            type="button"
            onClick={() => setAnchor(todayISO())}
            className="px-1.5 text-xs font-medium text-slate-600 hover:text-indigo-600 dark:text-slate-300 dark:hover:text-indigo-400"
          >
            Эта неделя
          </button>
          <IconButton label="Следующая неделя" onClick={() => setAnchor(addDays(anchor, 7))} className="h-8 w-8">
            <Icon name="chevron-right" size={17} />
          </IconButton>
        </div>
      </PageHeader>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-7">
        {dates.map((date, i) => {
          const dayBlocks = blocks
            .filter((b) => b.date === date)
            .sort((a, b) => a.startMin - b.startMin);
          const planned = dayBlocks.reduce((sum, b) => sum + (b.endMin - b.startMin), 0);
          return (
            <div
              key={date}
              className={`flex min-h-[180px] flex-col rounded-2xl bg-white p-2.5 ring-1 transition-colors dark:bg-slate-900 ${
                isToday(date)
                  ? 'ring-2 ring-indigo-400/60 dark:ring-indigo-500/50'
                  : 'ring-slate-200/70 dark:ring-slate-800'
              }`}
              onDragOver={(e) => {
                if (Array.from(e.dataTransfer.types).includes('text/block-id')) e.preventDefault();
              }}
              onDrop={(e) => {
                e.preventDefault();
                const id = e.dataTransfer.getData('text/block-id');
                if (id) void db.blocks.update(id, { date });
              }}
            >
              <div className="mb-1.5 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedDate(date);
                    navigate('/');
                  }}
                  className="text-left"
                  title="Открыть день"
                >
                  <p className="text-[10px] font-medium uppercase tracking-wide text-slate-400 dark:text-slate-500">
                    {weekdayShort(i)}
                  </p>
                  <p
                    className={`text-sm font-semibold leading-tight ${
                      isToday(date) ? 'text-indigo-600 dark:text-indigo-400' : ''
                    }`}
                  >
                    {Number(date.slice(8))}
                    <span className="ml-1 text-[10px] font-normal text-slate-400">
                      {date.slice(5, 7)}.
                    </span>
                  </p>
                </button>
                <IconButton label="Добавить блок" onClick={() => createBlock(date)} className="h-7 w-7">
                  <Icon name="plus" size={15} />
                </IconButton>
              </div>

              <ProgressBar value={planned / Math.max(60, workEnd - workStart)} className="mb-2" />

              <div className="flex flex-1 flex-col gap-1">
                {dayBlocks.map((block) => {
                  const task = block.taskId ? taskMap.get(block.taskId) : undefined;
                  return (
                    <div
                      key={block.id}
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData('text/block-id', block.id);
                        e.dataTransfer.effectAllowed = 'move';
                      }}
                      onClick={() => openBlock(block)}
                      className={`cursor-grab truncate rounded-md border-l-2 px-1.5 py-1 text-[11px] leading-tight active:cursor-grabbing ${blockTone(
                        block,
                        task,
                      )}`}
                      title={`${minutesToLabel(block.startMin)}–${minutesToLabel(block.endMin)} ${
                        task?.title ?? block.label ?? ''
                      }`}
                    >
                      <span className="font-semibold tabular-nums">{minutesToLabel(block.startMin)}</span>{' '}
                      {task?.title ?? block.label ?? 'Блок'}
                    </div>
                  );
                })}
                {dayBlocks.length === 0 && (
                  <p className="py-2 text-center text-[11px] text-slate-300 dark:text-slate-600">Свободно</p>
                )}
              </div>

              {planned > 0 && (
                <p className="mt-1.5 text-right text-[10px] tabular-nums text-slate-400 dark:text-slate-500">
                  {formatDuration(planned)}
                </p>
              )}
            </div>
          );
        })}
      </div>

      <section className="mt-4 rounded-2xl bg-white p-4 ring-1 ring-slate-200/70 dark:bg-slate-900 dark:ring-slate-800">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-semibold">
              <Icon name="repeat" size={16} className="text-indigo-500" /> Рутины
            </h2>
            <p className="mt-0.5 text-xs text-slate-400 dark:text-slate-500">
              Повторяющиеся задачи появляются в дне автоматически.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="secondary" onClick={() => void generateToday()}>
              Создать на сегодня
            </Button>
            <Button size="sm" variant="subtle" onClick={() => setRoutineEditor({ open: true, routine: null })}>
              <Icon name="plus" size={14} /> Рутина
            </Button>
          </div>
        </div>

        <RoutineList routines={routines} onEdit={(r) => setRoutineEditor({ open: true, routine: r })} />

        {routineMessage && (
          <p className="mt-2 text-center text-xs text-slate-500 dark:text-slate-400">{routineMessage}</p>
        )}
      </section>

      <BlockEditor
        open={blockEditor.open}
        initial={blockEditor.initial}
        onClose={() => setBlockEditor({ open: false, initial: null })}
      />
      <RoutineEditor
        open={routineEditor.open}
        routine={routineEditor.routine}
        onClose={() => setRoutineEditor({ open: false, routine: null })}
      />
    </div>
  );
}
