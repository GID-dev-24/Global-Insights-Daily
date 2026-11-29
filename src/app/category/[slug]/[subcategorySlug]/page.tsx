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
import { EditorialSkeleton } from '@/components/ui/EditorialSkeleton';
import {
  getAllSubcategoryParams,
  getArticlesBySubcategory,
  getCategories,
  getSiteSettings,
  getSubcategoryBySlugs,
  getTrendingArticles,
} from '@/lib/content/repository';
import {
  buildBreadcrumbJsonLd,
  buildSubcategoryMetadata,
  serializeJsonLd,
} from '@/lib/seo/metadata';

type PageProps = {
  params: Promise<{ slug: string; subcategorySlug: string }>;
};

export async function generateStaticParams() {
  const list = await getAllSubcategoryParams();
  return list.map(({ categorySlug, subcategorySlug }) => ({
    slug: categorySlug,
    subcategorySlug,
  }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug, subcategorySlug } = await params;
  const [resolved, settings] = await Promise.all([
    getSubcategoryBySlugs(slug, subcategorySlug),
    getSiteSettings(),
  ]);
  if (!resolved) return { title: 'Subcategory Not Found' };
  return buildSubcategoryMetadata(resolved.category, resolved.subcategory, settings);
}

async function SubcategoryArchiveView({ params }: PageProps) {
  const { slug, subcategorySlug } = await params;
  const [resolved, settings] = await Promise.all([
    getSubcategoryBySlugs(slug, subcategorySlug),
    getSiteSettings(),
  ]);
  if (!resolved) {
    notFound();
  }

  const { category, subcategory } = resolved;

  const [articles, trending, allCategories] = await Promise.all([
    getArticlesBySubcategory(category.slug, subcategory.slug),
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
            articles={articles}
            categoryName={`${category.name} — ${subcategory.name}`}
          />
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

export default function SubcategoryArchivePage({ params }: PageProps) {
  return (
    <>
      <SiteHeader />

      <main id="main-content" className="flex-1 py-6">
        <div className="editorial-container">
          <Suspense fallback={<EditorialSkeleton label="Loading subcategory archive…" />}>
            <SubcategoryArchiveView params={params} />
          </Suspense>
        </div>
      </main>

      <SiteFooter />
    </>
  );
}
