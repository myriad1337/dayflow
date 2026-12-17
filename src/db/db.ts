import Dexie, { type Table } from 'dexie';
import {
  DEFAULT_SETTINGS,
  type DayPreset,
  type DiaryEntry,
  type EntResult,
  type FocusSession,
  type RecordEntry,
  type Routine,
  type Settings,
  type Task,
  type TimeBlock,
} from '../types';

export class DayFlowDB extends Dexie {
  tasks!: Table<Task, string>;
  blocks!: Table<TimeBlock, string>;
  sessions!: Table<FocusSession, string>;
  routines!: Table<Routine, string>;
  settings!: Table<Settings, string>;
  records!: Table<RecordEntry, string>;
  entResults!: Table<EntResult, string>;
  diary!: Table<DiaryEntry, string>;
  presets!: Table<DayPreset, string>;

  constructor() {
    super('dayflow');
    this.version(1).stores({
      tasks: 'id, status, dueDate, routineId, createdAt',
      blocks: 'id, date, taskId',
      sessions: 'id, taskId, startedAt',
      routines: 'id',
      settings: 'id',
    });
    this.version(2).stores({
      records: 'id, sphere, date, createdAt',
      entResults: 'id, date, createdAt',
      diary: 'id, date, createdAt',
      presets: 'id, weekday',
    });
  }
}

export const db = new DayFlowDB();

export function uid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export async function getSettings(): Promise<Settings> {
  return (await db.settings.get('app')) ?? DEFAULT_SETTINGS;
}

export async function saveSettings(patch: Partial<Settings>): Promise<void> {
  const current = await getSettings();
  await db.settings.put({ ...current, ...patch, id: 'app' });
}
