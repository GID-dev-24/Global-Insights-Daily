'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  CompactHorizontalCard,
  FeatureArticleCard,
  OverlayArticleCard,
} from '@/components/articles/ArticleCard';
import { ChevronRightIcon } from '@/components/ui/icons';
import { SectionHeading } from '@/components/ui/SectionHeading';
import type { ArticleSummary, CategoryWithCount } from '@/types/editorial';

export interface CategoryDigestItem {
  category: CategoryWithCount;
  articles: ArticleSummary[];
}

export function CategoryDigestInteractive({ items }: { items: CategoryDigestItem[] }) {
  const populatedItems = items.filter((item) => item.articles.length > 0);
  const [selectedSlug, setSelectedSlug] = useState<string>('all');

  if (populatedItems.length === 0) return null;

  const activeItem =
    selectedSlug === 'all'
      ? null
      : populatedItems.find((item) => item.category.slug === selectedSlug) ?? null;

  const sectionHref = activeItem ? `/category/${activeItem.category.slug}` : '/search';

  return (
    <section className="editorial-container mt-8" aria-label="Additional magazine sections">
      <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5">
        <SectionHeading title="Across the Desk — More Sections" href={sectionHref} />

        <div
          role="tablist"
          aria-label="Filter sections across the desk"
          className="mb-5 flex flex-wrap items-center gap-2 border-b border-[var(--border-hairline)] pb-4"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedSlug === 'all'}
            onClick={() => setSelectedSlug('all')}
            className={`rounded-[2px] border px-3 py-1.5 text-xs font-bold uppercase tracking-wider transition-colors ${
              selectedSlug === 'all'
                ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                : 'border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--ink-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)]'
            }`}
          >
            All Sections
          </button>

          {populatedItems.map(({ category }) => {
            const isActive = selectedSlug === category.slug;
            return (
              <button
                key={category.slug}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setSelectedSlug(category.slug)}
                className={`inline-flex items-center gap-1.5 rounded-[2px] border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  isActive
                    ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--ink-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)]'
                }`}
              >
                <span>{category.name}</span>
                <span
                  className={`rounded-[2px] px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : 'bg-[var(--bg-surface)] text-[var(--ink-muted)]'
                  }`}
                >
                  {category.articleCount}
                </span>
              </button>
            );
          })}
        </div>

        {activeItem ? (
          <div role="tabpanel" aria-label={`${activeItem.category.name} highlights`}>
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="lg:col-span-6">
                <OverlayArticleCard
                  article={activeItem.articles[0]}
                  heightClass="h-[260px] sm:h-[320px]"
                  titleClass="text-lg sm:text-xl leading-snug"
                  showExcerpt
                  sizes="(max-width: 1024px) 100vw, 580px"
                />
              </div>

              <div className="flex flex-col justify-between gap-4 lg:col-span-6">
                {activeItem.articles.length > 1 ? (
                  <div className="space-y-4">
                    {activeItem.articles.slice(1, 4).map((item) => (
                      <CompactHorizontalCard key={item.id} article={item} />
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-[var(--ink-secondary)]">
                    {activeItem.category.description}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-hairline)] pt-3.5">
                  <p className="text-xs text-[var(--ink-muted)] line-clamp-1">
                    {activeItem.category.description}
                  </p>
                  <Link
                    href={`/category/${activeItem.category.slug}`}
                    className="inline-flex shrink-0 items-center gap-1 rounded-[2px] bg-[var(--accent)] px-3.5 py-2 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-[var(--accent-hover)]"
                  >
                    <span>Explore {activeItem.category.name}</span>
                    <ChevronRightIcon className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {populatedItems.map(({ category, articles }) => {
              const [lead, ...others] = articles;
              return (
                <div
                  key={category.slug}
                  className="group flex flex-col border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/40 p-3.5 transition-colors hover:border-[var(--accent)]"
                >
                  <div className="mb-3 flex items-center justify-between border-b border-[var(--border-hairline)] pb-2">
                    <Link
                      href={`/category/${category.slug}`}
                      className="font-display text-sm font-bold uppercase tracking-wide text-[var(--accent)] hover:underline"
                    >
                      {category.name}
                    </Link>
                    <button
                      type="button"
                      onClick={() => setSelectedSlug(category.slug)}
                      className="rounded-[2px] bg-[var(--bg-surface)] px-2 py-0.5 text-[11px] font-semibold text-[var(--ink-secondary)] ring-1 ring-[var(--border-hairline)] transition-colors hover:text-[var(--accent)] tabular-nums"
                      aria-label={`Spotlight ${category.name}`}
                    >
                      {category.articleCount} articles
                    </button>
                  </div>

                  <FeatureArticleCard
                    article={lead}
                    showExcerpt={false}
                    sizes="(max-width: 640px) 100vw, 270px"
                  />

                  {others.length > 0 ? (
                    <ul className="mt-3 space-y-2 border-t border-[var(--border-hairline)] pt-2.5">
                      {others.slice(0, 2).map((item) => (
                        <li key={item.id}>
                          <Link
                            href={`/${item.slug}`}
                            className="block text-xs font-medium leading-snug text-[var(--ink-secondary)] transition-colors hover:text-[var(--accent)] line-clamp-2"
                          >
                            &rsaquo; {item.title}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ) : null}

                  <div className="mt-auto pt-3">
                    <Link
                      href={`/category/${category.slug}`}
                      className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[var(--ink-primary)] transition-colors hover:text-[var(--accent)]"
                    >
                      <span>View {category.name}</span>
                      <ChevronRightIcon className="h-3 w-3" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
