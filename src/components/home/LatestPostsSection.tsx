'use client';

import { useState } from 'react';
import { FeatureArticleCard } from '@/components/articles/ArticleCard';
import { SectionHeading } from '@/components/ui/SectionHeading';
import type { HomepageTeaserItem } from '@/lib/content/homepage-teasers';
import type { ArticleSummary } from '@/types/editorial';

interface LatestPostsSectionProps {
  articles?: ArticleSummary[];
  items?: HomepageTeaserItem[];
  initialCount?: number;
  step?: number;
}

export function LatestPostsSection({
  articles = [],
  items,
  initialCount = 4,
  step = 8,
}: LatestPostsSectionProps) {
  const normalizedItems: HomepageTeaserItem[] =
    items && items.length > 0
      ? items
      : articles.map((article) => ({
          article,
          categoryKey: `cat:${article.category.slug}`,
          categoryName: article.category.name,
          categoryHrefSlug: article.category.slug,
          matchedLevel: 'category',
        }));

  const [visibleCount, setVisibleCount] = useState(initialCount);

  if (normalizedItems.length === 0) {
    return null;
  }

  const visible = normalizedItems.slice(0, visibleCount);
  const hasMore = visibleCount < normalizedItems.length;

  return (
    <section
      aria-label="Latest articles across categories"
      className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5"
    >
      <SectionHeading title="Latest Posts" />
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {visible.map((item) => (
          <FeatureArticleCard
            key={item.article.id}
            article={item.article}
            badgeName={item.categoryName}
            badgeSlug={item.categoryHrefSlug}
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 320px"
          />
        ))}
      </div>

      {hasMore ? (
        <div className="mt-6 border-t border-[var(--border-hairline)] pt-4">
          <button
            type="button"
            onClick={() => setVisibleCount((prev) => Math.min(prev + step, normalizedItems.length))}
            className="w-full rounded-[2px] border border-[var(--border-strong)] bg-[var(--bg-subtle)] py-2.5 text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)] transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent)] hover:text-white"
          >
            Load More ({normalizedItems.length - visibleCount} remaining)
          </button>
        </div>
      ) : null}
    </section>
  );
}
