import { useEffect, useRef, useState } from 'react';
import type { DragEvent, MouseEvent, PointerEvent } from 'react';
import type { Task, TimeBlock } from '../../types';
import { PRIORITY_ORDER } from '../../types';
import {
  MIN_BLOCK,
  SNAP_MIN,
  clamp,
  findOverlapIds,
  formatDuration,
  minutesToLabel,
  snap,
} from '../../lib/time';
import { todayISO } from '../../lib/date';
import { useNow } from '../../hooks/useNow';

const HOUR_HEIGHT = 64;
const PX_PER_MIN = HOUR_HEIGHT / 60;
const DAY_HEIGHT = 24 * HOUR_HEIGHT;

export interface TimelineProps {
  date: string;
  blocks: TimeBlock[];
  tasks: Task[];
  workStart: number;
  workEnd: number;
  onCreate: (startMin: number, endMin: number, taskId?: string) => void;
  onUpdate: (id: string, patch: Partial<TimeBlock>) => void;
  onOpen: (block: TimeBlock) => void;
}

function blockColors(task: Task | undefined, isTask: boolean, done: boolean): string {
  if (done) {
    return 'border-slate-300 bg-slate-100 text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400';
  }
  if (!isTask) {
    return 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-200';
  }
  switch (task?.priority) {
    case 'high':
      return 'border-rose-300 bg-rose-50 text-rose-900 dark:border-rose-500/40 dark:bg-rose-500/15 dark:text-rose-200';
    case 'low':
      return 'border-sky-300 bg-sky-50 text-sky-900 dark:border-sky-500/40 dark:bg-sky-500/15 dark:text-sky-200';
    default:
      return 'border-indigo-300 bg-indigo-50 text-indigo-900 dark:border-indigo-500/40 dark:bg-indigo-500/15 dark:text-indigo-200';
  }
}

function BlockView({
  block,
  task,
  overlapped,
  onUpdate,
  onOpen,
}: {
  block: TimeBlock;
  task: Task | undefined;
  overlapped: boolean;
  onUpdate: (id: string, patch: Partial<TimeBlock>) => void;
  onOpen: (block: TimeBlock) => void;
}) {
  const [preview, setPreview] = useState<{ start: number; end: number } | null>(null);
  const dragRef = useRef<{
    startY: number;
    origStart: number;
    origEnd: number;
    mode: 'move' | 'resize';
    moved: boolean;
  } | null>(null);
  const suppressClick = useRef(false);

  const beginDrag = (e: PointerEvent<HTMLDivElement>, mode: 'move' | 'resize') => {
    if (e.button !== 0) return;
    e.stopPropagation();
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragRef.current = {
      startY: e.clientY,
      origStart: block.startMin,
      origEnd: block.endMin,
      mode,
      moved: false,
    };
  };

  const moveDrag = (e: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const deltaMin = snap((e.clientY - drag.startY) / PX_PER_MIN, SNAP_MIN);
    if (Math.abs(e.clientY - drag.startY) > 3) drag.moved = true;
    if (drag.mode === 'move') {
      const duration = drag.origEnd - drag.origStart;
      const start = clamp(drag.origStart + deltaMin, 0, 1440 - duration);
      setPreview({ start, end: start + duration });
    } else {
      const end = clamp(snap(drag.origEnd + deltaMin), drag.origStart + MIN_BLOCK, 1440);
      setPreview({ start: drag.origStart, end });
    }
  };

  const endDrag = (e: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    dragRef.current = null;
    if (!drag) return;
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
    if (drag.moved) {
      suppressClick.current = true;
      if (preview) onUpdate(block.id, { startMin: preview.start, endMin: preview.end });
    }
    setPreview(null);
  };

  const view = preview ?? { start: block.startMin, end: block.endMin };
  const top = view.start * PX_PER_MIN;
  const height = Math.max(20, (view.end - view.start) * PX_PER_MIN - 2);
  const done = task?.status === 'done';
  const title = task?.title ?? block.label ?? 'Блок';
  const colors = blockColors(task, Boolean(block.taskId), done);

  const dragHandlers = {
    onPointerMove: moveDrag,
    onPointerUp: endDrag,
    onPointerCancel: endDrag,
  };

  return (
    <div
      className={`absolute left-1 right-1 z-10 select-none overflow-hidden rounded-lg border-l-4 px-2 py-1 text-xs shadow-sm ${colors} ${
        overlapped ? 'ring-2 ring-rose-400/70' : ''
      } ${preview ? 'opacity-90 shadow-md' : ''}`}
      style={{ top, height }}
      role="button"
      tabIndex={0}
      aria-label={`Блок ${title}, ${minutesToLabel(view.start)}–${minutesToLabel(view.end)}`}
      onPointerDown={(e) => beginDrag(e, 'move')}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpen(block);
        }
      }}
      onClick={(e) => {
        e.stopPropagation();
        if (suppressClick.current) {
          suppressClick.current = false;
          return;
        }
        onOpen(block);
      }}
      {...dragHandlers}
    >
      <div className="flex h-full flex-col overflow-hidden">
        <p className="truncate font-semibold leading-tight">{title}</p>
        {height > 36 && (
          <p className="truncate text-[10px] leading-tight opacity-70">
            {minutesToLabel(view.start)}–{minutesToLabel(view.end)} · {formatDuration(view.end - view.start)}
          </p>
        )}
        {task && height > 60 && task.priority !== 'low' && (
          <p className="truncate text-[10px] leading-tight opacity-60">
            {task.priority === 'high' ? 'Высокий приоритет' : 'Средний приоритет'}
          </p>
        )}
      </div>
      <div
        className="absolute inset-x-0 bottom-0 h-2 cursor-ns-resize"
        onPointerDown={(e) => beginDrag(e, 'resize')}
        {...dragHandlers}
      >
        <div className="mx-auto mt-0.5 h-0.5 w-6 rounded-full bg-current opacity-30" />
      </div>
    </div>
  );
}

