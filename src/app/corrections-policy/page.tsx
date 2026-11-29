import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { StaticEditorialPage } from '@/components/layout/StaticEditorialPage';
import { getCategories, getStaticPageBySlug } from '@/lib/content/repository';

export async function generateMetadata(): Promise<Metadata> {
  const page = await getStaticPageBySlug('corrections-policy');
  if (!page) return { title: 'Corrections Policy' };
  return {
    title: page.seoTitle,
    description: page.seoDescription,
  };
}

export default async function CorrectionsPolicyPage() {
  const [page, categories] = await Promise.all([
    getStaticPageBySlug('corrections-policy'),
    getCategories(),
  ]);
  if (!page) notFound();

  return (
    <StaticEditorialPage
      breadcrumbLabel="Corrections Policy"
      title={page.title}
      content={page.content}
      categories={categories}
    />
  );
}
