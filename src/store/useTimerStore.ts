import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { TimerMode, TimerPhase } from '../types';

export interface TimerState {
  mode: TimerMode;
  phase: TimerPhase;
  running: boolean;
  startedAt: number | null;
  accumulatedMs: number;
  taskId: string | null;
  targetMs: number | null;
  setMode: (mode: TimerMode) => void;
  setTask: (taskId: string | null) => void;
  start: () => void;
  pause: () => void;
  reset: () => void;
  setPhase: (phase: TimerPhase, targetMs: number | null) => void;
  restore: (patch: Partial<Pick<TimerState, 'mode' | 'phase' | 'running' | 'startedAt' | 'accumulatedMs' | 'taskId' | 'targetMs'>>) => void;
}

export const useTimerStore = create<TimerState>()(
  persist(
    (set, get) => ({
      mode: 'pomodoro',
      phase: 'work',
      running: false,
      startedAt: null,
      accumulatedMs: 0,
      taskId: null,
      targetMs: null,

      setMode: (mode) =>
        set({ mode, phase: 'work', running: false, startedAt: null, accumulatedMs: 0, targetMs: null }),

      setTask: (taskId) => set({ taskId }),

      start: () => {
        if (get().running) return;
        set({ running: true, startedAt: Date.now() });
      },

      pause: () => {
        const { running, startedAt, accumulatedMs } = get();
        if (!running || startedAt === null) return;
        set({
          running: false,
          startedAt: null,
          accumulatedMs: accumulatedMs + (Date.now() - startedAt),
        });
      },

      reset: () => set({ running: false, startedAt: null, accumulatedMs: 0 }),

      setPhase: (phase, targetMs) =>
        set({ phase, targetMs, running: false, startedAt: null, accumulatedMs: 0 }),

      restore: (patch) => set(patch),
    }),
    {
      name: 'dayflow-timer',
      partialize: (s) => ({
        mode: s.mode,
        phase: s.phase,
        running: s.running,
        startedAt: s.startedAt,
        accumulatedMs: s.accumulatedMs,
        taskId: s.taskId,
        targetMs: s.targetMs,
      }),
    },
  ),
);

export function elapsedMs(
  state: Pick<TimerState, 'running' | 'startedAt' | 'accumulatedMs'>,
  now: number,
): number {
  const live = state.running && state.startedAt !== null ? now - state.startedAt : 0;
  return Math.max(0, state.accumulatedMs + live);
}

export function formatClock(ms: number): string {
  const total = Math.floor(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = String(m).padStart(2, '0');
  const ss = String(s).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}
