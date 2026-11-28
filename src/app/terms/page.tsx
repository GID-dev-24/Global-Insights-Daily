import type { Metadata } from 'next';
import Link from 'next/link';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { CategoryDirectoryWidget } from '@/components/sidebar/CategoryDirectoryWidget';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { getCategories, getSiteSettings } from '@/lib/content/repository';

export const metadata: Metadata = {
  title: 'Terms of Use',
  description:
    'Terms of use, informational limitations, contributor policies, and advertising disclosures for Global Insight Daily.',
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
              <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Terms of Use' }]} />
              <h1 className="font-display text-3xl font-extrabold text-[var(--ink-primary)]">
                Terms of Use
              </h1>
              <p className="mt-2 text-xs font-medium text-[var(--ink-muted)]">
                Last Updated: November 28, 2026
              </p>

              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-[var(--ink-secondary)]">
                <p>
                  Welcome to {settings.name}. {settings.demoNotice} By accessing or using this
                  website, you agree to these Terms of Use and our related editorial and privacy
                  policies.
                </p>

                <h2 className="pt-2 font-display text-lg font-bold text-[var(--ink-primary)]">
                  1. Informational Purpose &amp; No Professional Advice
                </h2>
                <p>
                  All articles, guides, and interactive utilities published on {settings.name} are
                  provided strictly for general informational and demonstration purposes. Nothing on
                  this site constitutes medical, financial, legal, investment, tax, or real estate
                  advice. Please review our{' '}
                  <Link href="/disclaimer" className="font-semibold text-[var(--accent)] hover:underline">
                    Disclaimer
                  </Link>{' '}
                  for full scope limitations.
                </p>

                <h2 className="pt-2 font-display text-lg font-bold text-[var(--ink-primary)]">
                  2. Editorial Standards &amp; Contributor Submissions
                </h2>
                <p>
                  Original articles and contributor inquiries are governed by our{' '}
                  <Link href="/editorial-policy" className="font-semibold text-[var(--accent)] hover:underline">
                    Editorial Policy
                  </Link>
                  ,{' '}
                  <Link href="/corrections-policy" className="font-semibold text-[var(--accent)] hover:underline">
                    Corrections Policy
                  </Link>
                  , and{' '}
                  <Link href="/write-for-us" className="font-semibold text-[var(--accent)] hover:underline">
                    Guest Posting Guidelines
                  </Link>
                  . Submitting a pitch does not guarantee publication or link placement.
                </p>

                <h2 className="pt-2 font-display text-lg font-bold text-[var(--ink-primary)]">
                  3. Interactive Demo Utilities
                </h2>
                <p>
                  Interactive SEO utilities under <code className="text-xs">/tools</code> operate
                  with deterministic client-side simulation datasets for demonstration purposes only
                  and are marked <code className="text-xs">noindex</code>. They must not be relied
                  upon as live search-engine telemetry or analytics data.
                </p>

                <h2 className="pt-2 font-display text-lg font-bold text-[var(--ink-primary)]">
                  4. Privacy, Cookies &amp; Advertising Disclosures
                </h2>
                <p>
                  Information on browser storage, cookies, and optional future advertising (when
                  explicitly enabled and consented) is detailed in our{' '}
                  <Link href="/privacy-policy" className="font-semibold text-[var(--accent)] hover:underline">
                    Privacy Policy
                  </Link>{' '}
                  and{' '}
                  <Link href="/cookie-policy" className="font-semibold text-[var(--accent)] hover:underline">
                    Cookie Policy
                  </Link>
                  .
                </p>

                <h2 className="pt-2 font-display text-lg font-bold text-[var(--ink-primary)]">
                  5. Permitted Use &amp; Intellectual Property
                </h2>
                <p>
                  Visitors may read, share links to, and browse all public sections freely.
                  Automated bulk scraping, unauthorized republication, or misrepresentation of
                  demonstration outputs is prohibited.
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
