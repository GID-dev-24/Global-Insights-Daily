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
  const page = await getStaticPageBySlug('terms');
  return buildStaticPageMetadata(
    {
      path: '/terms',
      title: page?.seoTitle ?? 'Terms of Use',
      description: page?.seoDescription ?? '',
      seo: page?.seo,
    },
    getBaseSiteSettings(),
  );
}

async function TermsContent() {
  await deferBuildToRequestWhenWordPressConfigured();
  const [page, categories] = await Promise.all([
    getStaticPageBySlug('terms'),
    getCategories(),
  ]);
  if (!page) notFound();

  return (
    <StaticEditorialContent
      breadcrumbLabel="Terms of Use"
      title={page.title}
      lastUpdated={page.lastUpdated}
      content={page.content}
      categories={categories}
    />
  );
}

export default function TermsPage() {
  return (
    <StaticEditorialShell>
      <Suspense fallback={<ArticleDetailSkeleton />}>
        <TermsContent />
      </Suspense>
    </StaticEditorialShell>
  );
}
