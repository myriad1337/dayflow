import { useRef, useState } from 'react';
import type { ChangeEvent, ReactNode } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { getSettings, saveSettings } from '../db/db';
import { DEFAULT_SETTINGS, type Settings, type ThemeMode } from '../types';
import { labelToMinutes, minutesToLabel } from '../lib/time';
import { createBackup, downloadBackup, importBackup, wipeAllData } from '../lib/backup';
import { seedDemoData } from '../lib/routines';
import {
  isStandalone,
  useInstallPrompt,
} from '../hooks/useInstallPrompt';
import {
  notificationPermission,
  requestNotificationPermission,
} from '../hooks/useBlockReminders';
import { restartOnboarding } from '../components/Onboarding';
import { PageHeader } from '../components/layout/PageHeader';
import { Button } from '../components/ui/Button';
import { Icon, type IconName } from '../components/ui/Icon';
import { Segmented } from '../components/ui/Segmented';
import { inputClass } from '../components/ui/Field';

function Section({
  title,
  icon,
  description,
  children,
  className = '',
}: {
  title: string;
  icon: IconName;
  description?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`rounded-2xl bg-white p-4 ring-1 ring-slate-200/70 dark:bg-slate-900 dark:ring-slate-800 ${className}`}
    >
      <h2 className="flex items-center gap-2 text-sm font-semibold">
        <Icon name={icon} size={16} className="text-indigo-500" />
        {title}
      </h2>
      {description && (
        <p className="mt-1 text-xs leading-relaxed text-slate-400 dark:text-slate-500">{description}</p>
      )}
      <div className="mt-3">{children}</div>
    </section>
  );
}

