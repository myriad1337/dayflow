export function ProgressBar({
  value,
  className = '',
  barClassName = 'bg-indigo-500',
}: {
  value: number; // 0..1
  className?: string;
  barClassName?: string;
}) {
  const pct = Math.max(0, Math.min(1, value)) * 100;
  return (
    <div className={`h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800 ${className}`}>
      <div
        className={`h-full rounded-full transition-all ${barClassName}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}