export function Timeline({
  date,
  blocks,
  tasks,
  workStart,
  workEnd,
  onCreate,
  onUpdate,
  onOpen,
}: TimelineProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [dropPreview, setDropPreview] = useState<{ start: number; end: number } | null>(null);
  const now = useNow(60_000);
  const overlapIds = findOverlapIds(blocks);
  const taskMap = new Map(tasks.map((t) => [t.id, t]));
  const hours = Array.from({ length: 24 }, (_, i) => i);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTop = Math.max(0, workStart * PX_PER_MIN - 24);
  }, [workStart]);

  const minuteFromClientY = (clientY: number): number => {
    const el = scrollRef.current;
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    const y = clientY - rect.top + el.scrollTop;
    return clamp(snap(y / PX_PER_MIN, SNAP_MIN), 0, 1440);
  };

  const handleBackgroundClick = (e: MouseEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    const start = minuteFromClientY(e.clientY);
    onCreate(start, Math.min(1440, start + 60));
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    if (!Array.from(e.dataTransfer.types).includes('text/task-id')) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    const start = minuteFromClientY(e.clientY);
    setDropPreview({ start, end: Math.min(1440, start + 30) });
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const taskId = e.dataTransfer.getData('text/task-id') || undefined;
    const task = taskId ? taskMap.get(taskId) : undefined;
    const start = minuteFromClientY(e.clientY);
    const duration = Math.max(MIN_BLOCK, task?.estimateMin ?? 30);
    onCreate(start, Math.min(1440, start + duration), taskId);
    setDropPreview(null);
  };

  const nowDate = new Date(now);
  const nowMin = nowDate.getHours() * 60 + nowDate.getMinutes();
  const showNow = date === todayISO();

  return (
    <div
      ref={scrollRef}
      className="scrollbar-thin relative max-h-[calc(100dvh-15rem)] min-h-[420px] overflow-y-auto overscroll-contain rounded-2xl bg-white ring-1 ring-slate-200/70 dark:bg-slate-900 dark:ring-slate-800"
      onDragOver={handleDragOver}
      onDragLeave={(e) => {
        if (e.currentTarget.contains(e.relatedTarget as Node)) return;
        setDropPreview(null);
      }}
      onDrop={handleDrop}
    >
      <div className="relative" style={{ height: DAY_HEIGHT + 16 }}>
        <div className="pointer-events-none absolute inset-y-0 left-0 w-12 select-none">
          {hours.map((h) => (
            <span
              key={h}
              className="absolute right-1 -translate-y-1/2 text-[10px] tabular-nums text-slate-400 dark:text-slate-500"
              style={{ top: h * HOUR_HEIGHT }}
            >
              {String(h).padStart(2, '0')}:00
            </span>
          ))}
        </div>

        <div className="absolute inset-y-0 left-12 right-0" onClick={handleBackgroundClick}>
          <div
            className="pointer-events-none absolute inset-x-0 bg-indigo-50/50 dark:bg-indigo-500/5"
            style={{
              top: workStart * PX_PER_MIN,
              height: Math.max(0, workEnd - workStart) * PX_PER_MIN,
            }}
          />

          {hours.map((h) => (
            <div
              key={h}
              className="pointer-events-none absolute inset-x-0 border-t border-slate-200/70 dark:border-slate-800"
              style={{ top: h * HOUR_HEIGHT }}
            />
          ))}

          {blocks.map((block) => (
            <BlockView
              key={block.id}
              block={block}
              task={block.taskId ? taskMap.get(block.taskId) : undefined}
              overlapped={overlapIds.has(block.id)}
              onUpdate={onUpdate}
              onOpen={onOpen}
            />
          ))}

          {dropPreview && (
            <div
              className="pointer-events-none absolute left-1 right-1 z-20 rounded-lg border-2 border-dashed border-indigo-400 bg-indigo-100/60 dark:bg-indigo-500/20"
              style={{
                top: dropPreview.start * PX_PER_MIN,
                height: (dropPreview.end - dropPreview.start) * PX_PER_MIN,
              }}
            />
          )}

          {showNow && (
            <div
              className="pointer-events-none absolute inset-x-0 z-20 flex items-center"
              style={{ top: nowMin * PX_PER_MIN }}
            >
              <span className="-ml-1 h-2 w-2 rounded-full bg-rose-500" />
              <span className="h-px flex-1 bg-rose-500/80" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function sortTasksForPlanning(tasks: Task[]): Task[] {
  return [...tasks].sort((a, b) => {
    const pa = PRIORITY_ORDER[a.priority];
    const pb = PRIORITY_ORDER[b.priority];
    if (pa !== pb) return pa - pb;
    return a.createdAt - b.createdAt;
  });
}
