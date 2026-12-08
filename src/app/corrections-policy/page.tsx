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
  const page = await getStaticPageBySlug('corrections-policy');
  return buildStaticPageMetadata(
    {
      path: '/corrections-policy',
      title: page?.seoTitle ?? 'Corrections Policy',
      description: page?.seoDescription ?? '',
      seo: page?.seo,
    },
    getBaseSiteSettings(),
  );
}

async function CorrectionsPolicyContent() {
  await deferBuildToRequestWhenWordPressConfigured();
  const [page, categories] = await Promise.all([
    getStaticPageBySlug('corrections-policy'),
    getCategories(),
  ]);
  if (!page) notFound();

  return (
    <StaticEditorialContent
      breadcrumbLabel="Corrections Policy"
      title={page.title}
      content={page.content}
      categories={categories}
    />
  );
}

export default function CorrectionsPolicyPage() {
  return (
    <StaticEditorialShell>
      <Suspense fallback={<ArticleDetailSkeleton />}>
        <CorrectionsPolicyContent />
      </Suspense>
    </StaticEditorialShell>
  );
}
