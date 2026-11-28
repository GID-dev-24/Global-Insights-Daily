import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { FeatureArticleCard } from '@/components/articles/ArticleCard';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { CategoryDirectoryWidget } from '@/components/sidebar/CategoryDirectoryWidget';
import { TrendingWidget } from '@/components/sidebar/TrendingWidget';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { SearchIcon } from '@/components/ui/icons';
import {
  getCategories,
  getTrendingArticles,
  searchArticles,
} from '@/lib/content/repository';

export const metadata: Metadata = {
  title: 'Search Articles',
  description: 'Search Global Insight Daily reporting by headline, category, tag, or author.',
};

const QUICK_SUGGESTIONS = [
  'Business',
  'Artificial Intelligence',
  'Semiconductors',
  'Rail',
  'Preventive Care',
  'Architecture',
  'Esports',
];

async function SearchResultsView({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q = '' } = await searchParams;
  const trimmed = q.trim();

  const [results, trending, categories] = await Promise.all([
    trimmed ? searchArticles(trimmed) : Promise.resolve([]),
    getTrendingArticles(5),
    getCategories(),
  ]);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="space-y-6 lg:col-span-8">
        <section className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:p-6">
          <Breadcrumbs
            items={[
              { label: 'Home', href: '/' },
              { label: 'Search' },
            ]}
          />
          <h1 className="font-display text-2xl font-extrabold text-[var(--ink-primary)] sm:text-3xl">
            Search Global Insight Daily
          </h1>

          <form action="/search" method="get" role="search" className="mt-4 flex flex-col gap-2 sm:flex-row">
            <label htmlFor="page-search-input" className="sr-only">
              Search keyword
            </label>
            <div className="relative flex-1">
              <input
                id="page-search-input"
                name="q"
                type="search"
                defaultValue={trimmed}
                placeholder="Search headlines, categories, tags, or authors…"
                className="h-11 w-full rounded-[2px] border border-[var(--border-strong)] bg-white pl-3.5 pr-10 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)]"
              />
              <SearchIcon className="pointer-events-none absolute right-3 top-3.5 h-4 w-4 text-[var(--ink-muted)]" />
            </div>
            <button
              type="submit"
              className="h-11 rounded-[2px] bg-[var(--accent)] px-5 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-[var(--accent-hover)]"
            >
              Search
            </button>
            {trimmed ? (
              <Link
                href="/search"
                className="inline-flex h-11 items-center justify-center rounded-[2px] border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-4 text-xs font-semibold text-[var(--ink-secondary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
              >
                Clear
              </Link>
            ) : null}
          </form>

          <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
            <span className="font-semibold text-[var(--ink-muted)]">Popular topics:</span>
            {QUICK_SUGGESTIONS.map((term) => (
              <Link
                key={term}
                href={`/search?q=${encodeURIComponent(term)}`}
                className="rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-2.5 py-1 font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
              >
                {term}
              </Link>
            ))}
          </div>
        </section>

        {trimmed ? (
          <section className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:p-6">
            <div className="mb-5 flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
              <p className="text-sm font-semibold text-[var(--ink-primary)] tabular-nums">
                {results.length} {results.length === 1 ? 'result' : 'results'} for{' '}
                <span className="text-[var(--accent)]">&ldquo;{trimmed}&rdquo;</span>
              </p>
            </div>

            {results.length > 0 ? (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                {results.map((article) => (
                  <FeatureArticleCard
                    key={article.id}
                    article={article}
                    sizes="(max-width: 640px) 100vw, 360px"
                  />
                ))}
              </div>
            ) : (
              <div className="py-8 text-center">
                <h2 className="font-display text-lg font-bold text-[var(--ink-primary)]">
                  No matching articles found
                </h2>
                <p className="mx-auto mt-2 max-w-md text-sm text-[var(--ink-secondary)]">
                  Try broader keywords such as &ldquo;Business&rdquo;, &ldquo;AI&rdquo;, &ldquo;Architecture&rdquo;, or browse one of our 17 editorial sections.
                </p>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  <Link
                    href="/search"
                    className="rounded-[2px] bg-[var(--accent)] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-[var(--accent-hover)]"
                  >
                    Clear Search
                  </Link>
                  <Link
                    href="/"
                    className="rounded-[2px] border border-[var(--border-strong)] px-4 py-2 text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)] hover:border-[var(--accent)]"
                  >
                    Back to Home
                  </Link>
                </div>
              </div>
            )}
          </section>
        ) : (
          <section className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 text-center">
            <p className="text-sm text-[var(--ink-secondary)]">
              Enter a keyword above or select one of the suggested topics to search across all {categories.reduce((sum, c) => sum + c.articleCount, 0)} articles.
            </p>
          </section>
        )}
      </div>

      <div className="space-y-6 lg:col-span-4">
        <TrendingWidget articles={trending} title="Trending Now" />
        <CategoryDirectoryWidget categories={categories} />
      </div>
    </div>
  );
}

export default function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  return (
    <>
      <SiteHeader />

      <main id="main-content" className="flex-1 py-6">
        <div className="editorial-container">
          <Suspense
            fallback={
              <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8 text-sm text-[var(--ink-muted)]">
                Loading search results…
              </div>
            }
          >
            <SearchResultsView searchParams={searchParams} />
          </Suspense>
        </div>
      </main>

      <SiteFooter />
    </>
  );
}
