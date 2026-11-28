import type { Metadata } from 'next';
import Link from 'next/link';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import {
  getArticles,
  getAuthors,
  getCategories,
  getTags,
} from '@/lib/content/repository';

export const metadata: Metadata = {
  title: 'Editorial Sitemap',
  description: 'Complete directory of Global Insight Daily categories, articles, authors, and topic tags.',
};

export default async function HtmlSitemapPage() {
  const [categories, articles, authors, tags] = await Promise.all([
    getCategories(),
    getArticles(),
    getAuthors(),
    getTags(),
  ]);

  return (
    <>
      <SiteHeader />

      <main id="main-content" className="flex-1 py-6">
        <div className="editorial-container">
          <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-8">
            <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Sitemap' }]} />
            <h1 className="font-display text-3xl font-extrabold text-[var(--ink-primary)]">
              Publication Sitemap
            </h1>
            <p className="mt-2 text-sm text-[var(--ink-secondary)] tabular-nums">
              Complete index covering {categories.length} sections, {articles.length} articles, {authors.length} authors, and {tags.length} topic tags.
            </p>

            <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-3">
              <section>
                <h2 className="mb-3 border-b border-[var(--border-hairline)] pb-2 font-display text-base font-bold text-[var(--ink-primary)]">
                  Sections ({categories.length})
                </h2>
                <ul className="space-y-1.5 text-sm">
                  {categories.map((cat) => (
                    <li key={cat.slug} className="flex items-center justify-between">
                      <Link href={`/category/${cat.slug}`} className="text-[var(--ink-secondary)] hover:text-[var(--accent)]">
                        {cat.name}
                      </Link>
                      <span className="text-xs font-semibold text-[var(--ink-muted)] tabular-nums">
                        ({cat.articleCount})
                      </span>
                    </li>
                  ))}
                </ul>
              </section>

              <section>
                <h2 className="mb-3 border-b border-[var(--border-hairline)] pb-2 font-display text-base font-bold text-[var(--ink-primary)]">
                  Authors ({authors.length})
                </h2>
                <ul className="space-y-1.5 text-sm">
                  {authors.map((author) => (
                    <li key={author.slug} className="flex items-center justify-between">
                      <Link href={`/author/${author.slug}`} className="text-[var(--ink-secondary)] hover:text-[var(--accent)]">
                        {author.name}
                      </Link>
                      <span className="text-xs font-semibold text-[var(--ink-muted)] tabular-nums">
                        ({author.articleCount})
                      </span>
                    </li>
                  ))}
                </ul>

                <h2 className="mb-3 mt-8 border-b border-[var(--border-hairline)] pb-2 font-display text-base font-bold text-[var(--ink-primary)]">
                  Key Pages
                </h2>
                <ul className="space-y-1.5 text-sm">
                  <li><Link href="/" className="text-[var(--ink-secondary)] hover:text-[var(--accent)]">Home</Link></li>
                  <li><Link href="/search" className="text-[var(--ink-secondary)] hover:text-[var(--accent)]">Search</Link></li>
                  <li><Link href="/about-us" className="text-[var(--ink-secondary)] hover:text-[var(--accent)]">About Us</Link></li>
                  <li><Link href="/write-for-us" className="text-[var(--ink-secondary)] hover:text-[var(--accent)]">Write for Us</Link></li>
                  <li><Link href="/tools" className="text-[var(--ink-secondary)] hover:text-[var(--accent)]">SEO Tools Hub</Link></li>
                  <li><Link href="/tools/da-pa-checker" className="text-[var(--ink-secondary)] hover:text-[var(--accent)]">Free DA PA Checker</Link></li>
                  <li><Link href="/tools/google-index-checker" className="text-[var(--ink-secondary)] hover:text-[var(--accent)]">Google Index Checker</Link></li>
                  <li><Link href="/tools/website-traffic-checker" className="text-[var(--ink-secondary)] hover:text-[var(--accent)]">Website Traffic Checker</Link></li>
                  <li><Link href="/tools/xml-sitemap-generator" className="text-[var(--ink-secondary)] hover:text-[var(--accent)]">XML Sitemap Generator</Link></li>
                  <li><Link href="/contact-us" className="text-[var(--ink-secondary)] hover:text-[var(--accent)]">Contact Us</Link></li>
                  <li><Link href="/privacy-policy" className="text-[var(--ink-secondary)] hover:text-[var(--accent)]">Privacy Policy</Link></li>
                  <li><Link href="/terms" className="text-[var(--ink-secondary)] hover:text-[var(--accent)]">Terms</Link></li>
                </ul>
              </section>

              <section>
                <h2 className="mb-3 border-b border-[var(--border-hairline)] pb-2 font-display text-base font-bold text-[var(--ink-primary)]">
                  Topics ({tags.length})
                </h2>
                <div className="flex flex-wrap gap-2">
                  {tags.map((tag) => (
                    <Link
                      key={tag.slug}
                      href={`/tag/${tag.slug}`}
                      className="rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-2 py-1 text-xs font-medium text-[var(--ink-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                    >
                      #{tag.name} ({tag.articleCount})
                    </Link>
                  ))}
                </div>
              </section>
            </div>

            <section className="mt-10 border-t border-[var(--border-hairline)] pt-6">
              <h2 className="mb-4 font-display text-lg font-bold text-[var(--ink-primary)]">
                All Published Articles ({articles.length})
              </h2>
              <ul className="grid grid-cols-1 gap-x-6 gap-y-2 text-sm md:grid-cols-2">
                {articles.map((article) => (
                  <li key={article.id} className="truncate">
                    <Link
                      href={`/${article.slug}`}
                      className="text-[var(--ink-secondary)] hover:text-[var(--accent)] hover:underline"
                    >
                      <span className="mr-1.5 text-[11px] font-bold uppercase text-[var(--accent)]">
                        [{article.category.name}]
                      </span>
                      {article.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>
      </main>

      <SiteFooter />
    </>
  );
}
