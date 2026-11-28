import type { Metadata } from 'next';
import Link from 'next/link';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { CategoryDirectoryWidget } from '@/components/sidebar/CategoryDirectoryWidget';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { getCategories, getSiteSettings } from '@/lib/content/repository';

export const metadata: Metadata = {
  title: 'Disclaimer',
  description: 'Editorial and informational disclaimer covering health, finance, real estate, legal, and demo tool content on Global Insight Daily.',
};

export default async function DisclaimerPage() {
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
              <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Disclaimer' }]} />
              <h1 className="font-display text-3xl font-extrabold text-[var(--ink-primary)]">
                Editorial &amp; Informational Disclaimer
              </h1>
              <p className="mt-2 text-xs font-medium text-[var(--ink-muted)]">
                Last Updated: November 28, 2026
              </p>

              <div className="mt-6 space-y-5 text-[15px] leading-relaxed text-[var(--ink-secondary)]">
                <p>
                  All articles, guides, and resources published on {settings.name} are provided strictly for general informational and educational purposes.
                </p>

                <h2 className="pt-2 font-display text-lg font-bold text-[var(--ink-primary)]">
                  Health &amp; Wellness Information
                </h2>
                <p>
                  Content in our Health and Food &amp; Recipe sections is not medical advice, diagnosis, or treatment. Always consult a qualified healthcare professional regarding any medical condition, medication, nutrition plan, or exercise program.
                </p>

                <h2 className="pt-2 font-display text-lg font-bold text-[var(--ink-primary)]">
                  Financial, Business, Cryptocurrency &amp; Real Estate Topics
                </h2>
                <p>
                  Reporting and analysis across Business, Personal Finance, Cryptocurrency, and Real Estate do not constitute financial, investment, tax, or legal advice. Consult licensed professionals before making financial, property, or tax decisions.
                </p>

                <h2 className="pt-2 font-display text-lg font-bold text-[var(--ink-primary)]">
                  Demonstration SEO Tools
                </h2>
                <p>
                  The utilities under{' '}
                  <Link href="/tools" className="font-semibold text-[var(--accent)] underline">
                    /tools
                  </Link>{' '}
                  currently operate in demonstration mode using deterministic simulated outputs and must not be relied upon as live website audit measurements.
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
