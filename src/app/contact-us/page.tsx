import type { Metadata } from 'next';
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
  description: 'Contact the Global Insight Daily editorial desk with feedback, corrections, or general inquiries.',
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
              <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)]">
                Have a reader question, editorial suggestion, or correction note for {settings.name}? Reach our demonstration desk at{' '}
                <span className="font-semibold text-[var(--ink-primary)]">{settings.editorialEmail}</span>{' '}
                or test the validated contact form below.
              </p>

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
