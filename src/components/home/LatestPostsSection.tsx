'use client';

import { useState } from 'react';
import { FeatureArticleCard } from '@/components/articles/ArticleCard';
import { SectionHeading } from '@/components/ui/SectionHeading';
import type { ArticleSummary } from '@/types/editorial';

interface LatestPostsSectionProps {
  articles: ArticleSummary[];
  initialCount?: number;
  step?: number;
}

export function LatestPostsSection({
  articles,
  initialCount = 4,
  step = 4,
}: LatestPostsSectionProps) {
  const [visibleCount, setVisibleCount] = useState(initialCount);

  const visible = articles.slice(0, visibleCount);
  const hasMore = visibleCount < articles.length;

  return (
    <section className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5">
      <SectionHeading title="Latest Posts" />
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {visible.map((article, idx) => (
          <FeatureArticleCard
            key={article.id}
            article={article}
            eager={idx === 0}
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 320px"
          />
        ))}
      </div>

      {hasMore ? (
        <div className="mt-6 border-t border-[var(--border-hairline)] pt-4">
          <button
            type="button"
            onClick={() => setVisibleCount((prev) => Math.min(prev + step, articles.length))}
            className="w-full rounded-[2px] border border-[var(--border-strong)] bg-[var(--bg-subtle)] py-2.5 text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)] transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent)] hover:text-white"
          >
            Load More ({articles.length - visibleCount} remaining)
          </button>
        </div>
      ) : null}
    </section>
  );
}
