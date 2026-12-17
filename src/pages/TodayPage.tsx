import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, getSettings, uid } from '../db/db';
import type { Task, TimeBlock } from '../types';
import { useAppStore } from '../store/useAppStore';
import { useTimerStore } from '../store/useTimerStore';
import {
  addDays,
  formatDayHuman,
  isToday,
  todayISO,
  toISODate,
  weekdayFull,
  weekdayIndex,
} from '../lib/date';
import {
  distributeIntoGaps,
  formatDuration,
  freeMinutes,
  nextFreeSlot,
  totalBlockMinutes,
} from '../lib/time';
import { sortTasksForPlanning, Timeline } from '../components/timeline/Timeline';
import { BlockEditor } from '../components/timeline/BlockEditor';
import { TaskEditor } from '../components/tasks/TaskEditor';
import { TaskItem } from '../components/tasks/TaskItem';
import { QuickAdd } from '../components/tasks/QuickAdd';
import { DayMap } from '../components/today/DayMap';
import { PresetCard } from '../components/today/PresetCard';
import { PresetEditor } from '../components/presets/PresetEditor';
import { PageHeader } from '../components/layout/PageHeader';
import { Button, IconButton } from '../components/ui/Button';
import { Icon, type IconName } from '../components/ui/Icon';
import { ProgressBar } from '../components/ui/ProgressBar';
import { useBlockReminders } from '../hooks/useBlockReminders';

function SummaryCard({
  icon,
  label,
  value,
  sub,
  progress,
}: {
  icon: IconName;
  label: string;
  value: string;
  sub?: string;
  progress?: number;
}) {
  return (
    <div className="rounded-2xl bg-white p-3 ring-1 ring-slate-200/70 dark:bg-slate-900 dark:ring-slate-800">
      <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide text-slate-400 dark:text-slate-500">
        <Icon name={icon} size={13} />
        <span className="truncate">{label}</span>
      </div>
      <p className="mt-1 truncate text-lg font-semibold tabular-nums md:text-xl">{value}</p>
      {sub && <p className="truncate text-[11px] text-slate-400 dark:text-slate-500">{sub}</p>}
      {progress !== undefined && <ProgressBar value={progress} className="mt-2" />}
    </div>
  );
}

