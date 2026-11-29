import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { StaticEditorialPage } from '@/components/layout/StaticEditorialPage';
import { TrendingWidget } from '@/components/sidebar/TrendingWidget';
import { ContactForm } from '@/components/ui/ContactForm';
import {
  getCategories,
  getSiteSettings,
  getStaticPageBySlug,
  getTrendingArticles,
} from '@/lib/content/repository';

export async function generateMetadata(): Promise<Metadata> {
  const page = await getStaticPageBySlug('contact-us');
  if (!page) return { title: 'Contact Us' };
  return {
    title: page.seoTitle,
    description: page.seoDescription,
  };
}

export default async function ContactUsPage() {
  const [page, settings, categories, trending] = await Promise.all([
    getStaticPageBySlug('contact-us'),
    getSiteSettings(),
    getCategories(),
    getTrendingArticles(5),
  ]);
  if (!page) notFound();

  return (
    <StaticEditorialPage
      breadcrumbLabel="Contact Us"
      title={page.title}
      content={page.content}
      categories={categories}
      sidebarTop={<TrendingWidget articles={trending} title="Trending Now" />}
    >
      {settings.editorialEmail ? (
        <p className="mt-4 text-sm leading-relaxed text-[var(--ink-secondary)]">
          For reader feedback, factual corrections, or guest post pitches, email{' '}
          <a
            href={`mailto:${settings.editorialEmail}`}
            className="font-semibold text-[var(--accent)] underline"
          >
            {settings.editorialEmail}
          </a>{' '}
          or validate an inquiry using the demonstration form below.
        </p>
      ) : (
        <p className="mt-4 text-sm leading-relaxed text-[var(--ink-secondary)]">
          Direct editorial email intake is not yet configured in this demonstration environment. Before production launch, set{' '}
          <code className="bg-[var(--bg-subtle)] px-1 py-0.5 text-xs">NEXT_PUBLIC_EDITORIAL_EMAIL</code>{' '}
          or configure it in Website Settings. For editorial standards, see our{' '}
          <Link href="/corrections-policy" className="font-semibold text-[var(--accent)] underline">
            Corrections Policy
          </Link>
          .
        </p>
      )}

      <div className="mt-6">
        <ContactForm />
      </div>
    </StaticEditorialPage>
  );
}
