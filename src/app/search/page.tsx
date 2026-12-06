import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { FeatureArticleCard } from '@/components/articles/ArticleCard';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { CategoryDirectoryWidget } from '@/components/sidebar/CategoryDirectoryWidget';
import { TrendingWidget } from '@/components/sidebar/TrendingWidget';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { PaginationNav } from '@/components/ui/PaginationNav';
import { ArchiveSkeleton } from '@/components/ui/Skeletons';
import { SearchIcon } from '@/components/ui/icons';
import { boundPageNumber, DEFAULT_PAGE_SIZE } from '@/lib/wordpress/cache';
import {
  getCategories,
  getTrendingArticles,
  searchArticlesPaginated,
} from '@/lib/content/repository';
import { deferBuildToRequestWhenWordPressConfigured } from '@/lib/wordpress/runtime';

export const metadata: Metadata = {
  title: 'Search Articles',
  description: 'Search Global Insights Daily articles by headline, category, subcategory, tag, or author.',
  robots: { index: false, follow: true },
};

const QUICK_SUGGESTIONS = [
  'Business',
  'Artificial Intelligence',
  'Semiconductors',
  'SEO',
  'Preventive Care',
  'Architecture',
  'Recipes',
];

async function SearchResultsView({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; page?: string }>;
}) {
  await deferBuildToRequestWhenWordPressConfigured();
  const { q = '', category = '', page: rawPage } = await searchParams;
  const trimmed = q.trim();
  const categoryFilter = category.trim();
  const page = boundPageNumber(rawPage ?? 1);

  const [paginated, trending, categories] = await Promise.all([
    trimmed || categoryFilter
      ? searchArticlesPaginated({
          query: trimmed,
          categorySlug: categoryFilter || undefined,
          page,
          perPage: DEFAULT_PAGE_SIZE,
        })
      : Promise.resolve({
          items: [],
          pagination: {
            page: 1,
            perPage: DEFAULT_PAGE_SIZE,
            total: 0,
            totalPages: 0,
            hasPreviousPage: false,
            hasNextPage: false,
            previousPage: null,
            nextPage: null,
          },
        }),
    getTrendingArticles(5),
    getCategories(),
  ]);
  const results = paginated.items;
  const totalResults = paginated.pagination.total;

  const activeCategoryName = categories.find((c) => c.slug === categoryFilter)?.name;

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
            Search Global Insights Daily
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
                placeholder="Search headlines, topics, tags, or authors…"
                className="h-11 w-full rounded-[2px] border border-[var(--border-strong)] bg-white pl-3.5 pr-10 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)]"
              />
              <SearchIcon className="pointer-events-none absolute right-3 top-3.5 h-4 w-4 text-[var(--ink-muted)]" />
            </div>

            <label htmlFor="page-search-category" className="sr-only">
              Filter by category
            </label>
            <select
              id="page-search-category"
              name="category"
              defaultValue={categoryFilter}
              className="h-11 rounded-[2px] border border-[var(--border-strong)] bg-white px-3 text-xs font-semibold text-[var(--ink-primary)] focus:border-[var(--accent)]"
            >
              <option value="">All Categories</option>
              {categories.map((cat) => (
                <option key={cat.slug} value={cat.slug}>
                  {cat.name}
                </option>
              ))}
            </select>

            <button
              type="submit"
              className="h-11 rounded-[2px] bg-[var(--accent)] px-5 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-[var(--accent-hover)]"
            >
              Search
            </button>
            {trimmed || categoryFilter ? (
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

        {trimmed || categoryFilter ? (
          <section className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:p-6">
            <div className="mb-5 flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
              <p className="text-sm font-semibold text-[var(--ink-primary)] tabular-nums">
                {totalResults} {totalResults === 1 ? 'result' : 'results'}
                {trimmed ? (
                  <>
                    {' '}for <span className="text-[var(--accent)]">&ldquo;{trimmed}&rdquo;</span>
                  </>
                ) : null}
                {activeCategoryName ? (
                  <> in <span className="text-[var(--accent)]">{activeCategoryName}</span></>
                ) : null}
              </p>
            </div>

            {results.length > 0 ? (
              <>
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                  {results.map((article) => (
                    <FeatureArticleCard
                      key={article.id}
                      article={article}
                      sizes="(max-width: 640px) 100vw, 360px"
                    />
                  ))}
                </div>
                <PaginationNav
                  pagination={paginated.pagination}
                  basePath="/search"
                  queryParams={{
                    q: trimmed || undefined,
                    category: categoryFilter || undefined,
                  }}
                  itemLabel="results"
                />
              </>
            ) : (
              <div className="py-8 text-center">
                <h2 className="font-display text-lg font-bold text-[var(--ink-primary)]">
                  No matching articles found
                </h2>
                <p className="mx-auto mt-2 max-w-md text-sm text-[var(--ink-secondary)]">
                  Try broader keywords such as &ldquo;Business&rdquo;, &ldquo;AI&rdquo;, &ldquo;SEO&rdquo;, or browse one of our 11 editorial sections.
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
              Enter a keyword or select a category above to search across all {categories.reduce((sum, c) => sum + c.articleCount, 0)} published articles.
            </p>
          </section>
        )}
      </div>

      <div className="space-y-6 lg:col-span-4">
        <TrendingWidget articles={trending} title="Trending Now" />
        <CategoryDirectoryWidget categories={categories} activeSlug={categoryFilter || undefined} />
      </div>
    </div>
  );
}

export default function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; page?: string }>;
}) {
  return (
    <>
      <SiteHeader />

      <main id="main-content" className="flex-1 py-6">
        <div className="editorial-container">
          <Suspense fallback={<ArchiveSkeleton variant="search" />}>
            <SearchResultsView searchParams={searchParams} />
          </Suspense>
        </div>
      </main>

      <SiteFooter />
    </>
  );
}