export function TodayPage() {
  const navigate = useNavigate();
  const selectedDate = useAppStore((s) => s.selectedDate);
  const setSelectedDate = useAppStore((s) => s.setSelectedDate);

  const settings = useLiveQuery(() => getSettings(), []);
  const tasks = useLiveQuery(() => db.tasks.orderBy('createdAt').reverse().toArray(), []) ?? [];
  const blocks =
    useLiveQuery(() => db.blocks.where('date').equals(selectedDate).toArray(), [selectedDate]) ?? [];

  const [taskEditor, setTaskEditor] = useState<{
    open: boolean;
    task: Task | null;
    defaults?: Partial<Task>;
  }>({ open: false, task: null });
  const [blockEditor, setBlockEditor] = useState<{ open: boolean; initial: Partial<TimeBlock> | null }>({
    open: false,
    initial: null,
  });
  const [presetEditor, setPresetEditor] = useState<{ open: boolean; weekday: number }>({
    open: false,
    weekday: 0,
  });
  const [planMessage, setPlanMessage] = useState<string | null>(null);

  useBlockReminders(selectedDate, blocks, tasks);

  const workStart = settings?.workStart ?? 9 * 60;
  const workEnd = settings?.workEnd ?? 18 * 60;
  const workMinutes = Math.max(0, workEnd - workStart);
  const intervals = blocks.map((b) => ({ start: b.startMin, end: b.endMin }));
  const planned = totalBlockMinutes(blocks);
  const free = freeMinutes(workStart, workEnd, intervals);

  const scheduledIds = new Set(blocks.map((b) => b.taskId).filter((id): id is string => Boolean(id)));
  const unscheduled = sortTasksForPlanning(
    tasks.filter((t) => t.status !== 'done' && !scheduledIds.has(t.id)),
  );
  const dayTasks = tasks.filter((t) => t.dueDate === selectedDate);
  const doneToday = tasks.filter(
    (t) => t.completedAt && toISODate(new Date(t.completedAt)) === selectedDate,
  ).length;

  function openBlock(block: TimeBlock) {
    setBlockEditor({ open: true, initial: block });
  }

  function openTask(task: Task) {
    setTaskEditor({ open: true, task });
  }

  function createBlock(startMin: number, endMin: number, taskId?: string) {
    setBlockEditor({ open: true, initial: { date: selectedDate, startMin, endMin, taskId } });
  }

  function updateBlock(id: string, patch: Partial<TimeBlock>) {
    void db.blocks.update(id, patch);
  }

  function scheduleTask(task: Task) {
    const duration = Math.max(15, task.estimateMin);
    const start = nextFreeSlot(intervals, workStart, duration) ?? nextFreeSlot(intervals, 0, duration);
    if (start === null) {
      setPlanMessage('На этот день уже нет свободного окна нужной длины.');
      return;
    }
    createBlock(start, start + duration, task.id);
  }

  function focusTask(task: Task) {
    useTimerStore.getState().setTask(task.id);
    navigate('/focus');
  }

  async function autoPlan() {
    const candidates = unscheduled;
    if (candidates.length === 0) {
      setPlanMessage('Все задачи уже стоят в дне или список пуст.');
      return;
    }
    const placements = distributeIntoGaps(
      intervals,
      candidates.map((t) => ({ duration: Math.max(15, t.estimateMin) })),
      workStart,
      workEnd,
    );
    if (placements.length === 0) {
      setPlanMessage('В рабочих часах не осталось места под эти задачи.');
      return;
    }
    await db.blocks.bulkAdd(
      placements.map((p, i) => ({
        id: uid(),
        date: selectedDate,
        startMin: p.start,
        endMin: p.end,
        taskId: candidates[i].id,
      })),
    );
    setPlanMessage(
      placements.length < candidates.length
        ? `Разложено ${placements.length} из ${candidates.length}: день заполнен.`
        : `Разложено задач: ${placements.length}.`,
    );
  }

  return (
    <div>
      <PageHeader
        title={isToday(selectedDate) ? 'Сегодня' : weekdayFull(weekdayIndex(selectedDate))}
        subtitle={formatDayHuman(selectedDate)}
      >
        <div className="flex items-center gap-0.5 rounded-xl bg-white p-1 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
          <IconButton
            label="Предыдущий день"
            onClick={() => setSelectedDate(addDays(selectedDate, -1))}
            className="h-8 w-8"
          >
            <Icon name="chevron-left" size={17} />
          </IconButton>
          <button
            type="button"
            onClick={() => setSelectedDate(todayISO())}
            className="px-1.5 text-xs font-medium text-slate-600 hover:text-indigo-600 dark:text-slate-300 dark:hover:text-indigo-400"
          >
            Сегодня
          </button>
          <IconButton
            label="Следующий день"
            onClick={() => setSelectedDate(addDays(selectedDate, 1))}
            className="h-8 w-8"
          >
            <Icon name="chevron-right" size={17} />
          </IconButton>
        </div>
      </PageHeader>

      <div className="mb-4 grid grid-cols-3 gap-2 md:gap-3">
        <SummaryCard
          icon="briefcase"
          label="Запланировано"
          value={formatDuration(planned)}
          sub={`из ${formatDuration(workMinutes)}`}
          progress={workMinutes ? planned / workMinutes : 0}
        />
        <SummaryCard
          icon="clock"
          label="Свободно"
          value={formatDuration(free)}
          sub="в рабочих часах"
        />
        <SummaryCard
          icon="check"
          label="Выполнено"
          value={String(doneToday)}
          sub={`в плане на день: ${dayTasks.length}`}
          progress={dayTasks.length ? Math.min(1, doneToday / Math.max(1, dayTasks.length)) : 0}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-3">
          <DayMap
            date={selectedDate}
            tasks={tasks}
            blocks={blocks}
            onEdit={openTask}
            onFocus={focusTask}
          />

          <section className="rounded-2xl bg-white p-3 ring-1 ring-slate-200/70 dark:bg-slate-900 dark:ring-slate-800">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold">Таймлайн дня</h2>
            <div className="flex items-center gap-2.5 text-[10px] text-slate-400 dark:text-slate-500">
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-sm bg-indigo-300" />
                задача
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-sm bg-amber-300" />
                блок
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-sm bg-rose-400" />
                конфликт
              </span>
            </div>
          </div>

          <Timeline
            date={selectedDate}
            blocks={blocks}
            tasks={tasks}
            workStart={workStart}
            workEnd={workEnd}
            onCreate={createBlock}
            onUpdate={updateBlock}
            onOpen={openBlock}
          />

          <p className="mt-2 text-center text-[11px] text-slate-400 dark:text-slate-500">
            Нажмите на свободное место, чтобы добавить блок, или перетащите задачу из списка.
          </p>
        </section>
        </div>

        <aside className="flex min-w-0 flex-col gap-3">
          <PresetCard date={selectedDate} onEdit={(weekday) => setPresetEditor({ open: true, weekday })} />

          <section className="rounded-2xl bg-white p-3 ring-1 ring-slate-200/70 dark:bg-slate-900 dark:ring-slate-800">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-sm font-semibold">Задачи</h2>
              <Button
                size="sm"
                variant="subtle"
                onClick={() => setTaskEditor({ open: true, task: null, defaults: { dueDate: selectedDate } })}
              >
                <Icon name="plus" size={14} /> Новая
              </Button>
            </div>

            <QuickAdd date={selectedDate} />

            <div className="scrollbar-thin mt-3 max-h-[46vh] space-y-1.5 overflow-y-auto pr-0.5">
              {unscheduled.length > 0 ? (
                unscheduled.map((task) => (
                  <TaskItem
                    key={task.id}
                    task={task}
                    onEdit={(t) => setTaskEditor({ open: true, task: t })}
                    onSchedule={scheduleTask}
                    onFocus={focusTask}
                    draggable
                  />
                ))
              ) : (
                <p className="py-6 text-center text-xs text-slate-400 dark:text-slate-500">
                  Все задачи распределены или список пуст.
                </p>
              )}
            </div>

            <div className="mt-3 border-t border-slate-100 pt-3 dark:border-slate-800">
              <Button variant="secondary" className="w-full" onClick={() => void autoPlan()}>
                <Icon name="sparkles" size={16} /> Разложить автоматически
              </Button>
              {planMessage && (
                <p className="mt-2 text-center text-xs text-slate-500 dark:text-slate-400">{planMessage}</p>
              )}
            </div>
          </section>

          <p className="px-1 text-center text-[11px] leading-relaxed text-slate-400 dark:text-slate-500">
            Блоки можно перетаскивать и растягивать прямо на таймлайне.
          </p>
        </aside>
      </div>

      <TaskEditor
        open={taskEditor.open}
        onClose={() => setTaskEditor({ open: false, task: null })}
        task={taskEditor.task}
        defaults={taskEditor.defaults}
      />
      <BlockEditor
        open={blockEditor.open}
        initial={blockEditor.initial}
        onClose={() => setBlockEditor({ open: false, initial: null })}
      />
      <PresetEditor
        open={presetEditor.open}
        weekday={presetEditor.weekday}
        onClose={() => setPresetEditor({ open: false, weekday: 0 })}
      />
    </div>
  );
}
