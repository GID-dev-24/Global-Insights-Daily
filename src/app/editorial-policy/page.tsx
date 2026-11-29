import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { StaticEditorialPage } from '@/components/layout/StaticEditorialPage';
import { getCategories, getStaticPageBySlug } from '@/lib/content/repository';

export async function generateMetadata(): Promise<Metadata> {
  const page = await getStaticPageBySlug('editorial-policy');
  if (!page) return { title: 'Editorial Policy' };
  return {
    title: page.seoTitle,
    description: page.seoDescription,
  };
}

export default async function EditorialPolicyPage() {
  const [page, categories] = await Promise.all([
    getStaticPageBySlug('editorial-policy'),
    getCategories(),
  ]);
  if (!page) notFound();

  return (
    <StaticEditorialPage
      breadcrumbLabel="Editorial Policy"
      title={page.title}
      content={page.content}
      categories={categories}
    />
  );
}
