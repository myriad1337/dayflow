import { db, uid } from '../db/db';
import type { Routine, Task } from '../types';
import { todayISO, weekdayIndex } from './date';

/** Создаёт задачи на день из рутин, если их ещё нет. Возвращает число созданных. */
export async function ensureRoutineTasks(date: string): Promise<number> {
  const routines = await db.routines.toArray();
  const weekday = weekdayIndex(date);
  const relevant = routines.filter((r) => r.daysOfWeek.includes(weekday));
  if (relevant.length === 0) return 0;

  // Транзакция защищает от дублей при двойном вызове (StrictMode, быстрые клики).
  return db.transaction('rw', db.tasks, async () => {
    let created = 0;
    for (const r of relevant) {
      const existing = await db.tasks
        .where('routineId')
        .equals(r.id)
        .filter((t) => t.dueDate === date)
        .count();
      if (existing > 0) continue;
      const task: Task = {
        id: uid(),
        title: r.title,
        priority: r.priority,
        estimateMin: r.defaultEstimateMin,
        dueDate: date,
        routineId: r.id,
        status: 'todo',
        createdAt: Date.now(),
      };
      await db.tasks.add(task);
      created += 1;
    }
    return created;
  });
}

export function newRoutine(input: Omit<Routine, 'id' | 'createdAt'>): Routine {
  return { ...input, id: uid(), createdAt: Date.now() };
}

/** Демо-данные для первого запуска, чтобы интерфейс не был пустым. */
export async function seedDemoData(date = todayISO()): Promise<void> {
  const now = Date.now();
  const routines: Routine[] = [
    {
      id: uid(),
      title: 'Утренняя зарядка',
      daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
      defaultEstimateMin: 20,
      priority: 'medium',
      createdAt: now,
    },
    {
      id: uid(),
      title: 'Планёрка команды',
      daysOfWeek: [0, 1, 2, 3, 4],
      defaultEstimateMin: 30,
      priority: 'high',
      createdAt: now,
    },
    {
      id: uid(),
      title: 'Чтение 20 минут',
      daysOfWeek: [0, 2, 4],
      defaultEstimateMin: 20,
      priority: 'low',
      createdAt: now,
    },
  ];
  await db.routines.bulkAdd(routines);
  await ensureRoutineTasks(date);

  const tasks: Task[] = [
    {
      id: uid(),
      title: 'Собрать каркас приложения',
      notes: 'Vite + React + Tailwind, экраны-заглушки',
      priority: 'high',
      estimateMin: 90,
      dueDate: date,
      status: 'todo',
      createdAt: now,
    },
    {
      id: uid(),
      title: 'Таймлайн дня с drag & drop',
      notes: 'Блоки, ресайз, свободные окна',
      priority: 'high',
      estimateMin: 120,
      dueDate: date,
      status: 'todo',
      createdAt: now,
    },
    {
      id: uid(),
      title: 'Ответить на письма',
      priority: 'medium',
      estimateMin: 30,
      status: 'todo',
      createdAt: now,
    },
    {
      id: uid(),
      title: 'Фокус-таймер',
      priority: 'medium',
      estimateMin: 60,
      dueDate: date,
      status: 'todo',
      createdAt: now,
    },
    {
      id: uid(),
      title: 'Прогулка',
      priority: 'low',
      estimateMin: 30,
      dueDate: date,
      status: 'done',
      createdAt: now - 1000,
      completedAt: now,
    },
  ];
  await db.tasks.bulkAdd(tasks);

  const blocks = [
    { startMin: 9 * 60, endMin: 9 * 60 + 30, label: 'Разбор почты' },
    { startMin: 10 * 60, endMin: 11 * 60 + 30, taskId: tasks[0].id },
    { startMin: 12 * 60, endMin: 13 * 60, label: 'Обед' },
    { startMin: 14 * 60, endMin: 16 * 60, taskId: tasks[1].id },
  ].map((b) => ({ id: uid(), date, ...b }));
  await db.blocks.bulkAdd(blocks);

  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const y = yesterday.getTime();
  await db.sessions.bulkAdd([
    { id: uid(), startedAt: y - 50 * 60_000, endedAt: y - 25 * 60_000, mode: 'pomodoro' },
    { id: uid(), startedAt: now - 120 * 60_000, endedAt: now - 95 * 60_000, mode: 'pomodoro' },
  ]);
}
