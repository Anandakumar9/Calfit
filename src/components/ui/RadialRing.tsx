export function RadialRing({
  label,
  value,
  max,
  unit,
  tone = 'primary',
}: {
  label: string;
  value: number;
  max: number;
  unit: string;
  tone?: 'primary' | 'amber';
}) {
  const safeMax = Math.max(1, max);
  const pct = Math.min(1, Math.max(0, value / safeMax));
  const over = value > safeMax * 1.1;
  const r = 34;
  const circumference = 2 * Math.PI * r;
  const offset = circumference * (1 - pct);
  const strokeColor =
    over || tone === 'amber' ? 'var(--amber)' : 'var(--primary)';

  return (
    <div
      className="flex flex-col items-center text-center gap-1.5"
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={safeMax}
      aria-valuenow={Math.round(value * 10) / 10}
    >
      <div className="relative h-20 w-20">
        <svg viewBox="0 0 84 84" className="h-full w-full -rotate-90" aria-hidden="true">
          <circle
            cx="42"
            cy="42"
            r={r}
            fill="none"
            stroke="var(--border)"
            strokeWidth="6.5"
          />
          <circle
            cx="42"
            cy="42"
            r={r}
            fill="none"
            stroke={strokeColor}
            strokeWidth="6.5"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="transition-all duration-300"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-sm font-bold tabular-nums leading-none">
            {Math.round(value * 10) / 10}
          </span>
          <span className="text-[10px] text-[var(--muted)] tabular-nums mt-0.5">
            /{Math.round(safeMax)} {unit}
          </span>
        </div>
      </div>
      <span className="text-xs font-medium text-[var(--text)]">{label}</span>
    </div>
  );
}
