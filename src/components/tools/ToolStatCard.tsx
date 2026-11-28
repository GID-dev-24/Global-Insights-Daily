interface ToolStatCardProps {
  label: string;
  value: string | number;
  helper?: string;
  accent?: boolean;
}

export function ToolStatCard({
  label,
  value,
  helper,
  accent = false,
}: ToolStatCardProps) {
  return (
    <div className="border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-4">
      <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">
        {label}
      </p>
      <p
        className={`mt-1.5 font-display text-2xl font-extrabold tabular-nums ${
          accent ? 'text-[var(--accent)]' : 'text-[var(--ink-primary)]'
        }`}
      >
        {value}
      </p>
      {helper ? (
        <p className="mt-1 text-xs text-[var(--ink-secondary)]">{helper}</p>
      ) : null}
    </div>
  );
}
