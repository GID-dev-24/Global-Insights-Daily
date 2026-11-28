import type { Metadata } from 'next';
import Link from 'next/link';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { CategoryDirectoryWidget } from '@/components/sidebar/CategoryDirectoryWidget';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { getCategories, getSiteSettings } from '@/lib/content/repository';

export const metadata: Metadata = {
  title: 'Corrections Policy',
  description: 'How readers can report errors and how Global Insight Daily verifies and publishes factual corrections.',
};

export default async function CorrectionsPolicyPage() {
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
              <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Corrections Policy' }]} />
              <h1 className="font-display text-3xl font-extrabold text-[var(--ink-primary)]">
                Corrections Policy
              </h1>

              <div className="mt-6 space-y-5 text-[15px] leading-relaxed text-[var(--ink-secondary)]">
                <p>
                  Accuracy is fundamental to {settings.name}. When an error occurs in a headline, statistic, attribution, or body paragraph, our editorial desk aims to verify and correct it promptly and transparently.
                </p>

                <h2 className="pt-2 font-display text-lg font-bold text-[var(--ink-primary)]">
                  How We Handle Corrections
                </h2>
                <ul className="list-disc space-y-2 pl-6">
                  <li>
                    <strong>Substantive Factual Corrections:</strong> Material errors affecting meaning, figures, or attribution are corrected directly in the article and accompanied by a dated correction note.
                  </li>
                  <li>
                    <strong>Clarifications:</strong> When phrasing is factually accurate but ambiguous, editors refine the sentence for clarity without altering the factual record.
                  </li>
                  <li>
                    <strong>Minor Typographical Fixes:</strong> Spelling or formatting fixes that do not alter meaning may be updated silently.
                  </li>
                </ul>

                <h2 className="pt-2 font-display text-lg font-bold text-[var(--ink-primary)]">
                  How to Report an Error
                </h2>
                <p>
                  To flag a potential inaccuracy, please share the article URL, the passage in question, and a verifiable primary source via our{' '}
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
