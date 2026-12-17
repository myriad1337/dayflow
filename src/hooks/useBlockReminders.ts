import { useEffect } from 'react';
import type { Task, TimeBlock } from '../types';
import { todayISO } from '../lib/date';

export function notificationsSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function notificationPermission(): NotificationPermission | 'unsupported' {
  if (!notificationsSupported()) return 'unsupported';
  return Notification.permission;
}

export async function requestNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (!notificationsSupported()) return 'unsupported';
  return Notification.requestPermission();
}

export function notify(title: string, body: string): void {
  if (!notificationsSupported() || Notification.permission !== 'granted') return;
  try {
    new Notification(title, { body, icon: '/pwa-192x192.png', tag: 'dayflow-block' });
  } catch {
    // некоторые браузеры требуют service worker registration
  }
}

function notifiedKey(date: string): string {
  return `dayflow-notified:${date}`;
}

function loadNotified(date: string): Set<string> {
  try {
    return new Set(JSON.parse(sessionStorage.getItem(notifiedKey(date)) ?? '[]') as string[]);
  } catch {
    return new Set();
  }
}

/** Напоминание о начале тайм-блока, пока приложение открыто. */
export function useBlockReminders(date: string, blocks: TimeBlock[], tasks: Task[]): void {
  useEffect(() => {
    if (!notificationsSupported() || Notification.permission !== 'granted') return;
    const notified = loadNotified(date);

    const check = () => {
      if (date !== todayISO()) return;
      const now = new Date();
      const nowMin = now.getHours() * 60 + now.getMinutes();
      for (const block of blocks) {
        if (block.startMin !== nowMin || notified.has(block.id)) continue;
        const task = block.taskId ? tasks.find((t) => t.id === block.taskId) : undefined;
        notify('Пора начинать', task?.title ?? block.label ?? 'Запланированный блок');
        notified.add(block.id);
      }
      sessionStorage.setItem(notifiedKey(date), JSON.stringify([...notified]));
    };

    check();
    const id = window.setInterval(check, 20_000);
    return () => window.clearInterval(id);
  }, [date, blocks, tasks]);
}
