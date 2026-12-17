import { useEffect, useState } from 'react';
import { Button } from './ui/Button';
import { Icon, type IconName } from './ui/Icon';

const STORAGE_KEY = 'dayflow-onboarded';
const EVENT = 'dayflow:onboarding';

const SLIDES: { icon: IconName; title: string; text: string }[] = [
  {
    icon: 'sun',
    title: 'Планируйте день',
    text: 'Задачи с приоритетом, оценкой времени и дедлайном живут в одном списке. Добавляйте их на бегу — всё сохраняется на устройстве.',
  },
  {
    icon: 'calendar',
    title: 'Собирайте тайм-блоки',
    text: 'Перетаскивайте задачи на таймлайн, растягивайте блоки или жмите «Разложить автоматически» — день соберётся сам.',
  },
  {
    icon: 'timer',
    title: 'Работайте в фокусе',
    text: 'Помодоро или секундомер привяжут время к задаче, а статистика покажет план и факт, серию дней и где прошло время.',
  },
];

export function Onboarding() {
  const [visible, setVisible] = useState(() => {
    try {
      return !localStorage.getItem(STORAGE_KEY);
    } catch {
      return false;
    }
  });
  const [step, setStep] = useState(0);

  useEffect(() => {
    const show = () => {
      setStep(0);
      setVisible(true);
    };
    window.addEventListener(EVENT, show);
    return () => window.removeEventListener(EVENT, show);
  }, []);

  if (!visible) return null;

  const slide = SLIDES[step];
  const last = step === SLIDES.length - 1;

  const finish = () => {
    try {
      localStorage.setItem(STORAGE_KEY, '1');
    } catch {
      /* ignore */
    }
    setVisible(false);
  };

  return (
    <div className="fixed inset-0 z-[60] flex flex-col bg-white px-6 pb-[calc(2rem+env(safe-area-inset-bottom))] pt-[calc(2rem+env(safe-area-inset-top))] dark:bg-slate-950">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={finish}
          className="rounded-lg px-3 py-1.5 text-sm text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-300"
        >
          Пропустить
        </button>
      </div>

      <div className="mx-auto flex w-full max-w-sm flex-1 flex-col items-center justify-center text-center">
        <span className="flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-lg shadow-indigo-500/25">
          <Icon name={slide.icon} size={38} strokeWidth={1.6} />
        </span>
        <h1 className="mt-6 text-2xl font-bold tracking-tight">{slide.title}</h1>
        <p className="mt-2 min-h-24 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
          {slide.text}
        </p>

        <div className="mt-6 flex gap-1.5">
          {SLIDES.map((_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Шаг ${i + 1}`}
              onClick={() => setStep(i)}
              className={`h-1.5 rounded-full transition-all ${
                i === step ? 'w-6 bg-indigo-500' : 'w-1.5 bg-slate-300 dark:bg-slate-700'
              }`}
            />
          ))}
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-sm gap-2">
        {step > 0 && (
          <Button variant="secondary" className="flex-1" onClick={() => setStep(step - 1)}>
            Назад
          </Button>
        )}
        <Button
          className="flex-[2]"
          onClick={() => (last ? finish() : setStep(step + 1))}
        >
          {last ? 'Начать' : 'Далее'}
          {!last && <Icon name="arrow-right" size={16} />}
        </Button>
      </div>
    </div>
  );
}

export function restartOnboarding(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new Event(EVENT));
}
