import { Suspense } from 'react';
import Link from 'next/link';
import { BreakingTicker } from '@/components/home/BreakingTicker';
import { DesktopNav } from '@/components/layout/DesktopNav';
import { MobileNavControls } from '@/components/layout/MobileNavDrawer';
import { HeaderSearchForm } from '@/components/search/HeaderSearchForm';
import { buildPrimaryNavItems } from '@/config/navigation';
import { getArticles, getBreakingNews, getCategories, getSiteSettings } from '@/lib/content/repository';
import { formatMastheadDate } from '@/lib/utils/editorial';
import { isWordPressConfigured } from '@/lib/wordpress/client';
import { deferBuildToRequestWhenWordPressConfigured } from '@/lib/wordpress/runtime';

function SiteHeaderFallback() {
  return (
    <header className="bg-[var(--bg-surface)]">
      <div className="h-9 bg-[var(--bg-dark)]" aria-hidden="true" />
      <div className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]">
        <div className="editorial-container py-4 lg:py-7">
          <div className="flex flex-col items-center justify-center text-center">
            <Link
              href="/"
              translate="no"
              className="font-display text-[28px] lg:text-[36px] font-extrabold leading-none tracking-tight text-[var(--ink-primary)]"
            >
              <span className="text-[var(--accent)]">Global Insights</span>{' '}
              <span>Daily</span>
            </Link>
          </div>
        </div>
      </div>
      <div className="hidden lg:block bg-[var(--bg-surface)] pt-2" aria-hidden="true">
        <div className="editorial-container">
          <div className="h-12 bg-[var(--bg-dark)]" />
          <div className="h-10 border-x border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)]" />
        </div>
      </div>
    </header>
  );
}

async function SiteHeaderContent() {
  await deferBuildToRequestWhenWordPressConfigured();
  const [breakingNews, categories, allArticles, settings] = await Promise.all([
    getBreakingNews(6),
    getCategories(),
    getArticles(),
    getSiteSettings(),
  ]);

  const dateLabel = formatMastheadDate(
    isWordPressConfigured() ? new Date() : new Date('2026-11-28T12:00:00Z'),
  );

  const breakingItems = breakingNews.map((a) => ({
    id: a.id,
    slug: a.slug,
    title: a.title,
    categoryName: a.category.name,
  }));

  const searchSuggestions = allArticles.map((a) => ({
    slug: a.slug,
    title: a.title,
    categoryName: a.category.name,
  }));

  const primaryNavItems = buildPrimaryNavItems(categories, settings.topBarCategorySlugs);

  const quickSlugs =
    settings.quickTopicSlugs && settings.quickTopicSlugs.length > 0
      ? settings.quickTopicSlugs
      : ['business', 'tech', 'health', 'sports'];
  const quickTopics = quickSlugs
    .map((slug) => categories.find((cat) => cat.slug === slug))
    .filter((cat): cat is NonNullable<typeof cat> => Boolean(cat));

  return (
    <header className="bg-[var(--bg-surface)]">
      <BreakingTicker items={breakingItems} dateLabel={dateLabel} />

      <div className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]">
        <div className="editorial-container py-4 lg:py-7">
          <MobileNavControls
            primaryNavItems={primaryNavItems}
            categories={categories}
            searchSuggestions={searchSuggestions}
          />

          <div className="hidden lg:flex flex-col items-center justify-center text-center">
            <Link
              href="/"
              translate="no"
              className="font-display text-[36px] font-extrabold leading-none tracking-tight text-[var(--ink-primary)]"
            >
              <span className="text-[var(--accent)]">Global Insights</span>{' '}
              <span>Daily</span>
            </Link>
            <p className="mt-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--ink-muted)]">
              {settings.tagline}
            </p>
          </div>
        </div>
      </div>

      <div className="hidden lg:block bg-[var(--bg-surface)] pt-2">
        <div className="editorial-container">
          <div className="flex items-center justify-between gap-4 bg-[var(--bg-dark)] px-2 shadow-sm">
            <DesktopNav primaryNavItems={primaryNavItems} />
            <div className="flex shrink-0 items-center pr-1.5">
              <Link
                href="/write-for-us"
                className="inline-flex h-9 shrink-0 items-center whitespace-nowrap rounded-[2px] bg-[var(--accent)] px-3 xl:px-4 text-[11px] xl:text-[12px] font-bold uppercase tracking-wider text-white transition-colors hover:bg-[var(--accent-hover)]"
              >
                Write for Us
              </Link>
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 border-x border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-4 py-2">
            <div className="flex items-center gap-2 text-xs text-[var(--ink-muted)]">
              <span className="font-bold uppercase tracking-wider text-[var(--ink-secondary)]">
                Quick Topics:
              </span>
              {quickTopics.map((topic, idx) => (
                <span key={topic.slug} className="inline-flex items-center gap-2">
                  {idx > 0 ? <span aria-hidden="true">&middot;</span> : null}
                  <Link href={`/category/${topic.slug}`} className="hover:text-[var(--accent)]">
                    {topic.name}
                  </Link>
                </span>
              ))}
            </div>
            <HeaderSearchForm suggestions={searchSuggestions} variant="light" />
          </div>
        </div>
      </div>
    </header>
  );
}

export function SiteHeader() {
  return (
    <Suspense fallback={<SiteHeaderFallback />}>
      <SiteHeaderContent />
    </Suspense>
  );
}
