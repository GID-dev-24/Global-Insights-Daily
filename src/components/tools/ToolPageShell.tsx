import { Suspense } from 'react';
import Link from 'next/link';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { CategoryDirectoryWidget } from '@/components/sidebar/CategoryDirectoryWidget';
import { TrendingWidget } from '@/components/sidebar/TrendingWidget';
import { ToolIcon } from '@/components/tools/ToolIcon';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { SidebarWidgetSkeleton } from '@/components/ui/Skeletons';
import { ArticleContent } from '@/components/articles/ArticleContent';
import { RankMathSchemaScript } from '@/components/seo/RankMathSchemaScript';
import {
  getBaseSiteSettings,
  getCategories,
  getSeoTools,
  getTrendingArticles,
} from '@/lib/content/repository';
import { deferBuildToRequestWhenWordPressConfigured } from '@/lib/wordpress/runtime';
import type { ArticleSeoMetadata, ContentBlock } from '@/types/editorial';
import type { ToolDefinition } from '@/types/tools';

interface ToolPageShellProps {
  tool: ToolDefinition;
  children: React.ReactNode;
  editorialBlocks?: ContentBlock[];
  seo?: ArticleSeoMetadata | null;
  heading?: string;
  hideDefaultSections?: boolean;
}

async function ToolPageSidebar() {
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

export async function ToolPageShell({
  tool,
  children,
  editorialBlocks,
  seo,
  heading,
  hideDefaultSections,
}: ToolPageShellProps) {
  const allTools = await getSeoTools();
  const relatedTools = allTools.filter((item) => item.slug !== tool.slug);
  const settings = getBaseSiteSettings();

  return (
    <>
      <RankMathSchemaScript seo={seo} settings={settings} stripTypes={['Article', 'Person']} />
      <SiteHeader />

      <main id="main-content" className="flex-1 py-6">
        <div className="editorial-container">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-8">
              {/* Tool Header */}
              <header className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:p-6">
                <Breadcrumbs
                  items={[
                    { label: 'Home', href: '/' },
                    { label: 'SEO Tools', href: '/tools' },
                    { label: tool.name },
                  ]}
                />

                <div className="flex items-start gap-3.5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[2px] bg-[var(--accent)] text-white">
                    <ToolIcon kind={tool.iconKey} className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h1 className="font-display text-2xl font-extrabold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
                      {heading ?? tool.name}
                    </h1>
                  </div>
                </div>
              </header>

              {/* Interactive Tool Interface + Results */}
              {children}

              {/* How to Use This Tool */}
              {!hideDefaultSections && (
                <>
                  <section className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:p-6">
                    <SectionHeading title={`How to Use ${tool.shortName}`} showIcon={false} />
                    <ol className="space-y-3">
                      {tool.howToUse.map((step, idx) => (
                        <li key={`step-${idx}`} className="flex items-start gap-3 text-sm text-[var(--ink-secondary)]">
                          <span
                            aria-hidden="true"
                            className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-xs font-bold text-white tabular-nums"
                          >
                            {idx + 1}
                          </span>
                          <span className="leading-relaxed">{step}</span>
                        </li>
                      ))}
                    </ol>
                  </section>

                  {/* Purpose & Explanation */}
                  <section className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:p-6">
                    <SectionHeading title="Purpose & Editorial Context" showIcon={false} />
                    <div className="space-y-3 text-sm leading-relaxed text-[var(--ink-secondary)]">
                      {tool.purpose.map((paragraph, idx) => (
                        <p key={`purpose-${idx}`}>{paragraph}</p>
                      ))}
                    </div>
                  </section>

                  {/* Frequently Asked Questions */}
                  <section className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:p-6">
                    <SectionHeading title="Frequently Asked Questions" showIcon={false} />
                    <div className="divide-y divide-[var(--border-hairline)]">
                      {tool.faqs.map((faq, idx) => (
                        <details
                          key={`faq-${idx}`}
                          className="group py-3.5 first:pt-1 last:pb-1"
                          open={idx === 0}
                        >
                          <summary className="cursor-pointer list-none font-display text-[15px] font-bold text-[var(--ink-primary)] transition-colors hover:text-[var(--accent)]">
                            {faq.question}
                          </summary>
                          <p className="mt-2 text-[13.5px] leading-relaxed text-[var(--ink-secondary)]">
                            {faq.answer}
                          </p>
                        </details>
                      ))}
                    </div>
                  </section>
                </>
              )}

              {editorialBlocks?.length ? (
                <section className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:p-6">
                  <ArticleContent blocks={editorialBlocks} />
                </section>
              ) : null}

               {/* Related SEO Tools */}
              <section className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:p-6">
                <SectionHeading title="Related SEO Tools" href="/tools" showIcon={false} />
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  {relatedTools.map((rel) => (
                    <Link
                      key={rel.slug}
                      href={rel.href}
                      className="group flex flex-col justify-between border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-4 transition-colors hover:border-[var(--accent)]"
                    >
                      <div>
                        <div className="mb-2.5 flex h-8 w-8 items-center justify-center rounded-[2px] bg-[var(--accent)] text-white">
                          <ToolIcon kind={rel.iconKey} className="h-4 w-4" />
                        </div>
                        <h3 className="font-display text-sm font-bold text-[var(--ink-primary)] group-hover:text-[var(--accent)]">
                          {rel.name}
                        </h3>
                        <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-[var(--ink-secondary)]">
                          {rel.shortDescription}
                        </p>
                      </div>
                      <span className="mt-3 text-xs font-bold uppercase tracking-wider text-[var(--accent)]">
                        Use Tool &raquo;
                      </span>
                    </Link>
                  ))}
                </div>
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
              <ToolPageSidebar />
            </Suspense>
          </div>
        </div>
      </main>

      <SiteFooter />
    </>
  );
}
