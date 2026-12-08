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
import { EditorialImage } from '@/components/ui/EditorialImage';
import { PaginationNav } from '@/components/ui/PaginationNav';
import { ArchiveSkeleton } from '@/components/ui/Skeletons';
import { boundPageNumber, DEFAULT_PAGE_SIZE } from '@/lib/wordpress/cache';
import {
  getAuthorBySlug,
  getAuthorSeo,
  getBaseSiteSettings,
  getCategories,
  getPaginatedArticlesByAuthor,
  getTrendingArticles,
} from '@/lib/content/repository';
import { buildAuthorMetadata } from '@/lib/seo/metadata';
import { isWordPressConfigured } from '@/lib/wordpress/client';
import { deferBuildToRequestWhenWordPressConfigured } from '@/lib/wordpress/runtime';

type PageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  await deferBuildToRequestWhenWordPressConfigured();
  const { slug } = await params;
  const [author, seo] = await Promise.all([
    getAuthorBySlug(slug),
    getAuthorSeo(slug),
  ]);
  if (!author) return { title: 'Author Not Found', robots: { index: false, follow: false } };
  return buildAuthorMetadata(author, getBaseSiteSettings(), seo);
}

async function AuthorArchiveContent({
  slug,
  page,
}: {
  slug: string;
  page: number;
}) {
  const author = await getAuthorBySlug(slug);
  if (!author) {
    notFound();
  }

  const [paginated, trending, categories] = await Promise.all([
    getPaginatedArticlesByAuthor({
      authorSlug: author.slug,
      page,
      perPage: DEFAULT_PAGE_SIZE,
    }),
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
              { label: 'Authors' },
              { label: author.name },
            ]}
          />
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-full border border-[var(--border-strong)] bg-[var(--bg-subtle)]">
              <EditorialImage asset={author.profileImage} sizes="80px" eager />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs font-bold uppercase tracking-wider text-[var(--accent)]">
                  {author.role}
                </p>
              </div>
              <h1 className="font-display text-2xl font-extrabold text-[var(--ink-primary)] sm:text-3xl">
                {author.name}
              </h1>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                {author.biography}
              </p>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold text-[var(--ink-primary)] tabular-nums">
                  {totalCount} {totalCount === 1 ? 'Article' : 'Articles'}
                </span>
              </div>
            </div>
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
                    eager={idx < 2 || article.coverImage.url === author.profileImage.url}
                    sizes="(max-width: 640px) 100vw, 360px"
                  />
                ))}
              </div>
              <PaginationNav
                pagination={paginated.pagination}
                basePath={`/author/${author.slug}`}
              />
            </>
          ) : (
            <p className="text-sm text-[var(--ink-secondary)]">
              No published stories assigned to this contributor yet.{' '}
              <Link href={`/category/${author.category.slug}`} className="text-[var(--accent)] underline">
                Explore {author.category.name}
              </Link>
              .
            </p>
          )}
        </div>
      </div>

      <div className="space-y-6 lg:col-span-4">
        <TrendingWidget articles={trending} title="Trending Now" />
        <CategoryDirectoryWidget categories={categories} activeSlug={author.category.slug} />
      </div>
    </div>
  );
}

async function AuthorArchiveDynamic({ params, searchParams }: PageProps) {
  await deferBuildToRequestWhenWordPressConfigured();
  const [{ slug }, { page: rawPage }] = await Promise.all([params, searchParams]);
  const page = boundPageNumber(rawPage ?? 1);
  return <AuthorArchiveContent slug={slug} page={page} />;
}

async function AuthorArchiveFallback({ params }: { params: Promise<{ slug: string }> }) {
  if (isWordPressConfigured()) {
    return <ArchiveSkeleton variant="author" />;
  }
  const { slug } = await params;
  return <AuthorArchiveContent slug={slug} page={1} />;
}

export default async function AuthorArchivePage({ params, searchParams }: PageProps) {
  return (
    <>
      <SiteHeader />

      <main id="main-content" className="flex-1 py-6">
        <div className="editorial-container">
          <Suspense fallback={<AuthorArchiveFallback params={params} />}>
            <AuthorArchiveDynamic params={params} searchParams={searchParams} />
          </Suspense>
        </div>
      </main>

      <SiteFooter />
    </>
  );
}
