import type { Metadata } from 'next';
import Link from 'next/link';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { CategoryDirectoryWidget } from '@/components/sidebar/CategoryDirectoryWidget';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { getCategories, getSiteSettings } from '@/lib/content/repository';

export const metadata: Metadata = {
  title: 'Cookie Policy',
  description: 'Information on essential browser storage, consent preferences, and future advertising cookies on Global Insight Daily.',
};

export default async function CookiePolicyPage() {
  const [settings, categories] = await Promise.all([
    getSiteSettings(),
    getCategories(),
  ]);

  const adsEnabled =
    Boolean(settings.adsensePublisherId) && settings.adsenseConsentReady;

  return (
    <>
      <SiteHeader />

      <main id="main-content" className="flex-1 py-6">
        <div className="editorial-container">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <article className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-8 lg:col-span-8">
              <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Cookie Policy' }]} />
              <h1 className="font-display text-3xl font-extrabold text-[var(--ink-primary)]">
                Cookie Policy
              </h1>
              <p className="mt-2 text-xs font-medium text-[var(--ink-muted)]">
                Last Updated: November 28, 2026
              </p>

              <div className="mt-6 space-y-5 text-[15px] leading-relaxed text-[var(--ink-secondary)]">
                <p>
                  This Cookie Policy explains how {settings.name} handles cookies and local browser storage.
                </p>

                <h2 className="pt-2 font-display text-lg font-bold text-[var(--ink-primary)]">
                  Essential Storage Currently Used
                </h2>
                <p>
                  We store a minimal preference flag in your browser&rsquo;s <code className="bg-[var(--bg-subtle)] px-1 py-0.5 text-xs">localStorage</code> solely to remember whether you dismissed our privacy notice. No tracking identifiers or cross-site advertising cookies are set in the default demonstration state.
                </p>

                <h2 className="pt-2 font-display text-lg font-bold text-[var(--ink-primary)]">
                  Advertising &amp; Consent Management Status
                </h2>
                <p>
                  {adsEnabled
                    ? 'Advertising services are configured with consent gating. Visitors in the EEA, UK, and Switzerland must be served a Google-certified Consent Management Platform (CMP) via Google Privacy & Messaging before personalized ads load.'
                    : 'Third-party advertising and analytics cookies are currently inactive. Before enabling Google AdSense in regions requiring consent (such as the EEA, UK, and Switzerland), the publisher must configure Google Privacy & Messaging or another Google-certified CMP.'}
                </p>

                <h2 className="pt-2 font-display text-lg font-bold text-[var(--ink-primary)]">
                  Managing Browser Controls
                </h2>
                <p>
                  You can block or delete cookies and site storage through your web browser settings at any time. See also our{' '}
                  <Link href="/privacy-policy" className="font-semibold text-[var(--accent)] underline">
                    Privacy Policy
                  </Link>
                  .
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
