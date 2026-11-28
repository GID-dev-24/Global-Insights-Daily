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
import {
  getAllAuthorSlugs,
  getArticlesByAuthor,
  getAuthorBySlug,
  getCategories,
  getTrendingArticles,
} from '@/lib/content/repository';

type PageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateStaticParams() {
  const slugs = await getAllAuthorSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const author = await getAuthorBySlug(slug);
  if (!author) return { title: 'Author Not Found' };
  return {
    title: `${author.name} — ${author.role}`,
    description: author.bio,
  };
}

export default async function AuthorArchivePage({ params }: PageProps) {
  const { slug } = await params;
  const author = await getAuthorBySlug(slug);
  if (!author) {
    notFound();
  }

  const [articles, trending, categories] = await Promise.all([
    getArticlesByAuthor(author.slug),
    getTrendingArticles(5),
    getCategories(),
  ]);

  return (
    <>
      <SiteHeader />

      <main id="main-content" className="flex-1 py-6">
        <div className="editorial-container">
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
                    <EditorialImage asset={author.avatar} sizes="80px" priority />
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-[var(--accent)]">
                      {author.role}
                    </p>
                    <h1 className="font-display text-2xl font-extrabold text-[var(--ink-primary)] sm:text-3xl">
                      {author.name}
                    </h1>
                    <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                      {author.bio}
                    </p>
                    <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-semibold text-[var(--ink-muted)]">Beats:</span>
                      {author.expertise.map((beat) => (
                        <span
                          key={beat}
                          className="rounded-[2px] bg-[var(--bg-subtle)] px-2 py-0.5 font-medium text-[var(--ink-secondary)]"
                        >
                          {beat}
                        </span>
                      ))}
                      <span className="ml-auto font-bold text-[var(--accent)] tabular-nums">
                        {articles.length} {articles.length === 1 ? 'Article' : 'Articles'}
                      </span>
                    </div>
                  </div>
                </div>
              </header>

              <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
                {articles.length > 0 ? (
                  <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                    {articles.map((article) => (
                      <FeatureArticleCard
                        key={article.id}
                        article={article}
                        sizes="(max-width: 640px) 100vw, 360px"
                      />
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-[var(--ink-secondary)]">
                    No published stories yet. <Link href="/" className="text-[var(--accent)] underline">Return home</Link>.
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-6 lg:col-span-4">
              <TrendingWidget articles={trending} title="Trending Now" />
              <CategoryDirectoryWidget categories={categories} />
            </div>
          </div>
        </div>
      </main>

      <SiteFooter />
    </>
  );
}
