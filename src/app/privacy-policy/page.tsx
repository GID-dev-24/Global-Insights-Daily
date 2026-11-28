import type { Metadata } from 'next';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { CategoryDirectoryWidget } from '@/components/sidebar/CategoryDirectoryWidget';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { getCategories, getSiteSettings } from '@/lib/content/repository';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: 'Privacy policy and local demonstration data practices for Global Insight Daily.',
};

export default async function PrivacyPolicyPage() {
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
              <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Privacy Policy' }]} />
              <h1 className="font-display text-3xl font-extrabold text-[var(--ink-primary)]">
                Privacy Policy
              </h1>
              <p className="mt-2 text-xs font-medium text-[var(--ink-muted)]">
                Effective Date: November 28, 2026
              </p>

              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-[var(--ink-secondary)]">
                <p>
                  {settings.name} operates in demonstration mode without user accounts, external analytics trackers, advertising cookies, or third-party data brokers.
                </p>
                <h2 className="pt-2 font-display text-lg font-bold text-[var(--ink-primary)]">
                  Information Handling
                </h2>
                <p>
                  Search queries entered on this site filter local editorial content directly within the application. Contact form entries are validated solely in your browser to demonstrate form accessibility and do not transmit data externally.
                </p>
                <h2 className="pt-2 font-display text-lg font-bold text-[var(--ink-primary)]">
                  External Share Links
                </h2>
                <p>
                  Selecting external social sharing buttons on article pages opens third-party platforms governed by their respective privacy policies. Copying an article link uses your browser clipboard API only upon explicit click.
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
