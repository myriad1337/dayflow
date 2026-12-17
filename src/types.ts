export type Priority = 'low' | 'medium' | 'high';
export type TaskStatus = 'todo' | 'done';
export type TimerMode = 'pomodoro' | 'stopwatch';
export type TimerPhase = 'work' | 'break';
export type ThemeMode = 'system' | 'light' | 'dark';

export interface Task {
  id: string;
  title: string;
  notes?: string;
  priority: Priority;
  estimateMin: number;
  dueDate?: string; // yyyy-mm-dd
  routineId?: string;
  presetId?: string;
  status: TaskStatus;
  createdAt: number;
  completedAt?: number;
}

export interface TimeBlock {
  id: string;
  date: string; // yyyy-mm-dd
  startMin: number; // minutes from midnight
  endMin: number;
  taskId?: string;
  label?: string;
}

export interface FocusSession {
  id: string;
  taskId?: string;
  startedAt: number;
  endedAt: number;
  mode: TimerMode;
}

export interface Routine {
  id: string;
  title: string;
  daysOfWeek: number[]; // 0 = Пн … 6 = Вс
  defaultEstimateMin: number;
  priority: Priority;
  createdAt: number;
}

export interface Settings {
  id: string;
  workStart: number; // minutes from midnight
  workEnd: number;
  pomodoroWork: number; // minutes
  pomodoroBreak: number;
  theme: ThemeMode;
}

export interface RecordEntry {
  id: string;
  sphere: string;
  title: string;
  value: string;
  unit?: string;
  date: string;
  notes?: string;
  createdAt: number;
}

export interface EntSubject {
  name: string;
  score: number;
  max: number;
}

export interface EntResult {
  id: string;
  date: string;
  title: string;
  total: number;
  max: number;
  subjects: EntSubject[];
  notes?: string;
  createdAt: number;
}

export interface DiaryAnswer {
  question: string;
  answer: string;
}

export interface DiaryEntry {
  id: string;
  date: string;
  mode: 'free' | 'questions';
  text?: string;
  answers: DiaryAnswer[];
  createdAt: number;
}

export interface PresetItem {
  title: string;
  estimateMin: number;
  priority: Priority;
}

export interface DayPreset {
  id: string;
  weekday: number; // 0 = Пн … 6 = Вс
  items: PresetItem[];
  updatedAt: number;
}

export const DEFAULT_SETTINGS: Settings = {
  id: 'app',
  workStart: 9 * 60,
  workEnd: 18 * 60,
  pomodoroWork: 25,
  pomodoroBreak: 5,
  theme: 'system',
};

export const PRIORITY_LABEL: Record<Priority, string> = {
  low: 'Низкий',
  medium: 'Средний',
  high: 'Высокий',
};

export const PRIORITY_ORDER: Record<Priority, number> = { high: 0, medium: 1, low: 2 };
