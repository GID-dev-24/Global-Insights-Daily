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
  const page = await getStaticPageBySlug('editorial-policy');
  return buildStaticPageMetadata(
    {
      path: '/editorial-policy',
      title: page?.seoTitle ?? 'Editorial Policy',
      description: page?.seoDescription ?? '',
      seo: page?.seo,
    },
    getBaseSiteSettings(),
  );
}

async function EditorialPolicyContent() {
  await deferBuildToRequestWhenWordPressConfigured();
  const [page, categories] = await Promise.all([
    getStaticPageBySlug('editorial-policy'),
    getCategories(),
  ]);
  if (!page) notFound();

  return (
    <StaticEditorialContent
      breadcrumbLabel="Editorial Policy"
      title={page.title}
      content={page.content}
      categories={categories}
    />
  );
}

export default function EditorialPolicyPage() {
  return (
    <StaticEditorialShell>
      <Suspense fallback={<ArticleDetailSkeleton />}>
        <EditorialPolicyContent />
      </Suspense>
    </StaticEditorialShell>
  );
}