export function SettingsPage() {
  const settings = useLiveQuery(() => getSettings(), []) ?? DEFAULT_SETTINGS;
  const [permission, setPermission] = useState(notificationPermission());
  const [importMessage, setImportMessage] = useState<string | null>(null);
  const [standalone] = useState(isStandalone);
  const { canInstall, install } = useInstallPrompt();
  const fileRef = useRef<HTMLInputElement>(null);

  async function update(patch: Partial<Settings>) {
    await saveSettings(patch);
  }

  async function exportData() {
    downloadBackup(await createBackup());
  }

  async function onImportFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const result = await importBackup(file);
      setImportMessage(
        `Импортировано: задач ${result.tasks}, блоков ${result.blocks}, сессий ${result.sessions}, рутин ${result.routines}.`,
      );
    } catch (err) {
      setImportMessage(err instanceof Error ? err.message : 'Не удалось импортировать файл');
    }
  }

  async function loadDemo() {
    if (!window.confirm('Добавить демо-данные? Они смешаются с текущими.')) return;
    await seedDemoData();
  }

  async function wipe() {
    if (!window.confirm('Удалить ВСЕ данные? Это необратимо. Сначала сделайте экспорт.')) return;
    await wipeAllData();
    setImportMessage('Все данные удалены.');
  }

  async function askNotifications() {
    setPermission(await requestNotificationPermission());
  }

  const permissionText =
    permission === 'granted'
      ? 'Разрешены'
      : permission === 'denied'
        ? 'Запрещены в настройках браузера'
        : permission === 'unsupported'
          ? 'Не поддерживаются этим браузером'
          : 'Ещё не запрошены';

  return (
    <div>
      <PageHeader title="Настройки" subtitle="Рабочий день, таймер, данные и установка" />

      <div className="grid gap-4 lg:grid-cols-2">
        <Section title="Рабочий день" icon="briefcase" description="Границы, которые подсвечиваются на таймлайне и используются для автоплана.">
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="mb-1 block text-xs text-slate-500 dark:text-slate-400">Начало</span>
              <input
                type="time"
                value={minutesToLabel(settings.workStart)}
                onChange={(e) => void update({ workStart: labelToMinutes(e.target.value) })}
                className={inputClass}
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs text-slate-500 dark:text-slate-400">Конец</span>
              <input
                type="time"
                value={minutesToLabel(settings.workEnd)}
                onChange={(e) => void update({ workEnd: labelToMinutes(e.target.value) })}
                className={inputClass}
              />
            </label>
          </div>
        </Section>

        <Section title="Помодоро" icon="timer" description="Длительность рабочего интервала и перерыва.">
          <div className="space-y-4">
            <label className="block">
              <span className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                Работа <b className="tabular-nums text-slate-700 dark:text-slate-200">{settings.pomodoroWork} мин</b>
              </span>
              <input
                type="range"
                min={5}
                max={90}
                step={5}
                value={settings.pomodoroWork}
                onChange={(e) => void update({ pomodoroWork: Number(e.target.value) })}
                className="mt-1 w-full accent-indigo-600"
              />
            </label>
            <label className="block">
              <span className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                Перерыв <b className="tabular-nums text-slate-700 dark:text-slate-200">{settings.pomodoroBreak} мин</b>
              </span>
              <input
                type="range"
                min={5}
                max={30}
                step={5}
                value={settings.pomodoroBreak}
                onChange={(e) => void update({ pomodoroBreak: Number(e.target.value) })}
                className="mt-1 w-full accent-indigo-600"
              />
            </label>
          </div>
        </Section>

        <Section title="Тема" icon="moon">
          <Segmented<ThemeMode>
            value={settings.theme}
            onChange={(theme) => void update({ theme })}
            options={[
              { value: 'system', label: 'Система' },
              { value: 'light', label: 'Светлая' },
              { value: 'dark', label: 'Тёмная' },
            ]}
          />
        </Section>

        <Section
          title="Напоминания"
          icon="bell"
          description="Уведомление о начале тайм-блока, пока приложение открыто. На iPhone push работает только в установленной PWA (iOS 16.4+)."
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-slate-500 dark:text-slate-400">{permissionText}</span>
            <Button
              size="sm"
              variant={permission === 'granted' ? 'subtle' : 'secondary'}
              onClick={() => void askNotifications()}
              disabled={permission === 'granted' || permission === 'unsupported'}
            >
              <Icon name="bell" size={15} />
              {permission === 'granted' ? 'Включены' : 'Разрешить'}
            </Button>
          </div>
        </Section>

        <Section title="Установка приложения" icon="download" description="DayFlow работает офлайн и ставится на домашний экран как PWA.">
          {standalone ? (
            <p className="text-xs text-emerald-600 dark:text-emerald-400">
              Приложение уже запущено как установленное.
            </p>
          ) : canInstall ? (
            <Button size="sm" onClick={() => void install()}>
              <Icon name="download" size={15} /> Установить DayFlow
            </Button>
          ) : (
            <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              <b>iPhone / iPad:</b> Safari → «Поделиться» → «На экран „Домой“».
              <br />
              <b>Android / Chrome:</b> меню браузера → «Установить приложение».
            </p>
          )}
        </Section>

        <Section title="Данные" icon="upload" description="Всё хранится локально в браузере. Делайте бэкап перед очисткой хранилища.">
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" onClick={() => void exportData()}>
              <Icon name="download" size={15} /> Экспорт JSON
            </Button>
            <Button size="sm" variant="secondary" onClick={() => fileRef.current?.click()}>
              <Icon name="upload" size={15} /> Импорт JSON
            </Button>
            <Button size="sm" variant="ghost" onClick={() => void loadDemo()}>
              Демо-данные
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="text-rose-500 hover:text-rose-600"
              onClick={() => void wipe()}
            >
              <Icon name="trash" size={15} /> Удалить всё
            </Button>
          </div>
          <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => void onImportFile(e)} />
          {importMessage && (
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">{importMessage}</p>
          )}
        </Section>

        <Section title="О приложении" icon="sparkles" className="lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
            <p>
              <b className="text-slate-700 dark:text-slate-200">DayFlow</b> v0.1.0 · local-first:
              задачи, тайм-блоки, фокус-таймер и статистика без аккаунта.
            </p>
            <div className="flex items-center gap-2">
              <span className="text-slate-400 dark:text-slate-500">by omirbek · по плану time-manager MVP.</span>
              <Button size="sm" variant="ghost" onClick={restartOnboarding}>
                <Icon name="sparkles" size={14} /> Онбординг
              </Button>
            </div>
          </div>
        </Section>
      </div>
    </div>
  );
}
