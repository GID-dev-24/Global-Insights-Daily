import type { Metadata } from 'next';
import Link from 'next/link';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { CategoryDirectoryWidget } from '@/components/sidebar/CategoryDirectoryWidget';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { getCategories, getSiteSettings } from '@/lib/content/repository';

export const metadata: Metadata = {
  title: 'Editorial Policy',
  description: 'Editorial standards for originality, sourcing, fact-checking, AI review, sponsorship disclosure, and independence at Global Insight Daily.',
};

export default async function EditorialPolicyPage() {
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
              <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Editorial Policy' }]} />
              <h1 className="font-display text-3xl font-extrabold text-[var(--ink-primary)]">
                Editorial Policy
              </h1>

              <div className="mt-6 space-y-5 text-[15px] leading-relaxed text-[var(--ink-secondary)]">
                <p>
                  {settings.name} is committed to clear, accurate, reader-focused publishing across all editorial categories. Every piece is held to the following standards before publication.
                </p>

                <h2 className="pt-2 font-display text-lg font-bold text-[var(--ink-primary)]">
                  Originality &amp; Attribution
                </h2>
                <p>
                  Published articles must be original work. Plagiarism, spun rewrites, and previously published duplicates are prohibited. All external images and data visualizations require verifiable licensing or explicit permission with clear attribution.
                </p>

                <h2 className="pt-2 font-display text-lg font-bold text-[var(--ink-primary)]">
                  Sourcing &amp; Fact-Checking
                </h2>
                <p>
                  Factual claims, statistics, and technical specifications must be grounded in primary documentation, peer-reviewed research, or official public records. Health, finance, legal, and safety topics undergo heightened editorial review and carry clear informational disclaimers.
                </p>

                <h2 className="pt-2 font-display text-lg font-bold text-[var(--ink-primary)]">
                  AI-Assisted Content Review
                </h2>
                <p>
                  Automated tools may never replace human editorial judgment. Any draft assisted by software tooling undergoes full human verification for accuracy, originality, tone, and usefulness before publication; unreviewed automated filler is rejected.
                </p>

                <h2 className="pt-2 font-display text-lg font-bold text-[var(--ink-primary)]">
                  Sponsorship Disclosure &amp; Editorial Independence
                </h2>
                <p>
                  Editorial decisions remain independent of commercial advertisers. Any compensated, sponsored, or promotional link or placement must be explicitly disclosed to readers and qualified with <code className="bg-[var(--bg-subtle)] px-1 py-0.5 text-xs">sponsored</code> or <code className="bg-[var(--bg-subtle)] px-1 py-0.5 text-xs">nofollow</code> link attributes.
                </p>

                <h2 className="pt-2 font-display text-lg font-bold text-[var(--ink-primary)]">
                  Author Accountability
                </h2>
                <p>
                  Contributors publish under dedicated category-specific author profiles and remain accountable for the accuracy of their reporting. See also our{' '}
                  <Link href="/corrections-policy" className="font-semibold text-[var(--accent)] underline">
                    Corrections Policy
                  </Link>{' '}
                  and{' '}
                  <Link href="/write-for-us" className="font-semibold text-[var(--accent)] underline">
                    Guest Posting Guidelines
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
