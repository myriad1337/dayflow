import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, uid } from '../db/db';
import type { DiaryEntry } from '../types';
import { formatDayHuman, todayISO } from '../lib/date';
import { pickRandomQuestions } from '../lib/questions';
import { PageHeader } from '../components/layout/PageHeader';
import { Button } from '../components/ui/Button';
import { Icon } from '../components/ui/Icon';
import { Segmented } from '../components/ui/Segmented';
import { EmptyState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';
import { inputClass } from '../components/ui/Field';

type Mode = 'questions' | 'free';

export function DiaryPage() {
  const entries = useLiveQuery(() => db.diary.orderBy('createdAt').reverse().toArray(), []) ?? [];
  const [mode, setMode] = useState<Mode>('questions');
  const [questions, setQuestions] = useState<string[]>(() => pickRandomQuestions(3));
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [freeText, setFreeText] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [viewing, setViewing] = useState<DiaryEntry | null>(null);

  function respawn() {
    const answered = questions.some((q) => answers[q]?.trim());
    if (answered && !window.confirm('Ответы ещё не сохранены. Поменять вопросы?')) return;
    setQuestions(pickRandomQuestions(3));
    setAnswers({});
  }

  async function saveQuestions() {
    const list = questions
      .map((q) => ({ question: q, answer: answers[q]?.trim() ?? '' }))
      .filter((a) => a.answer);
    if (list.length === 0) return;
    await db.diary.add({
      id: uid(),
      date: todayISO(),
      mode: 'questions',
      answers: list,
      createdAt: Date.now(),
    });
    setAnswers({});
    setQuestions(pickRandomQuestions(3));
    setMessage('Запись сохранена.');
  }

  async function saveFree() {
    const text = freeText.trim();
    if (!text) return;
    await db.diary.add({
      id: uid(),
      date: todayISO(),
      mode: 'free',
      text,
      answers: [],
      createdAt: Date.now(),
    });
    setFreeText('');
    setMessage('Запись сохранена.');
  }

  async function removeViewing() {
    if (!viewing) return;
    if (!window.confirm('Удалить эту запись?')) return;
    await db.diary.delete(viewing.id);
    setViewing(null);
  }

  const answeredCount = questions.filter((q) => answers[q]?.trim()).length;

  return (
    <div>
      <PageHeader title="Дневник" subtitle="Рефлексия: отвечайте на вопросы или пишите свободно" />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
        <section className="rounded-2xl bg-white p-4 ring-1 ring-slate-200/70 dark:bg-slate-900 dark:ring-slate-800">
          <div className="max-w-xs">
            <Segmented<Mode>
              value={mode}
              onChange={(m) => setMode(m)}
              options={[
                { value: 'questions', label: 'Вопросы' },
                { value: 'free', label: 'Свободно' },
              ]}
            />
          </div>

          {mode === 'questions' ? (
            <div className="mt-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Отвечено {answeredCount} из {questions.length}
                </p>
                <Button size="sm" variant="ghost" onClick={respawn}>
                  <Icon name="repeat" size={14} /> Другие вопросы
                </Button>
              </div>

              <div className="mt-2 space-y-3">
                {questions.map((q, i) => (
                  <label key={q} className="block rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                    <span className="flex items-start gap-2 text-sm font-medium">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-[11px] font-semibold text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-300">
                        {i + 1}
                      </span>
                      {q}
                    </span>
                    <textarea
                      value={answers[q] ?? ''}
                      onChange={(e) => setAnswers((prev) => ({ ...prev, [q]: e.target.value }))}
                      rows={2}
                      placeholder="Ваш ответ…"
                      className={`${inputClass} mt-2`}
                    />
                  </label>
                ))}
              </div>

              <div className="mt-3 flex justify-end">
                <Button onClick={() => void saveQuestions()} disabled={answeredCount === 0}>
                  <Icon name="check" size={15} /> Сохранить запись
                </Button>
              </div>
            </div>
          ) : (
            <div className="mt-4">
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Свободная запись
                </span>
                <textarea
                  value={freeText}
                  onChange={(e) => setFreeText(e.target.value)}
                  rows={10}
                  placeholder="Что на уме? Можно писать без структуры…"
                  className={inputClass}
                />
              </label>
              <div className="mt-3 flex justify-end">
                <Button onClick={() => void saveFree()} disabled={!freeText.trim()}>
                  <Icon name="check" size={15} /> Сохранить запись
                </Button>
              </div>
            </div>
          )}

          {message && (
            <p className="mt-2 text-center text-xs text-emerald-600 dark:text-emerald-400">{message}</p>
          )}
        </section>

        <aside className="rounded-2xl bg-white p-4 ring-1 ring-slate-200/70 dark:bg-slate-900 dark:ring-slate-800">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-sm font-semibold">История</h2>
            <span className="text-xs text-slate-400">{entries.length}</span>
          </div>

          {entries.length > 0 ? (
            <div className="scrollbar-thin max-h-[60vh] space-y-1.5 overflow-y-auto pr-0.5">
              {entries.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => setViewing(entry)}
                  className="w-full rounded-xl bg-slate-50 p-2.5 text-left ring-1 ring-transparent transition-colors hover:ring-slate-200 dark:bg-slate-800/60 dark:hover:ring-slate-700"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      {formatDayHuman(entry.date)}
                    </span>
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-medium ${
                        entry.mode === 'questions'
                          ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-300'
                          : 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-300'
                      }`}
                    >
                      {entry.mode === 'questions' ? `${entry.answers.length} вопр.` : 'Свободно'}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs leading-snug text-slate-500 dark:text-slate-400">
                    {entry.text ?? entry.answers.map((a) => a.answer).join(' · ')}
                  </p>
                </button>
              ))}
            </div>
          ) : (
            <EmptyState
              icon="book"
              title="Записей пока нет"
              description="Первая запись появится здесь после сохранения."
            />
          )}
        </aside>
      </div>

      <Modal
        open={viewing !== null}
        onClose={() => setViewing(null)}
        title={viewing ? formatDayHuman(viewing.date) : ''}
      >
        {viewing?.mode === 'questions' ? (
          <div className="space-y-3">
            {viewing.answers.map((a, i) => (
              <div key={i}>
                <p className="text-xs font-medium text-indigo-500 dark:text-indigo-400">{a.question}</p>
                <p className="mt-0.5 whitespace-pre-wrap text-sm leading-relaxed">{a.answer}</p>
              </div>
            ))}
          </div>
        ) : (
          <p className="whitespace-pre-wrap text-sm leading-relaxed">{viewing?.text}</p>
        )}
        <div className="mt-4 flex justify-end">
          <Button variant="ghost" className="text-rose-500 hover:text-rose-600" onClick={() => void removeViewing()}>
            <Icon name="trash" size={15} /> Удалить
          </Button>
        </div>
      </Modal>
    </div>
  );
}
