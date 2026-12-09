import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { CategoryDirectoryWidget } from '@/components/sidebar/CategoryDirectoryWidget';
import { TrendingWidget } from '@/components/sidebar/TrendingWidget';
import { ToolIcon } from '@/components/tools/ToolIcon';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { SidebarWidgetSkeleton } from '@/components/ui/Skeletons';
import { ArticleContent } from '@/components/articles/ArticleContent';
import {
  getBaseSiteSettings,
  getCategories,
  getPageSeoBySlug,
  getSeoTools,
  getStaticPageBySlug,
  getToolsOverviewContent,
  getTrendingArticles,
} from '@/lib/content/repository';
import { buildStaticPageMetadata } from '@/lib/seo/metadata';
import { deferBuildToRequestWhenWordPressConfigured } from '@/lib/wordpress/runtime';

export async function generateMetadata(): Promise<Metadata> {
  await deferBuildToRequestWhenWordPressConfigured();
  const [overview, seo] = await Promise.all([
    getToolsOverviewContent(),
    getPageSeoBySlug('tools'),
  ]);
  return buildStaticPageMetadata(
    {
      path: '/tools',
      title: overview.title || 'Editorial & SEO Tools',
      description: overview.subtitle,
      seo,
      defaultRobots: { index: false, follow: false },
    },
    getBaseSiteSettings(),
  );
}

async function ToolsHubSidebar() {
  await deferBuildToRequestWhenWordPressConfigured();
  const [trending, categories] = await Promise.all([
    getTrendingArticles(5),
    getCategories(),
  ]);
  return (
    <div className="space-y-6 lg:col-span-4">
      <TrendingWidget articles={trending} title="Trending Now" />
      <CategoryDirectoryWidget categories={categories} />
    </div>
  );
}

export default async function ToolsHubPage() {
  const [overview, tools, hubPage] = await Promise.all([
    getToolsOverviewContent(),
    getSeoTools(),
    getStaticPageBySlug('tools'),
  ]);
  const hubEditorialBlocks = hubPage?.content ?? [];

  return (
    <>
      <SiteHeader />

      <main id="main-content" className="flex-1 py-6">
        <div className="editorial-container">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-8">
              <header className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:p-6">
                <Breadcrumbs
                  items={[
                    { label: 'Home', href: '/' },
                    { label: 'SEO Tools' },
                  ]}
                />
                <span className="inline-block rounded-[2px] bg-[var(--accent)] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white">
                  Editorial Utilities
                </span>
                <h1 className="mt-2.5 font-display text-2xl font-extrabold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
                  {overview.title}
                </h1>
                <p className="mt-2.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                  {overview.subtitle}
                </p>
              </header>

              {hubEditorialBlocks.length > 0 ? (
                <section className="mt-4 border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:p-6">
                  <ArticleContent blocks={hubEditorialBlocks} />
                </section>
              ) : null}

              <section aria-label="Available SEO tools" className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                {tools.map((tool) => (
                  <article
                    key={tool.slug}
                    className="flex flex-col justify-between border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 transition-colors hover:border-[var(--accent)]"
                  >
                    <div>
                      <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-[2px] bg-[var(--accent)] text-white">
                        <ToolIcon kind={tool.iconKey} className="h-5 w-5" />
                      </div>
                      <h2 className="font-display text-lg font-bold text-[var(--ink-primary)]">
                        <Link href={tool.href} className="hover:text-[var(--accent)]">
                          {tool.name}
                        </Link>
                      </h2>
                      <p className="mt-2 text-[13.5px] leading-relaxed text-[var(--ink-secondary)]">
                        {tool.shortDescription}
                      </p>
                    </div>

                    <div className="mt-5 border-t border-[var(--border-hairline)] pt-4">
                      <Link
                        href={tool.href}
                        className="inline-flex items-center rounded-[2px] bg-[var(--accent)] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-[var(--accent-hover)]"
                      >
                        Use Tool &raquo;
                      </Link>
                    </div>
                  </article>
                ))}
              </section>
            </div>

            <Suspense
              fallback={
                <div className="space-y-6 lg:col-span-4">
                  <SidebarWidgetSkeleton rows={5} />
                  <SidebarWidgetSkeleton rows={4} />
                </div>
              }
            >
              <ToolsHubSidebar />
            </Suspense>
          </div>
        </div>
      </main>

      <SiteFooter />
    </>
  );
}
