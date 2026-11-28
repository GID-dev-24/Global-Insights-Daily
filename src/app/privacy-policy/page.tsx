import type { Metadata } from 'next';
import Link from 'next/link';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { CategoryDirectoryWidget } from '@/components/sidebar/CategoryDirectoryWidget';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { getCategories, getSiteSettings } from '@/lib/content/repository';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: 'Privacy policy describing data handling, cookies, user choices, and future advertising disclosures on Global Insight Daily.',
};

export default async function PrivacyPolicyPage() {
  const [settings, categories] = await Promise.all([
    getSiteSettings(),
    getCategories(),
  ]);

  const adsConfigured =
    Boolean(settings.adsensePublisherId) && settings.adsenseConsentReady;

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
                Last Updated: November 28, 2026
              </p>

              <div className="mt-6 space-y-5 text-[15px] leading-relaxed text-[var(--ink-secondary)]">
                <p>
                  {settings.name} respects visitor privacy. This policy explains what information is processed when you read articles, browse categories, or interact with tools on this website.
                </p>

                <h2 className="pt-2 font-display text-lg font-bold text-[var(--ink-primary)]">
                  1. Current Data Processing &amp; Local Interactions
                </h2>
                <p>
                  In its current configuration, {settings.name} does not require user accounts, collect payment information, or operate third-party behavioral analytics trackers. Search inputs filter local article content in your session, and form validations on our Contact Us page run strictly inside your browser without storing submissions on external servers.
                </p>

                <h2 className="pt-2 font-display text-lg font-bold text-[var(--ink-primary)]">
                  2. Cookies &amp; Browser Storage
                </h2>
                <p>
                  We use minimal browser storage solely to remember your acknowledgment of our privacy notice. For full details, please review our{' '}
                  <Link href="/cookie-policy" className="font-semibold text-[var(--accent)] underline">
                    Cookie Policy
                  </Link>
                  .
                </p>

                <h2 className="pt-2 font-display text-lg font-bold text-[var(--ink-primary)]">
                  3. Google Advertising &amp; Third-Party Disclosures
                </h2>
                {adsConfigured ? (
                  <p>
                    Where Google AdSense advertising is enabled, third-party vendors, including Google, may use cookies or device identifiers to serve ads based on a user&rsquo;s prior visits to this website or other websites. Visitors in the EEA, UK, and Switzerland are presented consent choices through a Google-certified Consent Management Platform (CMP), and users may also manage personalized advertising via Google Ads Settings.
                  </p>
                ) : (
                  <p>
                    Google AdSense advertising scripts and third-party ad cookies are currently disabled on this site. If advertising services are activated in the future after publisher approval, Google and its partners may use cookies to serve and measure advertisements subject to applicable consent choices (including Google-certified CMP requirements in the EEA, UK, and Switzerland), and this policy will reflect those active services.
                  </p>
                )}

                <h2 className="pt-2 font-display text-lg font-bold text-[var(--ink-primary)]">
                  4. Your Choices &amp; Contact
                </h2>
                <p>
                  You can clear cookies or browser storage at any time via your browser settings. Questions about this policy may be directed through our{' '}
                  <Link href="/contact-us" className="font-semibold text-[var(--accent)] underline">
                    Contact Us
                  </Link>{' '}
                  page{settings.editorialEmail ? ` or by emailing ${settings.editorialEmail}` : ''}.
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
