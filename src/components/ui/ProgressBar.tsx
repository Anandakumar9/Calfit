export function ProgressBar({
  value,
  max,
  label,
  unit = '',
}: {
  value: number;
  max: number;
  label: string;
  unit?: string;
}) {
  const safeMax = max > 0 ? max : 1;
  const pct = Math.min(100, Math.max(0, Math.round((value / safeMax) * 100)));
  const isSlightlyOver = value > safeMax;

  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-2 text-sm">
        <span className="font-medium text-[var(--text)]">{label}</span>
        <span className="tabular-nums text-xs text-[var(--muted)]">
          <strong className="text-[var(--text)] font-semibold">{value.toLocaleString()}</strong> /{' '}
          {max.toLocaleString()} {unit}
          {isSlightlyOver ? ' (above estimate)' : ''}
        </span>
      </div>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={safeMax}
        className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--surface-subtle)]"
      >
        <div
          className={`h-full rounded-full transition-all duration-300 ${
            isSlightlyOver ? 'bg-[var(--amber)]' : 'bg-[var(--primary)]'
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
