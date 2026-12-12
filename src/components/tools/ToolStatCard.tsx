interface ToolStatCardProps {
  label: string;
  value: string | number;
  helper?: string;
  accent?: boolean;
  subtle?: boolean;
}

export function ToolStatCard({
  label,
  value,
  helper,
  accent = false,
  subtle = false,
}: ToolStatCardProps) {
  return (
    <div className="min-w-0 border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-4">
      <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">
        {label}
      </p>
      <p
        className={`mt-1.5 ${
          subtle
            ? 'text-sm font-normal leading-snug break-all sm:text-base'
            : 'font-display text-2xl font-extrabold tabular-nums'
        } ${accent ? 'text-[var(--accent)]' : 'text-[var(--ink-primary)]'}`}
      >
        {value}
      </p>
      {helper ? (
        <p className={`mt-1 text-xs text-[var(--ink-secondary)] ${subtle ? 'break-all' : ''}`}>
          {helper}
        </p>
      ) : null}
    </div>
  );
}
