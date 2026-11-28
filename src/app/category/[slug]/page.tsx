import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CategoryArchiveClient } from '@/components/articles/CategoryArchiveClient';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { CategoryDirectoryWidget } from '@/components/sidebar/CategoryDirectoryWidget';
import { TrendingWidget } from '@/components/sidebar/TrendingWidget';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import {
  getAllCategorySlugs,
  getArticlesByCategory,
  getCategories,
  getCategoryBySlug,
  getTrendingArticles,
} from '@/lib/content/repository';
import { buildBreadcrumbJsonLd, buildCategoryMetadata } from '@/lib/seo/metadata';

type PageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateStaticParams() {
  const slugs = await getAllCategorySlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const category = await getCategoryBySlug(slug);
  if (!category) return { title: 'Category Not Found' };
  return buildCategoryMetadata(category);
}

export default async function CategoryArchivePage({ params }: PageProps) {
  const { slug } = await params;
  const category = await getCategoryBySlug(slug);
  if (!category) {
    notFound();
  }

  const [articles, trending, allCategories] = await Promise.all([
    getArticlesByCategory(category.slug),
    getTrendingArticles(5),
    getCategories(),
  ]);

  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: 'Home', path: '/' },
    { name: category.name, path: `/category/${category.slug}` },
  ]);

  return (
    <>
      <SiteHeader />

      <main id="main-content" className="flex-1 py-6">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
        />

        <div className="editorial-container">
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
              </header>

              <CategoryArchiveClient
                articles={articles}
                categoryName={category.name}
              />
            </div>

            <div className="space-y-6 lg:col-span-4">
              <TrendingWidget articles={trending} title="Trending Now" />
              <CategoryDirectoryWidget
                categories={allCategories}
                activeSlug={category.slug}
              />
            </div>
          </div>
        </div>
      </main>

      <SiteFooter />
    </>
  );
}
