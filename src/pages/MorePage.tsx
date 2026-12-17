import { NavLink } from 'react-router-dom';
import { PageHeader } from '../components/layout/PageHeader';
import { Icon, type IconName } from '../components/ui/Icon';

const ITEMS: { to: string; title: string; description: string; icon: IconName }[] = [
  {
    to: '/stats',
    title: 'Статистика',
    description: 'План и факт, фокус, выполнение задач',
    icon: 'chart',
  },
  {
    to: '/weekly',
    title: 'Итоги недели',
    description: 'Сравнение недель, графики и выводы',
    icon: 'target',
  },
  {
    to: '/records',
    title: 'Рекорды',
    description: 'Личные рекорды по сферам',
    icon: 'trophy',
  },
  {
    to: '/ent',
    title: 'ЕНТ',
    description: 'Обратный отсчёт и результаты пробников',
    icon: 'cap',
  },
  {
    to: '/settings',
    title: 'Настройки',
    description: 'Рабочий день, тема, данные, установка',
    icon: 'gear',
  },
];

export function MorePage() {
  return (
    <div>
      <PageHeader title="Ещё" subtitle="Остальные разделы DayFlow" />

      <div className="grid gap-2 sm:grid-cols-2">
        {ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className="flex items-center gap-3 rounded-2xl bg-white p-4 ring-1 ring-slate-200/70 transition-shadow hover:shadow-md dark:bg-slate-900 dark:ring-slate-800"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400">
              <Icon name={item.icon} size={20} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">{item.title}</p>
              <p className="truncate text-xs text-slate-400 dark:text-slate-500">{item.description}</p>
            </div>
            <Icon name="chevron-right" size={16} className="shrink-0 text-slate-300 dark:text-slate-600" />
          </NavLink>
        ))}
      </div>

      <p className="mt-10 text-center text-[11px] tracking-wide text-slate-400 dark:text-slate-600">
        DayFlow · by omirbek
      </p>
    </div>
  );
}
