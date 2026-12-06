import { Suspense } from 'react';
import Link from 'next/link';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { getCategories } from '@/lib/content/repository';
import { deferBuildToRequestWhenWordPressConfigured } from '@/lib/wordpress/runtime';

async function NotFoundCategories() {
  await deferBuildToRequestWhenWordPressConfigured();
  const categories = await getCategories();

  return (
    <div className="mt-8 border-t border-[var(--border-hairline)] pt-6 text-left">
      <p className="mb-3 text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
        Browse Categories
      </p>
      <div className="flex flex-wrap gap-2">
        {categories.map((cat) => (
          <Link
            key={cat.slug}
            href={`/category/${cat.slug}`}
            className="rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
          >
            {cat.name}
          </Link>
        ))}
      </div>
    </div>
  );
}

export default function NotFound() {
  return (
    <>
      <SiteHeader />

      <main id="main-content" className="flex-1 py-12">
        <div className="editorial-container">
          <div className="mx-auto max-w-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8 text-center sm:p-12">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--accent)]">
              Error 404
            </p>
            <h1 className="mt-2 font-display text-3xl font-extrabold text-[var(--ink-primary)] sm:text-4xl">
              Page Not Found
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)]">
              The story or section you requested could not be found in the Global Insights Daily archive. Try searching by keyword or browsing one of our sections below.
            </p>

            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                href="/"
                className="rounded-[2px] bg-[var(--accent)] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-[var(--accent-hover)]"
              >
                Return to Homepage
              </Link>
              <Link
                href="/search"
                className="rounded-[2px] border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
              >
                Search Archive
              </Link>
            </div>

            <Suspense fallback={null}>
              <NotFoundCategories />
            </Suspense>
          </div>
        </div>
      </main>

      <SiteFooter />
    </>
  );
}
