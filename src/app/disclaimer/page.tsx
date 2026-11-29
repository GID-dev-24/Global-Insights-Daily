import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { StaticEditorialPage } from '@/components/layout/StaticEditorialPage';
import { getCategories, getStaticPageBySlug } from '@/lib/content/repository';

export async function generateMetadata(): Promise<Metadata> {
  const page = await getStaticPageBySlug('disclaimer');
  if (!page) return { title: 'Disclaimer' };
  return {
    title: page.seoTitle,
    description: page.seoDescription,
  };
}

export default async function DisclaimerPage() {
  const [page, categories] = await Promise.all([
    getStaticPageBySlug('disclaimer'),
    getCategories(),
  ]);
  if (!page) notFound();

  return (
    <StaticEditorialPage
      breadcrumbLabel="Disclaimer"
      title={page.title}
      lastUpdated={page.lastUpdated}
      content={page.content}
      categories={categories}
    />
  );
}
