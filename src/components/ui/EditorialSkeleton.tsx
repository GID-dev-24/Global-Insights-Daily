export function EditorialSkeleton({ label = 'Loading content…' }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="grid grid-cols-1 gap-6 lg:grid-cols-12"
    >
      <div className="space-y-6 lg:col-span-8">
        <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-8">
          <div className="h-4 w-40 animate-pulse rounded-[2px] bg-[var(--bg-subtle)]" />
          <div className="mt-4 h-8 w-3/4 animate-pulse rounded-[2px] bg-[var(--bg-subtle)]" />
          <div className="mt-4 h-4 w-full animate-pulse rounded-[2px] bg-[var(--bg-subtle)]" />
          <p className="sr-only">{label}</p>
        </div>
      </div>
      <div className="lg:col-span-4">
        <div className="h-64 animate-pulse border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5" />
      </div>
    </div>
  );
}
