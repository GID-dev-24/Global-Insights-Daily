import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { StaticEditorialContent, StaticEditorialShell } from '@/components/layout/StaticEditorialPage';
import { TrendingWidget } from '@/components/sidebar/TrendingWidget';
import { ArticleDetailSkeleton } from '@/components/ui/Skeletons';
import {
  getAuthors,
  getBaseSiteSettings,
  getCategories,
  getSiteSettings,
  getStaticPageBySlug,
  getTrendingArticles,
} from '@/lib/content/repository';
import { buildStaticPageMetadata } from '@/lib/seo/metadata';
import { deferBuildToRequestWhenWordPressConfigured } from '@/lib/wordpress/runtime';

export async function generateMetadata(): Promise<Metadata> {
  await deferBuildToRequestWhenWordPressConfigured();
  const page = await getStaticPageBySlug('about-us');
  return buildStaticPageMetadata(
    {
      path: '/about-us',
      title: page?.seoTitle ?? 'About Us',
      description: page?.seoDescription ?? '',
      seo: page?.seo,
    },
    getBaseSiteSettings(),
  );
}

async function AboutUsContent() {
  await deferBuildToRequestWhenWordPressConfigured();
  const [page, settings, authors, categories, trending] = await Promise.all([
    getStaticPageBySlug('about-us'),
    getSiteSettings(),
    getAuthors(),
    getCategories(),
    getTrendingArticles(5),
  ]);
  if (!page) notFound();

  return (
    <StaticEditorialContent
      breadcrumbLabel="About Us"
      title={page.title}
      lastUpdated={page.lastUpdated}
      content={[]}
      categories={categories}
      sidebarTop={<TrendingWidget articles={trending} title="Trending Now" />}
    >
      <p className="mt-4 text-base leading-relaxed text-[var(--ink-secondary)]">
        {settings.description}
      </p>

      <div className="mt-6 space-y-5 text-[15px] leading-relaxed text-[var(--ink-secondary)]">
        <p>
          Structured across {categories.length} core editorial categories, {settings.name} focuses on clear explainers, practical guides, and source-grounded industry analysis. Read our{' '}
          <Link href="/editorial-policy" className="font-semibold text-[var(--accent)] underline">
            Editorial Policy
          </Link>{' '}
          and{' '}
          <Link href="/corrections-policy" className="font-semibold text-[var(--accent)] underline">
            Corrections Policy
          </Link>{' '}
          for full details on sourcing and review standards.
        </p>
      </div>

      <h2 className="mt-8 font-display text-xl font-bold text-[var(--ink-primary)]">
        Editorial Contributors
      </h2>
      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
        {authors.map((author) => (
          <div
            key={author.id}
            className="border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-4"
          >
            <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--accent)]">
              {author.category.name}
            </p>
            <h3 className="mt-0.5 font-display text-base font-bold text-[var(--ink-primary)]">
              <Link href={`/author/${author.slug}`} className="hover:text-[var(--accent)]">
                {author.name}
              </Link>
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
              {author.biography}
            </p>
          </div>
        ))}
      </div>
    </StaticEditorialContent>
  );
}

export default function AboutUsPage() {
  return (
    <StaticEditorialShell>
      <Suspense fallback={<ArticleDetailSkeleton />}>
        <AboutUsContent />
      </Suspense>
    </StaticEditorialShell>
  );
}
