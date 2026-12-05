'use client';

import { useState } from 'react';
import { FeatureArticleCard, SplitFeatureCard } from '@/components/articles/ArticleCard';
import type { ArticleSummary } from '@/types/editorial';

interface CategoryArchiveClientProps {
  articles: ArticleSummary[];
  categoryName: string;
  totalArticles?: number;
  initialSort?: 'newest' | 'oldest';
}

export function CategoryArchiveClient({
  articles,
  categoryName,
  totalArticles,
  initialSort = 'newest',
}: CategoryArchiveClientProps) {
  const [sort, setSort] = useState<'newest' | 'oldest'>(initialSort);
  const [visibleCount, setVisibleCount] = useState(11);

  if (articles.length === 0) {
    return (
      <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8 text-center">
        <h2 className="font-display text-lg font-bold text-[var(--ink-primary)]">
          No articles in {categoryName} yet
        </h2>
        <p className="mt-2 text-sm text-[var(--ink-secondary)]">
          Our editorial team has not published stories in this section yet. Browse other sections from the sidebar.
        </p>
      </div>
    );
  }

  const ordered =
    sort === 'oldest'
      ? [...articles].sort(
          (a, b) => new Date(a.publishedAt).getTime() - new Date(b.publishedAt).getTime(),
        )
      : [...articles].sort(
          (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime(),
        );

  const [lead, ...rest] = ordered;
  const visibleRest = rest.slice(0, visibleCount);
  const hasMore = visibleCount < rest.length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-3">
        <p className="text-xs font-medium text-[var(--ink-secondary)] tabular-nums">
          Showing {Math.min(1 + visibleRest.length, ordered.length)} of {totalArticles ?? ordered.length}{' '}
          {(totalArticles ?? ordered.length) === 1 ? 'article' : 'articles'}
        </p>
        <div className="flex items-center gap-2">
          <label
            htmlFor="category-sort"
            className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]"
          >
            Sort by:
          </label>
          <select
            id="category-sort"
            value={sort}
            onChange={(e) => {
              setSort(e.target.value === 'oldest' ? 'oldest' : 'newest');
              setVisibleCount(6);
            }}
            className="rounded-[2px] border border-[var(--border-strong)] bg-white px-2.5 py-1.5 text-xs font-semibold text-[var(--ink-primary)]"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
          </select>
        </div>
      </div>

      <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5">
        <SplitFeatureCard article={lead} priority />
      </div>

      {visibleRest.length > 0 ? (
        <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            {visibleRest.map((article, idx) => (
              <FeatureArticleCard
                key={article.id}
                article={article}
                eager={idx < 2 || article.coverImage.url === lead.coverImage.url}
                sizes="(max-width: 640px) 100vw, 360px"
              />
            ))}
          </div>

          {hasMore ? (
            <div className="mt-6 border-t border-[var(--border-hairline)] pt-4">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + 6)}
                className="w-full rounded-[2px] border border-[var(--border-strong)] bg-[var(--bg-subtle)] py-2.5 text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)] transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent)] hover:text-white"
              >
                Load More ({rest.length - visibleCount} remaining)
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
