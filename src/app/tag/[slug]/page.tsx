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
import { EditorialSkeleton } from '@/components/ui/EditorialSkeleton';
import {
  getAllTagSlugs,
  getArticlesByTag,
  getCategories,
  getTagBySlug,
  getTrendingArticles,
} from '@/lib/content/repository';

type PageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateStaticParams() {
  const slugs = await getAllTagSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const tag = await getTagBySlug(slug);
  if (!tag) return { title: 'Topic Not Found' };
  return {
    title: `#${tag.name} — Topic Archive`,
    description: `Articles tagged with ${tag.name} on Global Insights Daily.`,
  };
}

async function TagArchiveView({ params }: PageProps) {
  const { slug } = await params;
  const tag = await getTagBySlug(slug);
  if (!tag) {
    notFound();
  }

  const [articles, trending, categories] = await Promise.all([
    getArticlesByTag(tag.slug),
    getTrendingArticles(5),
    getCategories(),
  ]);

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
              {articles.length} {articles.length === 1 ? 'Article' : 'Articles'}
            </span>
          </div>
        </header>

        <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          {articles.length > 0 ? (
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

export default function TagArchivePage({ params }: PageProps) {
  return (
    <>
      <SiteHeader />

      <main id="main-content" className="flex-1 py-6">
        <div className="editorial-container">
          <Suspense fallback={<EditorialSkeleton label="Loading topic archive…" />}>
            <TagArchiveView params={params} />
          </Suspense>
        </div>
      </main>

      <SiteFooter />
    </>
  );
}
