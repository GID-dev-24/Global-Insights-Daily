import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AdSlot } from '@/components/ads/AdSlot';
import { ArticleContent } from '@/components/articles/ArticleContent';
import { FeatureArticleCard } from '@/components/articles/ArticleCard';
import { ShareActions } from '@/components/articles/ShareActions';
import { TableOfContents } from '@/components/articles/TableOfContents';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { CategoryDirectoryWidget } from '@/components/sidebar/CategoryDirectoryWidget';
import { TrendingWidget } from '@/components/sidebar/TrendingWidget';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { CategoryBadge } from '@/components/ui/CategoryBadge';
import { EditorialImage } from '@/components/ui/EditorialImage';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { ClockIcon, UserIcon } from '@/components/ui/icons';
import { RESERVED_APP_SLUGS } from '@/config/site';
import {
  getAdjacentArticles,
  getAllArticleSlugs,
  getArticleBySlug,
  getCategories,
  getRelatedArticles,
  getTrendingArticles,
} from '@/lib/content/repository';
import {
  buildArticleJsonLd,
  buildArticleMetadata,
  buildBreadcrumbJsonLd,
} from '@/lib/seo/metadata';
import { formatEditorialDate } from '@/lib/utils/editorial';

type PageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateStaticParams() {
  const slugs = await getAllArticleSlugs();
  return slugs
    .filter((slug) => !RESERVED_APP_SLUGS.has(slug))
    .map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  if (RESERVED_APP_SLUGS.has(slug)) return {};
  const article = await getArticleBySlug(slug);
  if (!article) return { title: 'Article Not Found' };
  return buildArticleMetadata(article);
}

