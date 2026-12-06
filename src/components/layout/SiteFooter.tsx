import { Suspense } from 'react';
import Link from 'next/link';
import { CompactHorizontalCard, RankedListCard } from '@/components/articles/ArticleCard';
import { BackToTopButton } from '@/components/ui/BackToTopButton';
import { CookieConsentBanner } from '@/components/layout/CookieConsentBanner';
import { footerLegalLinks, toolNavLinks } from '@/config/navigation';
import {
  getBaseSiteSettings,
  getCategories,
  getLatestArticles,
  getSiteSettings,
  getTrendingArticles,
} from '@/lib/content/repository';
import { deferBuildToRequestWhenWordPressConfigured } from '@/lib/wordpress/runtime';

function SiteFooterFallback() {
  const baseSettings = getBaseSiteSettings();
  return (
    <footer className="mt-12 bg-[var(--bg-dark)] text-neutral-300">
      <div className="bg-[var(--bg-darker)] py-4 text-xs text-neutral-400">
        <div className="editorial-container flex flex-col items-center justify-between gap-3 sm:flex-row">
          <p>
            &copy; {baseSettings.copyrightYear} {baseSettings.name}. All rights reserved.
          </p>
          <nav aria-label="Footer legal links">
            <ul className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
              {footerLegalLinks.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="transition-colors hover:text-white">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </div>
    </footer>
  );
}

async function SiteFooterContent() {
  await deferBuildToRequestWhenWordPressConfigured();
  const [settings, popularPosts, latestPosts, categories] = await Promise.all([
    getSiteSettings(),
    getTrendingArticles(3),
    getLatestArticles(3),
    getCategories(),
  ]);

  return (
    <footer className="mt-12 bg-[var(--bg-dark)] text-neutral-300">
      <div className="editorial-container py-10">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
          <div>
            <h2 className="mb-3 border-b border-neutral-700 pb-2 font-display text-sm font-bold uppercase tracking-wider text-white">
              About Us
            </h2>
            <p className="text-[13px] leading-relaxed text-neutral-300">
              {settings.description}
            </p>
            <p className="mt-3 text-[13px] leading-relaxed text-neutral-300">
              Have any questions about {settings.name}? You can email us anytime at{' '}
              <a
                href={`mailto:${settings.editorialEmail || 'insightsdailyglobal@gmail.com'}`}
                className="font-medium text-white underline decoration-[var(--accent)] underline-offset-4 hover:text-neutral-200"
              >
                {settings.editorialEmail || 'insightsdailyglobal@gmail.com'}
              </a>
              .
            </p>
          </div>

          <div>
            <h2 className="mb-3 border-b border-neutral-700 pb-2 font-display text-sm font-bold uppercase tracking-wider text-white">
              Popular Posts
            </h2>
            <div className="space-y-4">
              {popularPosts.map((post, idx) => (
                <RankedListCard
                  key={post.id}
                  article={post}
                  rank={idx + 1}
                  showThumb={false}
                  dark
                />
              ))}
            </div>
          </div>

          <div>
            <h2 className="mb-3 border-b border-neutral-700 pb-2 font-display text-sm font-bold uppercase tracking-wider text-white">
              Latest Posts
            </h2>
            <div className="space-y-4">
              {latestPosts.map((post) => (
                <CompactHorizontalCard
                  key={post.id}
                  article={post}
                  dark
                />
              ))}
            </div>
          </div>
        </div>

        <div className="mt-8 border-t border-neutral-800 pt-5">
          <p className="mb-2.5 text-[11px] font-bold uppercase tracking-wider text-neutral-400">
            Free SEO Tools
          </p>
          <ul className="flex flex-wrap gap-x-5 gap-y-1.5 text-xs">
            <li>
              <Link
                href="/tools"
                className="font-semibold text-white transition-colors hover:underline"
              >
                All SEO Tools
              </Link>
            </li>
            {toolNavLinks.map((tool) => (
              <li key={tool.href}>
                <Link
                  href={tool.href}
                  className="text-neutral-300 transition-colors hover:text-white hover:underline"
                >
                  {tool.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-6 border-t border-neutral-800 pt-5">
          <p className="mb-2.5 text-[11px] font-bold uppercase tracking-wider text-neutral-400">
            Browse All {categories.length} Sections
          </p>
          <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs">
            {categories.map((cat) => (
              <li key={cat.slug}>
                <Link
                  href={`/category/${cat.slug}`}
                  className="text-neutral-300 transition-colors hover:text-white hover:underline"
                >
                  {cat.name}{' '}
                  <span className="text-neutral-500 tabular-nums">({cat.articleCount})</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="bg-[var(--bg-darker)] py-4 text-xs text-neutral-400">
        <div className="editorial-container flex flex-col items-center justify-between gap-3 sm:flex-row">
          <p>
            &copy; {settings.copyrightYear} {settings.name}. All rights reserved.
          </p>
          <nav aria-label="Footer legal links">
            <ul className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
              {footerLegalLinks.map((link) => (
                <li key={link.href}>
                  {link.href.endsWith('.xml') ? (
                    <a href={link.href} className="transition-colors hover:text-white">
                      {link.label}
                    </a>
                  ) : (
                    <Link href={link.href} className="transition-colors hover:text-white">
                      {link.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </div>

      <CookieConsentBanner
        adsEnabled={Boolean(settings.adsensePublisherId) && settings.adsenseConsentReady}
      />
      <BackToTopButton />
    </footer>
  );
}

export function SiteFooter() {
  return (
    <Suspense fallback={<SiteFooterFallback />}>
      <SiteFooterContent />
    </Suspense>
  );
}
