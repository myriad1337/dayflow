import { db } from '../db/db';
import type { FocusSession, Routine, Settings, Task, TimeBlock } from '../types';

export interface BackupFile {
  app: 'dayflow';
  version: 1;
  exportedAt: string;
  tasks: Task[];
  blocks: TimeBlock[];
  sessions: FocusSession[];
  routines: Routine[];
  settings: Settings[];
}

export async function createBackup(): Promise<BackupFile> {
  const [tasks, blocks, sessions, routines, settings] = await Promise.all([
    db.tasks.toArray(),
    db.blocks.toArray(),
    db.sessions.toArray(),
    db.routines.toArray(),
    db.settings.toArray(),
  ]);
  return {
    app: 'dayflow',
    version: 1,
    exportedAt: new Date().toISOString(),
    tasks,
    blocks,
    sessions,
    routines,
    settings,
  };
}

export function downloadBackup(backup: BackupFile): void {
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `dayflow-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export interface ImportResult {
  tasks: number;
  blocks: number;
  sessions: number;
  routines: number;
}

export async function importBackup(file: File): Promise<ImportResult> {
  const text = await file.text();
  const data = JSON.parse(text) as Partial<BackupFile>;
  if (data.app !== 'dayflow' || !Array.isArray(data.tasks)) {
    throw new Error('Это не файл резервной копии DayFlow');
  }
  const tasks = data.tasks ?? [];
  const blocks = Array.isArray(data.blocks) ? data.blocks : [];
  const sessions = Array.isArray(data.sessions) ? data.sessions : [];
  const routines = Array.isArray(data.routines) ? data.routines : [];
  const settings = Array.isArray(data.settings) ? data.settings : [];

  await db.transaction('rw', db.tasks, db.blocks, db.sessions, db.routines, db.settings, async () => {
    await Promise.all([
      db.tasks.clear(),
      db.blocks.clear(),
      db.sessions.clear(),
      db.routines.clear(),
      db.settings.clear(),
    ]);
    await db.tasks.bulkPut(tasks);
    await db.blocks.bulkPut(blocks);
    await db.sessions.bulkPut(sessions);
    await db.routines.bulkPut(routines);
    await db.settings.bulkPut(settings);
  });

  return { tasks: tasks.length, blocks: blocks.length, sessions: sessions.length, routines: routines.length };
}

export async function wipeAllData(): Promise<void> {
  await db.transaction('rw', db.tasks, db.blocks, db.sessions, db.routines, db.settings, async () => {
    await Promise.all([
      db.tasks.clear(),
      db.blocks.clear(),
      db.sessions.clear(),
      db.routines.clear(),
      db.settings.clear(),
    ]);
  });
}