export default async function ArticleDetailPage({ params }: PageProps) {
  const { slug } = await params;
  if (RESERVED_APP_SLUGS.has(slug)) {
    notFound();
  }

  const article = await getArticleBySlug(slug);
  if (!article) {
    notFound();
  }

  const [related, adjacent, trending, categories] = await Promise.all([
    getRelatedArticles(article.slug, 4),
    getAdjacentArticles(article.slug),
    getTrendingArticles(5),
    getCategories(),
  ]);

  const articleJsonLd = buildArticleJsonLd(article);
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: 'Home', path: '/' },
    { name: article.category.name, path: `/category/${article.category.slug}` },
    {
      name: article.subcategory.name,
      path: `/category/${article.category.slug}/${article.subcategory.slug}`,
    },
    { name: article.title, path: `/${article.slug}` },
  ]);

  const isSubstantive = article.wordCount >= 180;

  return (
    <>
      <SiteHeader />

      <main id="main-content" className="flex-1 py-6">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
        />

        <div className="editorial-container">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <article className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:p-8 lg:col-span-8">
              <Breadcrumbs
                items={[
                  { label: 'Home', href: '/' },
                  { label: article.category.name, href: `/category/${article.category.slug}` },
                  {
                    label: article.subcategory.name,
                    href: `/category/${article.category.slug}/${article.subcategory.slug}`,
                  },
                  { label: article.title },
                ]}
              />

              <div className="mb-3 flex flex-wrap items-center gap-2">
                <CategoryBadge name={article.category.name} slug={article.category.slug} />
                <Link
                  href={`/category/${article.category.slug}/${article.subcategory.slug}`}
                  className="rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] font-semibold text-[var(--ink-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                >
                  {article.subcategory.name}
                </Link>
              </div>

              <h1 className="font-display text-2xl font-extrabold leading-tight tracking-tight text-[var(--ink-primary)] sm:text-[34px]">
                {article.title}
              </h1>

              <p className="mt-3 text-base leading-relaxed text-[var(--ink-secondary)] sm:text-[17px]">
                {article.excerpt}
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-y border-[var(--border-hairline)] py-3 text-xs text-[var(--ink-muted)]">
                <Link
                  href={`/author/${article.author.slug}`}
                  className="inline-flex items-center gap-1.5 font-semibold text-[var(--ink-primary)] hover:text-[var(--accent)]"
                >
                  <UserIcon className="h-3.5 w-3.5 text-[var(--accent)]" />
                  {article.author.name}
                </Link>
                <span className="inline-flex items-center gap-1.5">
                  <ClockIcon className="h-3.5 w-3.5" />
                  <time dateTime={article.publishedAt}>
                    {formatEditorialDate(article.publishedAt)}
                  </time>
                </span>
                <span className="font-medium text-[var(--ink-secondary)] tabular-nums">
                  {article.readingTimeMinutes} min read
                </span>
              </div>

              <figure className="my-6">
                <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[2px] bg-[var(--bg-subtle)]">
                  <EditorialImage
                    asset={article.coverImage}
                    sizes="(max-width: 1024px) 100vw, 760px"
                    priority
                  />
                </div>
                {article.coverImage.caption ? (
                  <figcaption className="mt-2 text-xs text-[var(--ink-muted)]">
                    {article.coverImage.caption}
                  </figcaption>
                ) : null}
              </figure>

              <TableOfContents headings={article.headings} />

              <ArticleContent blocks={article.content} />

              {isSubstantive ? (
                <AdSlot id={`article-inline-${article.slug}`} placement="article-inline" />
              ) : null}

              {article.tags.length > 0 ? (
                <div className="mt-8 flex flex-wrap items-center gap-2 border-t border-[var(--border-hairline)] pt-5">
                  <span className="text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                    Tags:
                  </span>
                  {article.tags.map((tag) => (
                    <Link
                      key={tag.slug}
                      href={`/tag/${tag.slug}`}
                      className="rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
                    >
                      #{tag.name}
                    </Link>
                  ))}
                </div>
              ) : null}

              <ShareActions title={article.title} slug={article.slug} />

              <section
                aria-label="Author biography"
                className="my-6 flex flex-col gap-4 border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-4 sm:flex-row sm:items-center"
              >
                <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-full border border-[var(--border-strong)] bg-white">
                  <EditorialImage
                    asset={article.author.profileImage}
                    sizes="64px"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--accent)]">
                      {article.author.role}
                    </p>
                  </div>
                  <h2 className="font-display text-base font-bold text-[var(--ink-primary)]">
                    <Link href={`/author/${article.author.slug}`} className="hover:text-[var(--accent)]">
                      {article.author.name}
                    </Link>
                  </h2>
                  <p className="mt-1 text-[13px] leading-relaxed text-[var(--ink-secondary)]">
                    {article.author.biography}
                  </p>
                </div>
              </section>

              <nav
                aria-label="Previous and next articles"
                className="mt-6 grid grid-cols-1 gap-4 border-t border-[var(--border-hairline)] pt-6 sm:grid-cols-2"
              >
                <div>
                  {adjacent.previous ? (
                    <Link
                      href={`/${adjacent.previous.slug}`}
                      className="group block border border-[var(--border-hairline)] p-3.5 transition-colors hover:border-[var(--accent)]"
                    >
                      <span className="block text-[11px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                        &laquo; Previous Article
                      </span>
                      <span className="mt-1 block font-display text-sm font-bold leading-snug text-[var(--ink-primary)] group-hover:text-[var(--accent)] line-clamp-2">
                        {adjacent.previous.title}
                      </span>
                    </Link>
                  ) : null}
                </div>
                <div>
                  {adjacent.next ? (
                    <Link
                      href={`/${adjacent.next.slug}`}
                      className="group block border border-[var(--border-hairline)] p-3.5 text-right transition-colors hover:border-[var(--accent)]"
                    >
                      <span className="block text-[11px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                        Next Article &raquo;
                      </span>
                      <span className="mt-1 block font-display text-sm font-bold leading-snug text-[var(--ink-primary)] group-hover:text-[var(--accent)] line-clamp-2">
                        {adjacent.next.title}
                      </span>
                    </Link>
                  ) : null}
                </div>
              </nav>

              {related.length > 0 ? (
                <section aria-label="Related articles" className="mt-8 border-t border-[var(--border-hairline)] pt-6">
                  <SectionHeading title="Related Articles" showIcon={false} />
                  <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                    {related.map((item) => (
                      <FeatureArticleCard
                        key={item.id}
                        article={item}
                        showExcerpt={false}
                        sizes="(max-width: 640px) 100vw, 340px"
                      />
                    ))}
                  </div>
                </section>
              ) : null}
            </article>

            <div className="space-y-6 lg:col-span-4">
              <AdSlot id={`article-sidebar-${article.slug}`} placement="article-sidebar" />
              <TrendingWidget articles={trending} title="Trending Now" />
              <CategoryDirectoryWidget
                categories={categories}
                activeSlug={article.category.slug}
              />
            </div>
          </div>
        </div>
      </main>

      <SiteFooter />
    </>
  );
}
