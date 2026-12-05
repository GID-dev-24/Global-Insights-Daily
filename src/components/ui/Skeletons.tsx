import type { ReactNode } from 'react';

export function SkeletonBox({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`gid-skeleton rounded-[2px] ${className}`.trim()}
    />
  );
}

export function SkeletonRegion({
  label,
  children,
  className = '',
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-live="polite"
      aria-label={label}
      className={className}
    >
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}

export function ArticleCardSkeleton({ showExcerpt = true }: { showExcerpt?: boolean }) {
  return (
    <div className="flex flex-col" aria-hidden="true">
      <SkeletonBox className="aspect-[16/10] w-full" />
      <div className="mt-3 flex flex-col gap-2">
        <div className="flex items-center gap-3">
          <SkeletonBox className="h-3 w-24" />
          <SkeletonBox className="h-3 w-20" />
        </div>
        <SkeletonBox className="h-5 w-11/12" />
        <SkeletonBox className="h-5 w-3/4" />
        {showExcerpt ? (
          <div className="mt-1 space-y-1.5">
            <SkeletonBox className="h-3.5 w-full" />
            <SkeletonBox className="h-3.5 w-5/6" />
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function SidebarWidgetSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div
      aria-hidden="true"
      className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4"
    >
      <SkeletonBox className="mb-4 h-5 w-36" />
      <div className="space-y-3.5">
        {Array.from({ length: rows }).map((_, idx) => (
          <div key={idx} className="flex items-start gap-3">
            <SkeletonBox className="h-6 w-6 shrink-0 rounded-full" />
            <SkeletonBox className="h-[58px] w-[82px] shrink-0" />
            <div className="flex-1 space-y-1.5">
              <SkeletonBox className="h-3.5 w-full" />
              <SkeletonBox className="h-3.5 w-4/5" />
              <SkeletonBox className="h-3 w-16" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function RelatedArticlesSkeleton() {
  return (
    <SkeletonRegion
      label="Loading related articles"
      className="mt-8 border-t border-[var(--border-hairline)] pt-6"
    >
      <SkeletonBox className="mb-4 h-6 w-40" />
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <ArticleCardSkeleton showExcerpt={false} />
        <ArticleCardSkeleton showExcerpt={false} />
        <ArticleCardSkeleton showExcerpt={false} />
        <ArticleCardSkeleton showExcerpt={false} />
      </div>
    </SkeletonRegion>
  );
}

export function CoverageDigestSkeleton() {
  return (
    <SkeletonRegion label="Loading additional category coverage" className="editorial-container mt-8">
      <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
        <SkeletonBox className="mb-4 h-6 w-48" />
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="space-y-3">
              <SkeletonBox className="h-4 w-28" />
              <SkeletonBox className="aspect-[16/10] w-full" />
              <SkeletonBox className="h-4 w-11/12" />
              <SkeletonBox className="h-3.5 w-4/5" />
            </div>
          ))}
        </div>
      </div>
    </SkeletonRegion>
  );
}

export function ArchiveSkeleton({
  variant = 'category',
}: {
  variant?: 'category' | 'author' | 'tag' | 'search';
}) {
  return (
    <SkeletonRegion
      label={
        variant === 'author'
          ? 'Loading author profile and articles'
          : variant === 'search'
            ? 'Loading search results'
            : variant === 'tag'
              ? 'Loading topic archive'
              : 'Loading category archive'
      }
      className="grid grid-cols-1 gap-6 lg:grid-cols-12"
    >
      <div className="space-y-6 lg:col-span-8">
        <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:p-6">
          <div className="mb-3 flex items-center gap-2">
            <SkeletonBox className="h-3 w-12" />
            <SkeletonBox className="h-3 w-24" />
          </div>

          {variant === 'author' ? (
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <SkeletonBox className="h-20 w-20 shrink-0 rounded-full" />
              <div className="flex-1 space-y-2.5">
                <SkeletonBox className="h-3.5 w-36" />
                <SkeletonBox className="h-7 w-52" />
                <SkeletonBox className="h-4 w-full" />
                <SkeletonBox className="h-4 w-4/5" />
              </div>
            </div>
          ) : variant === 'search' ? (
            <div className="space-y-3">
              <SkeletonBox className="h-7 w-56" />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                <SkeletonBox className="h-10 sm:col-span-6" />
                <SkeletonBox className="h-10 sm:col-span-4" />
                <SkeletonBox className="h-10 sm:col-span-2" />
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <SkeletonBox className="h-8 w-52" />
                <SkeletonBox className="h-6 w-24" />
              </div>
              <SkeletonBox className="h-4 w-full" />
              <SkeletonBox className="h-4 w-3/4" />
            </div>
          )}
        </div>

        <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <ArticleCardSkeleton />
            <ArticleCardSkeleton />
            <ArticleCardSkeleton />
            <ArticleCardSkeleton />
          </div>
        </div>
      </div>

      <div className="space-y-6 lg:col-span-4">
        <SidebarWidgetSkeleton rows={5} />
        <SidebarWidgetSkeleton rows={4} />
      </div>
    </SkeletonRegion>
  );
}

export function ArticleDetailSkeleton() {
  return (
    <SkeletonRegion label="Loading article details" className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:p-8 lg:col-span-8">
        <div className="mb-4 flex items-center gap-2">
          <SkeletonBox className="h-3 w-12" />
          <SkeletonBox className="h-3 w-20" />
          <SkeletonBox className="h-3 w-28" />
        </div>
        <div className="mb-4 flex items-center gap-2">
          <SkeletonBox className="h-5 w-24" />
          <SkeletonBox className="h-5 w-28" />
        </div>
        <div className="space-y-2.5">
          <SkeletonBox className="h-8 w-full" />
          <SkeletonBox className="h-8 w-4/5" />
        </div>
        <div className="mt-3 space-y-2">
          <SkeletonBox className="h-4 w-full" />
          <SkeletonBox className="h-4 w-5/6" />
        </div>
        <div className="my-4 flex items-center gap-4 border-y border-[var(--border-hairline)] py-3">
          <SkeletonBox className="h-4 w-28" />
          <SkeletonBox className="h-4 w-28" />
          <SkeletonBox className="h-4 w-20" />
        </div>
        <SkeletonBox className="my-6 aspect-[16/10] w-full" />
        <div className="space-y-3">
          <SkeletonBox className="h-4 w-full" />
          <SkeletonBox className="h-4 w-full" />
          <SkeletonBox className="h-4 w-11/12" />
          <SkeletonBox className="h-4 w-4/5" />
        </div>
      </div>

      <div className="space-y-6 lg:col-span-4">
        <SidebarWidgetSkeleton rows={5} />
        <SidebarWidgetSkeleton rows={4} />
      </div>
    </SkeletonRegion>
  );
}

export function HomePageSkeleton() {
  return (
    <SkeletonRegion label="Loading Global Insights Daily homepage" className="editorial-container py-4">
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-12">
        <div className="col-span-2 sm:col-span-1 lg:col-span-6">
          <SkeletonBox className="h-[260px] w-full sm:h-[320px] lg:h-[456px]" />
        </div>
        <div className="col-span-2 flex flex-col gap-2 sm:col-span-1 lg:col-span-6">
          <SkeletonBox className="h-[200px] w-full sm:h-[156px] lg:h-[224px]" />
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <SkeletonBox className="h-[220px] w-full sm:h-[164px] lg:h-[224px]" />
            <SkeletonBox className="h-[220px] w-full sm:h-[164px] lg:h-[224px]" />
          </div>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
            <SkeletonBox className="mb-4 h-6 w-40" />
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <ArticleCardSkeleton />
              <ArticleCardSkeleton />
            </div>
          </div>
        </div>
        <div className="space-y-6 lg:col-span-4">
          <SidebarWidgetSkeleton rows={5} />
        </div>
      </div>
    </SkeletonRegion>
  );
}

export function RouteShellSkeleton({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-page)]">
      <div className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] py-5" aria-hidden="true">
        <div className="editorial-container flex flex-col items-center justify-center gap-2">
          <SkeletonBox className="h-8 w-64" />
          <SkeletonBox className="h-3 w-48" />
        </div>
      </div>
      <main id="main-content" className="flex-1 py-6">
        <div className="editorial-container">{children}</div>
      </main>
    </div>
  );
}
