import Link from 'next/link';
import type { PaginationMeta } from '@/lib/wordpress/types';

interface PaginationNavProps {
  pagination: PaginationMeta;
  basePath: string;
  queryParams?: Record<string, string | undefined>;
  itemLabel?: string;
}

function buildPageHref(
  basePath: string,
  pageNumber: number,
  queryParams?: Record<string, string | undefined>,
): string {
  const params = new URLSearchParams();
  if (queryParams) {
    for (const [key, value] of Object.entries(queryParams)) {
      if (value !== undefined && value !== '') {
        params.set(key, value);
      }
    }
  }
  if (pageNumber > 1) {
    params.set('page', String(pageNumber));
  } else {
    params.delete('page');
  }
  const qs = params.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}

export function PaginationNav({
  pagination,
  basePath,
  queryParams,
  itemLabel = 'articles',
}: PaginationNavProps) {
  if (pagination.totalPages <= 1) {
    return null;
  }

  return (
    <nav
      aria-label="Archive pagination"
      className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-hairline)] pt-4 text-xs"
    >
      <p className="font-medium text-[var(--ink-secondary)] tabular-nums">
        Page {pagination.page} of {pagination.totalPages} ({pagination.total} {itemLabel})
      </p>

      <div className="flex items-center gap-2">
        {pagination.hasPreviousPage && pagination.previousPage !== null ? (
          <Link
            href={buildPageHref(basePath, pagination.previousPage, queryParams)}
            rel="prev"
            className="rounded-[2px] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 font-semibold text-[var(--ink-primary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
          >
            &laquo; Previous
          </Link>
        ) : (
          <span
            aria-disabled="true"
            className="rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-1.5 font-semibold text-[var(--ink-muted)]"
          >
            &laquo; Previous
          </span>
        )}

        {pagination.hasNextPage && pagination.nextPage !== null ? (
          <Link
            href={buildPageHref(basePath, pagination.nextPage, queryParams)}
            rel="next"
            className="rounded-[2px] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 font-semibold text-[var(--ink-primary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
          >
            Next &raquo;
          </Link>
        ) : (
          <span
            aria-disabled="true"
            className="rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-1.5 font-semibold text-[var(--ink-muted)]"
          >
            Next &raquo;
          </span>
        )}
      </div>
    </nav>
  );
}
