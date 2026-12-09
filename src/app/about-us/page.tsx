import { Suspense } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { StaticEditorialContent, StaticEditorialShell } from '@/components/layout/StaticEditorialPage';
import { TrendingWidget } from '@/components/sidebar/TrendingWidget';
import { ArticleDetailSkeleton } from '@/components/ui/Skeletons';
import {
  getBaseSiteSettings,
  getCategories,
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
  const [page, categories, trending] = await Promise.all([
    getStaticPageBySlug('about-us'),
    getCategories(),
    getTrendingArticles(5),
  ]);
  if (!page) notFound();

  return (
    <StaticEditorialContent
      breadcrumbLabel="About Us"
      title={page.title}
      lastUpdated={page.lastUpdated}
      content={page.content}
      categories={categories}
      sidebarTop={<TrendingWidget articles={trending} title="Trending Now" />}
    />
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
