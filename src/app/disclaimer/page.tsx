import { Suspense } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { StaticEditorialContent, StaticEditorialShell } from '@/components/layout/StaticEditorialPage';
import { ArticleDetailSkeleton } from '@/components/ui/Skeletons';
import {
  getBaseSiteSettings,
  getCategories,
  getStaticPageBySlug,
} from '@/lib/content/repository';
import { buildStaticPageMetadata } from '@/lib/seo/metadata';
import { deferBuildToRequestWhenWordPressConfigured } from '@/lib/wordpress/runtime';

export async function generateMetadata(): Promise<Metadata> {
  await deferBuildToRequestWhenWordPressConfigured();
  const page = await getStaticPageBySlug('disclaimer');
  return buildStaticPageMetadata(
    {
      path: '/disclaimer',
      title: page?.seoTitle ?? 'Disclaimer',
      description: page?.seoDescription ?? '',
      seo: page?.seo,
    },
    getBaseSiteSettings(),
  );
}

async function DisclaimerContent() {
  await deferBuildToRequestWhenWordPressConfigured();
  const [page, categories] = await Promise.all([
    getStaticPageBySlug('disclaimer'),
    getCategories(),
  ]);
  if (!page) notFound();

  return (
    <StaticEditorialContent
      breadcrumbLabel="Disclaimer"
      title={page.title}
      lastUpdated={page.lastUpdated}
      content={page.content}
      categories={categories}
    />
  );
}

export default function DisclaimerPage() {
  return (
    <StaticEditorialShell>
      <Suspense fallback={<ArticleDetailSkeleton />}>
        <DisclaimerContent />
      </Suspense>
    </StaticEditorialShell>
  );
}
