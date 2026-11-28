'use client';

import { useState } from 'react';
import { OverlayArticleCard } from '@/components/articles/ArticleCard';
import { ChevronLeftIcon, ChevronRightIcon } from '@/components/ui/icons';
import { SectionHeading } from '@/components/ui/SectionHeading';
import type { ArticleSummary } from '@/types/editorial';

interface SportsCarouselWidgetProps {
  title?: string;
  href?: string;
  articles: ArticleSummary[];
}

export function SportsCarouselWidget({
  title = 'Sports',
  href = '/category/sports',
  articles,
}: SportsCarouselWidgetProps) {
  const [index, setIndex] = useState(0);

  if (articles.length === 0) return null;
  const current = articles[index % articles.length];

  const handlePrev = () => setIndex((prev) => (prev - 1 + articles.length) % articles.length);
  const handleNext = () => setIndex((prev) => (prev + 1) % articles.length);

  return (
    <aside className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5">
      <SectionHeading
        title={title}
        href={href}
        showIcon={false}
        actionSlot={
          <div className="flex items-center gap-1" role="group" aria-label="Sports carousel controls">
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous sports story"
              className="flex h-6 w-6 items-center justify-center rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--ink-secondary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              <ChevronLeftIcon className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Next sports story"
              className="flex h-6 w-6 items-center justify-center rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--ink-secondary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              <ChevronRightIcon className="h-3.5 w-3.5" />
            </button>
          </div>
        }
      />

      <OverlayArticleCard
        article={current}
        heightClass="h-[250px]"
        titleClass="text-[17px] leading-snug"
        sizes="(max-width: 1024px) 100vw, 350px"
      />

      <div className="mt-3 flex items-center justify-between text-xs text-[var(--ink-muted)]">
        <span className="tabular-nums">
          Story {index + 1} of {articles.length}
        </span>
        <div className="flex gap-1.5">
          {articles.map((item, i) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`Show sports story ${i + 1}`}
              aria-current={i === index ? 'true' : undefined}
              className={`h-2 w-2 rounded-full transition-colors ${
                i === index ? 'bg-[var(--accent)]' : 'bg-[var(--border-strong)] hover:bg-[var(--ink-muted)]'
              }`}
            />
          ))}
        </div>
      </div>
    </aside>
  );
}
