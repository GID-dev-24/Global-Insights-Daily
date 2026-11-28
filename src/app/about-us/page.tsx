import type { Metadata } from 'next';
import Link from 'next/link';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { CategoryDirectoryWidget } from '@/components/sidebar/CategoryDirectoryWidget';
import { TrendingWidget } from '@/components/sidebar/TrendingWidget';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import {
  getAuthors,
  getCategories,
  getSiteSettings,
  getTrendingArticles,
} from '@/lib/content/repository';

export const metadata: Metadata = {
  title: 'About Us',
  description: 'About Global Insight Daily, our editorial standards, coverage sections, and contributor profiles.',
};

export default async function AboutUsPage() {
  const [settings, authors, categories, trending] = await Promise.all([
    getSiteSettings(),
    getAuthors(),
    getCategories(),
    getTrendingArticles(5),
  ]);

  return (
    <>
      <SiteHeader />

      <main id="main-content" className="flex-1 py-6">
        <div className="editorial-container">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <article className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-8 lg:col-span-8">
              <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'About Us' }]} />
              <h1 className="font-display text-3xl font-extrabold text-[var(--ink-primary)]">
                About {settings.name}
              </h1>
              <p className="mt-4 text-base leading-relaxed text-[var(--ink-secondary)]">
                {settings.description}
              </p>

              <h2 className="mt-6 font-display text-xl font-bold text-[var(--ink-primary)]">
                Editorial Standards &amp; Coverage
              </h2>
              <p className="mt-2.5 text-[15px] leading-relaxed text-[var(--ink-secondary)]">
                Structured across {categories.length} core editorial categories, Global Insight Daily focuses on clear explainers, practical guides, and source-grounded industry analysis. Read our{' '}
                <Link href="/editorial-policy" className="font-semibold text-[var(--accent)] underline">
                  Editorial Policy
                </Link>{' '}
                and{' '}
                <Link href="/corrections-policy" className="font-semibold text-[var(--accent)] underline">
                  Corrections Policy
                </Link>{' '}
                for full details on sourcing and review standards.
              </p>
              <p className="mt-2.5 text-[15px] leading-relaxed text-[var(--ink-secondary)]">
                {settings.demoNotice} Contributor profiles listed below are demonstration profiles assigned to single parent categories and should be replaced with verified editorial staff profiles prior to commercial launch.
              </p>

              <h2 className="mt-8 font-display text-xl font-bold text-[var(--ink-primary)]">
                Section Contributors (Demo Profiles)
              </h2>
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                {authors.map((author) => (
                  <div
                    key={author.id}
                    className="border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-4"
                  >
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--accent)]">
                      {author.category.name}
                    </p>
                    <h3 className="mt-0.5 font-display text-base font-bold text-[var(--ink-primary)]">
                      <Link href={`/author/${author.slug}`} className="hover:text-[var(--accent)]">
                        {author.name}
                      </Link>
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                      {author.biography}
                    </p>
                  </div>
                ))}
              </div>
            </article>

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
