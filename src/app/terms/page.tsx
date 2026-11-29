import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { StaticEditorialPage } from '@/components/layout/StaticEditorialPage';
import { getCategories, getStaticPageBySlug } from '@/lib/content/repository';

export async function generateMetadata(): Promise<Metadata> {
  const page = await getStaticPageBySlug('terms');
  if (!page) return { title: 'Terms of Use' };
  return {
    title: page.seoTitle,
    description: page.seoDescription,
  };
}

export default async function TermsPage() {
  const [page, categories] = await Promise.all([
    getStaticPageBySlug('terms'),
    getCategories(),
  ]);
  if (!page) notFound();

  return (
    <StaticEditorialPage
      breadcrumbLabel="Terms of Use"
      title={page.title}
      lastUpdated={page.lastUpdated}
      content={page.content}
      categories={categories}
    />
  );
}
