import type { ReactNode } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Icon, type IconName } from '../ui/Icon';

interface NavItem {
  to: string;
  label: string;
  short: string;
  icon: IconName;
}

const NAV: NavItem[] = [
  { to: '/', label: 'Сегодня', short: 'Сегодня', icon: 'sun' },
  { to: '/planner', label: 'Планер', short: 'План', icon: 'calendar' },
  { to: '/focus', label: 'Фокус', short: 'Фокус', icon: 'timer' },
  { to: '/diary', label: 'Дневник', short: 'Дневник', icon: 'book' },
  { to: '/stats', label: 'Статистика', short: 'Статы', icon: 'chart' },
  { to: '/weekly', label: 'Итоги недели', short: 'Итоги', icon: 'target' },
  { to: '/records', label: 'Рекорды', short: 'Рекорды', icon: 'trophy' },
  { to: '/ent', label: 'ЕНТ', short: 'ЕНТ', icon: 'cap' },
  { to: '/settings', label: 'Настройки', short: 'Настройки', icon: 'gear' },
];

const MOBILE_MAIN = NAV.slice(0, 4);
const MORE_PATHS = ['/more', '/stats', '/weekly', '/records', '/ent', '/settings'];

function navClass(isActive: boolean): string {
  return `flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
    isActive
      ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300'
      : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
  }`;
}

function Logo() {
  return (
    <div className="flex items-center gap-2.5">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-sm">
        <Icon name="clock" size={20} />
      </span>
      <span className="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100">
        DayFlow
      </span>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const location = useLocation();
  const moreActive = MORE_PATHS.includes(location.pathname);

  return (
    <div className="min-h-full">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-200/80 bg-white/80 px-4 py-6 backdrop-blur md:flex dark:border-slate-800 dark:bg-slate-900/80">
        <div className="px-2">
          <Logo />
        </div>
        <nav className="mt-6 flex flex-col gap-0.5 overflow-y-auto">
          {NAV.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.to === '/'} className={({ isActive }) => navClass(isActive)}>
              <Icon name={item.icon} size={18} />
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto px-3 pt-4 text-xs leading-relaxed text-slate-400 dark:text-slate-500">
          Локально на устройстве.
          <br />
          Без аккаунта и облака.
          <p className="mt-2 text-[10px] uppercase tracking-[0.18em] text-slate-300 dark:text-slate-600">
            by omirbek
          </p>
        </div>
      </aside>

      <main className="md:pl-64">
        <div className="mx-auto w-full max-w-6xl px-4 pb-24 pt-4 md:px-6 md:pb-10 md:pt-8">
          {children}
        </div>
      </main>

      <nav
        className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200/80 bg-white/95 backdrop-blur md:hidden dark:border-slate-800 dark:bg-slate-900/95"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
        aria-label="Основная навигация"
      >
        <div className="flex items-stretch">
          {MOBILE_MAIN.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              aria-label={item.label}
              className={({ isActive }) =>
                `flex flex-1 flex-col items-center gap-1 py-2 text-[10px] font-medium transition-colors ${
                  isActive ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400 dark:text-slate-500'
                }`
              }
            >
              <Icon name={item.icon} size={20} />
              {item.short}
            </NavLink>
          ))}
          <NavLink
            to="/more"
            aria-label="Ещё"
            className={`flex flex-1 flex-col items-center gap-1 py-2 text-[10px] font-medium transition-colors ${
              moreActive ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400 dark:text-slate-500'
            }`}
          >
            <Icon name="grid" size={20} />
            Ещё
          </NavLink>
        </div>
      </nav>
    </div>
  );
}
