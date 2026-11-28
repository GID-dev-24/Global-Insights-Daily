import type { Metadata } from 'next';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { CategoryDirectoryWidget } from '@/components/sidebar/CategoryDirectoryWidget';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { getCategories, getSiteSettings } from '@/lib/content/repository';

export const metadata: Metadata = {
  title: 'Terms of Use',
  description: 'Terms of use for the Global Insight Daily editorial publication demonstration.',
};

export default async function TermsPage() {
  const [settings, categories] = await Promise.all([
    getSiteSettings(),
    getCategories(),
  ]);

  return (
    <>
      <SiteHeader />

      <main id="main-content" className="flex-1 py-6">
        <div className="editorial-container">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <article className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-8 lg:col-span-8">
              <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Terms' }]} />
              <h1 className="font-display text-3xl font-extrabold text-[var(--ink-primary)]">
                Terms of Use
              </h1>
              <p className="mt-2 text-xs font-medium text-[var(--ink-muted)]">
                Last Updated: November 28, 2026
              </p>

              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-[var(--ink-secondary)]">
                <p>
                  Welcome to {settings.name}. {settings.demoNotice}
                </p>
                <h2 className="pt-2 font-display text-lg font-bold text-[var(--ink-primary)]">
                  Editorial Demonstration Scope
                </h2>
                <p>
                  Articles, author profiles, and category digests displayed in this edition are original sample materials prepared for editorial design and frontend architecture demonstration. They do not constitute financial, medical, or legal advice.
                </p>
                <h2 className="pt-2 font-display text-lg font-bold text-[var(--ink-primary)]">
                  Permitted Evaluation Use
                </h2>
                <p>
                  Visitors may browse, search, and inspect all routes, category archives, and interactive controls freely. Automated scraping or unauthorized redistribution of assets outside evaluation is prohibited.
                </p>
              </div>
            </article>

            <div className="lg:col-span-4">
              <CategoryDirectoryWidget categories={categories} />
            </div>
          </div>
        </div>
      </main>

      <SiteFooter />
    </>
  );
}
