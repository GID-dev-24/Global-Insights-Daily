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
  getPaginatedArticlesBySubcategory,
  getSiteSettings,
  getSubcategoryBySlugs,
  getSubcategorySeo,
  getTrendingArticles,
} from '@/lib/content/repository';
import { isWordPressConfigured } from '@/lib/wordpress/client';
import { deferBuildToRequestWhenWordPressConfigured } from '@/lib/wordpress/runtime';
import {
  buildBreadcrumbJsonLd,
  buildSubcategoryMetadata,
  serializeJsonLd,
} from '@/lib/seo/metadata';

type PageProps = {
  params: Promise<{ slug: string; subcategorySlug: string }>;
  searchParams: Promise<{ page?: string; sort?: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  await deferBuildToRequestWhenWordPressConfigured();
  const { slug, subcategorySlug } = await params;
  const [resolved, settings, seo] = await Promise.all([
    getSubcategoryBySlugs(slug, subcategorySlug),
    getSiteSettings(),
    getSubcategorySeo(slug, subcategorySlug),
  ]);
  if (!resolved) return { title: 'Subcategory Not Found' };
  return buildSubcategoryMetadata(resolved.category, resolved.subcategory, settings, seo);
}

async function SubcategoryArchiveContent({
  slug,
  subcategorySlug,
  page,
  sort,
}: {
  slug: string;
  subcategorySlug: string;
  page: number;
  sort: 'newest' | 'oldest';
}) {
  const [resolved, settings] = await Promise.all([
    getSubcategoryBySlugs(slug, subcategorySlug),
    getSiteSettings(),
  ]);
  if (!resolved) {
    notFound();
  }

  const { category, subcategory } = resolved;

  const [paginated, trending, allCategories] = await Promise.all([
    getPaginatedArticlesBySubcategory({
      categorySlug: category.slug,
      subcategorySlug: subcategory.slug,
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
    {
      name: subcategory.name,
      path: `/category/${category.slug}/${subcategory.slug}`,
    },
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
                { label: category.name, href: `/category/${category.slug}` },
                { label: subcategory.name },
              ]}
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <Link
                  href={`/category/${category.slug}`}
                  className="text-xs font-bold uppercase tracking-wider text-[var(--accent)] hover:underline"
                >
                  {category.name}
                </Link>
                <h1 className="mt-1 font-display text-2xl font-extrabold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
                  {subcategory.name}
                </h1>
              </div>
              <span className="rounded-[2px] bg-[var(--accent)] px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-white tabular-nums">
                {subcategory.articleCount} {subcategory.articleCount === 1 ? 'Article' : 'Articles'}
              </span>
            </div>
            <p className="mt-2.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
              {subcategory.description}
            </p>

            <div className="mt-4 border-t border-[var(--border-hairline)] pt-4">
              <div className="flex flex-wrap gap-1.5">
                <Link
                  href={`/category/${category.slug}`}
                  className="rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-2.5 py-1 text-xs font-semibold text-[var(--ink-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                >
                  All {category.name}
                </Link>
                {category.subcategories.map((sub) => {
                  const isCurrent = sub.slug === subcategory.slug;
                  return (
                    <Link
                      key={sub.id}
                      href={`/category/${category.slug}/${sub.slug}`}
                      className={`rounded-[2px] border px-2.5 py-1 text-xs font-medium transition-colors ${
                        isCurrent
                          ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                          : 'border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--ink-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)]'
                      }`}
                    >
                      {sub.name}{' '}
                      <span className="opacity-75 tabular-nums">({sub.articleCount})</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          </header>

          <CategoryArchiveClient
            articles={paginated.items}
            categoryName={`${category.name} — ${subcategory.name}`}
            totalArticles={paginated.pagination.total}
            initialSort={sort}
          />
          <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-5 pb-5">
            <PaginationNav
              pagination={paginated.pagination}
              basePath={`/category/${category.slug}/${subcategory.slug}`}
              queryParams={sort === 'oldest' ? { sort: 'oldest' } : undefined}
            />
          </div>
        </div>

        <div className="space-y-6 lg:col-span-4">
          <AdSlot
            id={`subcategory-sidebar-${category.slug}-${subcategory.slug}`}
            placement="category-sidebar"
          />
          <TrendingWidget articles={trending} title="Trending Now" />
          <CategoryDirectoryWidget
            categories={allCategories}
            activeSlug={category.slug}
            activeSubcategorySlug={subcategory.slug}
          />
        </div>
      </div>
    </>
  );
}

async function SubcategoryArchiveDynamic({ params, searchParams }: PageProps) {
  await deferBuildToRequestWhenWordPressConfigured();
  const [{ slug, subcategorySlug }, { page: rawPage, sort: rawSort }] = await Promise.all([
    params,
    searchParams,
  ]);
  const page = boundPageNumber(rawPage ?? 1);
  const sort: 'newest' | 'oldest' = rawSort === 'oldest' ? 'oldest' : 'newest';
  return (
    <SubcategoryArchiveContent
      slug={slug}
      subcategorySlug={subcategorySlug}
      page={page}
      sort={sort}
    />
  );
}

async function SubcategoryArchiveFallback({
  params,
}: {
  params: Promise<{ slug: string; subcategorySlug: string }>;
}) {
  if (isWordPressConfigured()) {
    return <ArchiveSkeleton variant="category" />;
  }
  const { slug, subcategorySlug } = await params;
  const paginated = await getPaginatedArticlesBySubcategory({
    categorySlug: slug,
    subcategorySlug,
    page: 1,
    perPage: DEFAULT_PAGE_SIZE,
    sort: 'newest',
  });
  if (paginated.items.length === 0) {
    return <ArchiveSkeleton variant="category" />;
  }
  return (
    <SubcategoryArchiveContent
      slug={slug}
      subcategorySlug={subcategorySlug}
      page={1}
      sort="newest"
    />
  );
}

export default async function SubcategoryArchivePage({ params, searchParams }: PageProps) {
  return (
    <>
      <SiteHeader />

      <main id="main-content" className="flex-1 py-6">
        <div className="editorial-container">
          <Suspense fallback={<SubcategoryArchiveFallback params={params} />}>
            <SubcategoryArchiveDynamic params={params} searchParams={searchParams} />
          </Suspense>
        </div>
      </main>

      <SiteFooter />
    </>
  );
}
