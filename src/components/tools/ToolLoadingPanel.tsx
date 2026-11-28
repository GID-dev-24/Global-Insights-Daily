interface ToolLoadingPanelProps {
  message: string;
  progress?: number;
}

export function ToolLoadingPanel({ message, progress }: ToolLoadingPanelProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-5"
    >
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className="h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-[var(--accent)] border-t-transparent"
        />
        <p className="text-sm font-semibold text-[var(--ink-primary)]">{message}</p>
        {typeof progress === 'number' ? (
          <span className="ml-auto text-xs font-bold text-[var(--accent)] tabular-nums">
            {progress}%
          </span>
        ) : null}
      </div>

      {typeof progress === 'number' ? (
        <div
          className="mt-3 h-2 w-full overflow-hidden rounded-[2px] bg-[var(--border-hairline)]"
          role="progressbar"
          aria-valuenow={progress}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="h-full bg-[var(--accent)] transition-[width] duration-150"
            style={{ width: `${progress}%` }}
          />
        </div>
      ) : null}
    </div>
  );
}
