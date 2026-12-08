import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { FeatureArticleCard } from '@/components/articles/ArticleCard';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { CategoryDirectoryWidget } from '@/components/sidebar/CategoryDirectoryWidget';
import { TrendingWidget } from '@/components/sidebar/TrendingWidget';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { PaginationNav } from '@/components/ui/PaginationNav';
import { ArchiveSkeleton } from '@/components/ui/Skeletons';
import { boundPageNumber, DEFAULT_PAGE_SIZE } from '@/lib/wordpress/cache';
import {
  getBaseSiteSettings,
  getCategories,
  getPaginatedArticlesByTag,
  getTagBySlug,
  getTagSeo,
  getTrendingArticles,
} from '@/lib/content/repository';
import { buildTagMetadata } from '@/lib/seo/metadata';
import { isWordPressConfigured } from '@/lib/wordpress/client';
import { deferBuildToRequestWhenWordPressConfigured } from '@/lib/wordpress/runtime';

type PageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  await deferBuildToRequestWhenWordPressConfigured();
  const { slug } = await params;
  const [tag, seo] = await Promise.all([
    getTagBySlug(slug),
    getTagSeo(slug),
  ]);
  if (!tag) return { title: 'Topic Not Found', robots: { index: false, follow: false } };
  return buildTagMetadata(tag, getBaseSiteSettings(), seo);
}

async function TagArchiveContent({
  slug,
  page,
}: {
  slug: string;
  page: number;
}) {
  const tag = await getTagBySlug(slug);
  if (!tag) {
    notFound();
  }

  const [paginated, trending, categories] = await Promise.all([
    getPaginatedArticlesByTag({ tagSlug: tag.slug, page, perPage: DEFAULT_PAGE_SIZE }),
    getTrendingArticles(5),
    getCategories(),
  ]);
  const articles = paginated.items;
  const totalCount = paginated.pagination.total;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="space-y-6 lg:col-span-8">
        <header className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:p-6">
          <Breadcrumbs
            items={[
              { label: 'Home', href: '/' },
              { label: 'Topics' },
              { label: `#${tag.name}` },
            ]}
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="font-display text-2xl font-extrabold text-[var(--ink-primary)] sm:text-3xl">
              Topic: #{tag.name}
            </h1>
            <span className="rounded-[2px] bg-[var(--accent)] px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-white tabular-nums">
              {totalCount} {totalCount === 1 ? 'Article' : 'Articles'}
            </span>
          </div>
        </header>

        <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          {articles.length > 0 ? (
            <>
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                {articles.map((article, idx) => (
                  <FeatureArticleCard
                    key={article.id}
                    article={article}
                    priority={idx === 0}
                    eager={idx < 2 || article.coverImage.url === articles[0]?.coverImage.url}
                    sizes="(max-width: 640px) 100vw, 360px"
                  />
                ))}
              </div>
              <PaginationNav
                pagination={paginated.pagination}
                basePath={`/tag/${tag.slug}`}
              />
            </>
          ) : (
            <p className="text-sm text-[var(--ink-secondary)]">
              No articles found under this topic.{' '}
              <Link href="/" className="text-[var(--accent)] underline">
                Explore the homepage
              </Link>
              .
            </p>
          )}
        </div>
      </div>

      <div className="space-y-6 lg:col-span-4">
        <TrendingWidget articles={trending} title="Trending Now" />
        <CategoryDirectoryWidget categories={categories} />
      </div>
    </div>
  );
}

async function TagArchiveDynamic({ params, searchParams }: PageProps) {
  await deferBuildToRequestWhenWordPressConfigured();
  const [{ slug }, { page: rawPage }] = await Promise.all([params, searchParams]);
  const page = boundPageNumber(rawPage ?? 1);
  return <TagArchiveContent slug={slug} page={page} />;
}

async function TagArchiveFallback({ params }: { params: Promise<{ slug: string }> }) {
  if (isWordPressConfigured()) {
    return <ArchiveSkeleton variant="tag" />;
  }
  const { slug } = await params;
  return <TagArchiveContent slug={slug} page={1} />;
}

export default async function TagArchivePage({ params, searchParams }: PageProps) {
  return (
    <>
      <SiteHeader />

      <main id="main-content" className="flex-1 py-6">
        <div className="editorial-container">
          <Suspense fallback={<TagArchiveFallback params={params} />}>
            <TagArchiveDynamic params={params} searchParams={searchParams} />
          </Suspense>
        </div>
      </main>

      <SiteFooter />
    </>
  );
}
