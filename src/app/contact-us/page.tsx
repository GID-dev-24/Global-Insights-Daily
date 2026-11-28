import type { Metadata } from 'next';
import Link from 'next/link';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { CategoryDirectoryWidget } from '@/components/sidebar/CategoryDirectoryWidget';
import { TrendingWidget } from '@/components/sidebar/TrendingWidget';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { ContactForm } from '@/components/ui/ContactForm';
import {
  getCategories,
  getSiteSettings,
  getTrendingArticles,
} from '@/lib/content/repository';

export const metadata: Metadata = {
  title: 'Contact Us',
  description: 'Contact Global Insight Daily for editorial questions, corrections, or guest post inquiries.',
};

export default async function ContactUsPage() {
  const [settings, categories, trending] = await Promise.all([
    getSiteSettings(),
    getCategories(),
    getTrendingArticles(5),
  ]);

  return (
    <>
      <SiteHeader />

      <main id="main-content" className="flex-1 py-6">
        <div className="editorial-container">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <section className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-8 lg:col-span-8">
              <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Contact Us' }]} />
              <h1 className="font-display text-3xl font-extrabold text-[var(--ink-primary)]">
                Contact the Editorial Desk
              </h1>
              {settings.editorialEmail ? (
                <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)]">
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
                <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)]">
                  Direct editorial email intake is not yet configured in this demonstration environment. Before production launch, set{' '}
                  <code className="bg-[var(--bg-subtle)] px-1 py-0.5 text-xs">NEXT_PUBLIC_EDITORIAL_EMAIL</code>{' '}
                  or connect a verified mail endpoint. For editorial standards, see our{' '}
                  <Link href="/corrections-policy" className="font-semibold text-[var(--accent)] underline">
                    Corrections Policy
                  </Link>
                  .
                </p>
              )}

              <div className="mt-6">
                <ContactForm />
              </div>
            </section>

            <div className="space-y-6 lg:col-span-4">
              <TrendingWidget articles={trending} title="Trending Now" />
              <CategoryDirectoryWidget categories={categories} />
            </div>
          </div>
        </div>
      </main>

      <SiteFooter />
    </>
  );
}
