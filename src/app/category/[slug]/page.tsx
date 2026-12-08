import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AdSlot } from '@/components/ads/AdSlot';
import { CategoryArchiveClient } from '@/components/articles/CategoryArchiveClient';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { CategoryDirectoryWidget } from '@/components/sidebar/CategoryDirectoryWidget';
import { TrendingWidget } from '@/components/sidebar/TrendingWidget';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { PaginationNav } from '@/components/ui/PaginationNav';
import { ArchiveSkeleton } from '@/components/ui/Skeletons';
import { boundPageNumber, DEFAULT_PAGE_SIZE } from '@/lib/wordpress/cache';
import {
  getCategories,
  getCategoryBySlug,
  getCategorySeo,
  getPaginatedArticlesByCategory,
  getSiteSettings,
  getTrendingArticles,
} from '@/lib/content/repository';
import { isWordPressConfigured } from '@/lib/wordpress/client';
import { deferBuildToRequestWhenWordPressConfigured } from '@/lib/wordpress/runtime';
import {
  buildBreadcrumbJsonLd,
  buildCategoryMetadata,
  serializeJsonLd,
} from '@/lib/seo/metadata';

type PageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string; sort?: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  await deferBuildToRequestWhenWordPressConfigured();
  const { slug } = await params;
  const [category, settings, seo] = await Promise.all([
    getCategoryBySlug(slug),
    getSiteSettings(),
    getCategorySeo(slug),
  ]);
  if (!category) return { title: 'Category Not Found' };
  return buildCategoryMetadata(category, settings, seo);
}

async function CategoryArchiveContent({
  slug,
  page,
  sort,
}: {
  slug: string;
  page: number;
  sort: 'newest' | 'oldest';
}) {
  const [category, settings] = await Promise.all([
    getCategoryBySlug(slug),
    getSiteSettings(),
  ]);
  if (!category) {
    notFound();
  }

  const [paginated, trending, allCategories] = await Promise.all([
    getPaginatedArticlesByCategory({
      categorySlug: category.slug,
      page,
      perPage: DEFAULT_PAGE_SIZE,
      sort,
    }),
    getTrendingArticles(5),
    getCategories(),
  ]);

  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: 'Home', path: '/' },
    { name: category.name, path: `/category/${category.slug}` },
  ], settings);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbJsonLd) }}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <header className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:p-6">
            <Breadcrumbs
              items={[
                { label: 'Home', href: '/' },
                { label: category.name },
              ]}
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1 className="font-display text-2xl font-extrabold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
                {category.name}
              </h1>
              <span className="rounded-[2px] bg-[var(--accent)] px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-white tabular-nums">
                {category.articleCount} {category.articleCount === 1 ? 'Article' : 'Articles'}
              </span>
            </div>
            <p className="mt-2.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
              {category.description}
            </p>

            {category.subcategories.length > 0 ? (
              <div className="mt-4 border-t border-[var(--border-hairline)] pt-4">
                <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                  Subcategories ({category.subcategories.length})
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {category.subcategories.map((sub) => (
                    <Link
                      key={sub.id}
                      href={`/category/${category.slug}/${sub.slug}`}
                      className="rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
                    >
                      {sub.name}{' '}
                      <span className="text-[10px] text-[var(--ink-muted)] tabular-nums">
                        ({sub.articleCount})
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            ) : null}
          </header>

          <CategoryArchiveClient
            articles={paginated.items}
            categoryName={category.name}
            totalArticles={paginated.pagination.total}
            initialSort={sort}
          />
          <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-5 pb-5">
            <PaginationNav
              pagination={paginated.pagination}
              basePath={`/category/${category.slug}`}
              queryParams={sort === 'oldest' ? { sort: 'oldest' } : undefined}
            />
          </div>
        </div>

        <div className="space-y-6 lg:col-span-4">
          <AdSlot id={`category-sidebar-${category.slug}`} placement="category-sidebar" />
          <TrendingWidget articles={trending} title="Trending Now" />
          <CategoryDirectoryWidget
            categories={allCategories}
            activeSlug={category.slug}
          />
        </div>
      </div>
    </>
  );
}

async function CategoryArchiveDynamic({ params, searchParams }: PageProps) {
  await deferBuildToRequestWhenWordPressConfigured();
  const [{ slug }, { page: rawPage, sort: rawSort }] = await Promise.all([params, searchParams]);
  const page = boundPageNumber(rawPage ?? 1);
  const sort: 'newest' | 'oldest' = rawSort === 'oldest' ? 'oldest' : 'newest';
  return <CategoryArchiveContent slug={slug} page={page} sort={sort} />;
}

async function CategoryArchiveFallback({ params }: { params: Promise<{ slug: string }> }) {
  if (isWordPressConfigured()) {
    return <ArchiveSkeleton variant="category" />;
  }
  const { slug } = await params;
  const paginated = await getPaginatedArticlesByCategory({
    categorySlug: slug,
    page: 1,
    perPage: DEFAULT_PAGE_SIZE,
    sort: 'newest',
  });
  if (paginated.items.length === 0) {
    return <ArchiveSkeleton variant="category" />;
  }
  return <CategoryArchiveContent slug={slug} page={1} sort="newest" />;
}

export default async function CategoryArchivePage({ params, searchParams }: PageProps) {
  return (
    <>
      <SiteHeader />

      <main id="main-content" className="flex-1 py-6">
        <div className="editorial-container">
          <Suspense fallback={<CategoryArchiveFallback params={params} />}>
            <CategoryArchiveDynamic params={params} searchParams={searchParams} />
          </Suspense>
        </div>
      </main>

      <SiteFooter />
    </>
  );
}
