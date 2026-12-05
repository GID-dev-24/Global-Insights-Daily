import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { StaticEditorialPage } from '@/components/layout/StaticEditorialPage';
import { TrendingWidget } from '@/components/sidebar/TrendingWidget';
import { ContactForm } from '@/components/ui/ContactForm';
import {
  getCategories,
  getContactPageConfig,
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
  const [page, settings, contactConfig, categories, trending] = await Promise.all([
    getStaticPageBySlug('contact-us'),
    getSiteSettings(),
    getContactPageConfig(),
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
          or send an inquiry using the form below.
        </p>
      ) : (
        <p className="mt-4 text-sm leading-relaxed text-[var(--ink-secondary)]">
          For editorial questions or corrections, review our{' '}
          <Link href="/corrections-policy" className="font-semibold text-[var(--accent)] underline">
            Corrections Policy
          </Link>
          .
        </p>
      )}

      <div className="mt-6">
        <ContactForm
          config={contactConfig}
          editorialEmail={settings.editorialEmail ?? undefined}
        />
      </div>
    </StaticEditorialPage>
  );
}
