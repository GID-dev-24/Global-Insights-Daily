import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArticleContent } from '@/components/articles/ArticleContent';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { EditorialImage } from '@/components/ui/EditorialImage';
import { ArticleDetailSkeleton } from '@/components/ui/Skeletons';
import {
  getBaseSiteSettings,
  getCategories,
  getSiteSettings,
  getWriteForUsContent,
} from '@/lib/content/repository';
import { buildStaticPageMetadata } from '@/lib/seo/metadata';
import { deferBuildToRequestWhenWordPressConfigured } from '@/lib/wordpress/runtime';

export async function generateMetadata(): Promise<Metadata> {
  await deferBuildToRequestWhenWordPressConfigured();
  const content = await getWriteForUsContent();
  return buildStaticPageMetadata(
    {
      path: '/write-for-us',
      title: content.seoTitle,
      description: content.seoDescription,
      seo: content.seo,
    },
    getBaseSiteSettings(),
  );
}

async function WriteForUsContent() {
  await deferBuildToRequestWhenWordPressConfigured();
  const [content, categories, settings] = await Promise.all([
    getWriteForUsContent(),
    getCategories(),
    getSiteSettings(),
  ]);

  return (
    <article className="w-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-10 lg:px-14">
            <Breadcrumbs
              items={[
                { label: 'Home', href: '/' },
                { label: 'Write for Us' },
              ]}
            />

            {content.coverImage ? (
              <figure className="mt-4 mb-6">
                <div className="relative h-[200px] w-full overflow-hidden rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-subtle)] sm:h-[280px] lg:h-[340px]">
                  <EditorialImage
                    asset={content.coverImage}
                    sizes="(max-width: 1400px) 100vw, 1280px"
                    priority
                  />
                </div>
              </figure>
            ) : null}

            <h1 className="font-display text-2xl font-extrabold leading-tight tracking-tight text-[var(--ink-primary)] sm:text-[34px]">
              {content.title}
            </h1>

            {content.bodyBlocks && content.bodyBlocks.length > 0 ? (
              <div className="mt-6">
                <ArticleContent blocks={content.bodyBlocks} />
              </div>
            ) : (
              <>
                {/* Introduction to Global Insights Daily */}
                <div className="mt-5 space-y-4 border-b border-[var(--border-hairline)] pb-6 text-[15.5px] leading-[1.8] text-[var(--ink-secondary)]">
                  {content.introParagraphs.map((paragraph, idx) => (
                    <p key={`intro-${idx}`}>{paragraph}</p>
                  ))}
                </div>

                {/* Invitation to Writers & Contributors */}
                <section className="mt-7 space-y-3">
                  <h2 className="font-display text-xl font-bold text-[var(--ink-primary)]">
                    {content.invitationHeading}
                  </h2>
                  <div className="space-y-3 text-[15.5px] leading-[1.8] text-[var(--ink-secondary)]">
                    {content.invitationParagraphs.map((paragraph, idx) => (
                      <p key={`invite-${idx}`}>{paragraph}</p>
                    ))}
                  </div>
                </section>

                {/* Accepted Categories and Topics */}
                <section className="mt-8 space-y-4">
                  <h2 className="font-display text-xl font-bold text-[var(--ink-primary)]">
                    {content.acceptedTopicsHeading}
                  </h2>
                  <p className="text-[15.5px] leading-[1.8] text-[var(--ink-secondary)]">
                    {content.acceptedTopicsIntro}
                  </p>
                  <div className="space-y-4 border-l-2 border-[var(--accent)] pl-4 sm:pl-5">
                    {categories.map((cat) => (
                      <div key={cat.id}>
                        <h3 className="font-display text-base font-bold text-[var(--ink-primary)]">
                          <Link
                            href={`/category/${cat.slug}`}
                            className="hover:text-[var(--accent)] hover:underline"
                          >
                            {cat.name}
                          </Link>
                        </h3>
                        <p className="mt-1 text-sm leading-relaxed text-[var(--ink-secondary)]">
                          {cat.subcategories.map((sub, subIdx) => (
                            <span key={sub.id}>
                              {subIdx > 0 ? ', ' : ''}
                              <Link
                                href={`/category/${cat.slug}/${sub.slug}`}
                                className="hover:text-[var(--accent)] hover:underline"
                              >
                                {sub.name}
                              </Link>
                            </span>
                          ))}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>

                {/* Guest Posting Guidelines */}
                <section className="mt-8 space-y-3">
                  <h2 className="font-display text-xl font-bold text-[var(--ink-primary)]">
                    {content.guidelinesHeading}
                  </h2>
                  <ul className="list-disc space-y-2.5 pl-6 text-[15px] leading-[1.75] text-[var(--ink-secondary)]">
                    {content.guidelines.map((rule, idx) => (
                      <li key={`rule-${idx}`}>{rule}</li>
                    ))}
                  </ul>
                </section>

                {/* Links and Editorial Requirements */}
                <section className="mt-8 space-y-3">
                  <h2 className="font-display text-xl font-bold text-[var(--ink-primary)]">
                    {content.linksHeading}
                  </h2>
                  <ul className="list-disc space-y-2.5 pl-6 text-[15px] leading-[1.75] text-[var(--ink-secondary)]">
                    {content.linksRequirements.map((item, idx) => (
                      <li key={`link-req-${idx}`}>{item}</li>
                    ))}
                  </ul>
                </section>

                {/* Benefits of Contributing */}
                <section className="mt-8 space-y-3">
                  <h2 className="font-display text-xl font-bold text-[var(--ink-primary)]">
                    {content.benefitsHeading}
                  </h2>
                  <ul className="list-disc space-y-2.5 pl-6 text-[15px] leading-[1.75] text-[var(--ink-secondary)]">
                    {content.benefits.map((item, idx) => (
                      <li key={`benefit-${idx}`}>{item}</li>
                    ))}
                  </ul>
                </section>

                {/* Content That Will Not Be Accepted */}
                <section className="mt-8 space-y-3">
                  <h2 className="font-display text-xl font-bold text-[var(--ink-primary)]">
                    {content.notAcceptedHeading}
                  </h2>
                  <ul className="list-disc space-y-2.5 pl-6 text-[15px] leading-[1.75] text-[var(--ink-secondary)]">
                    {content.notAccepted.map((item, idx) => (
                      <li key={`reject-${idx}`}>{item}</li>
                    ))}
                  </ul>
                </section>

                {/* How to Submit an Article */}
                <section className="mt-8 space-y-3">
                  <h2 className="font-display text-xl font-bold text-[var(--ink-primary)]">
                    {content.howToSubmitHeading}
                  </h2>
                  <ol className="list-decimal space-y-2.5 pl-6 text-[15px] leading-[1.75] text-[var(--ink-secondary)]">
                    {content.howToSubmitSteps.map((step, idx) => (
                      <li key={`step-${idx}`}>{step}</li>
                    ))}
                  </ol>
                </section>
              </>
            )}

            {/* Contact Editorial Team CTA */}
            <section className="mt-9 border-t border-[var(--border-hairline)] pt-7">
              <div className="border-l-4 border-[var(--accent)] bg-[var(--bg-subtle)] p-5 sm:p-6">
                <h2 className="font-display text-lg font-bold text-[var(--ink-primary)]">
                  {content.ctaHeading}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
                  {content.ctaDescription}
                </p>

                {settings.editorialEmail ? (
                  <div className="mt-4 flex flex-wrap items-center gap-3">
                    <a
                      href={`mailto:${settings.editorialEmail}?subject=${encodeURIComponent('Guest Post Submission – Global Insights Daily')}`}
                      className="inline-flex items-center rounded-[2px] bg-[var(--accent)] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-[var(--accent-hover)]"
                    >
                      Email Editorial Desk ({settings.editorialEmail})
                    </a>
                    <Link
                      href="/editorial-policy"
                      className="text-xs font-semibold text-[var(--ink-primary)] underline hover:text-[var(--accent)]"
                    >
                      Read Editorial Policy
                    </Link>
                  </div>
                ) : (
                  <div className="mt-3 space-y-3">
                    <p className="text-xs font-medium text-[var(--ink-muted)]">
                      {content.ctaUnavailableNotice}
                    </p>
                    <div className="flex flex-wrap items-center gap-3">
                      <Link
                        href="/contact-us"
                        className="inline-flex items-center rounded-[2px] bg-[var(--accent)] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-[var(--accent-hover)]"
                      >
                        Go to Contact Page &raquo;
                      </Link>
                      <Link
                        href="/editorial-policy"
                        className="text-xs font-semibold text-[var(--ink-primary)] underline hover:text-[var(--accent)]"
                      >
                        Read Editorial Policy
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            </section>
          </article>
  );
}

export default function WriteForUsPage() {
  return (
    <>
      <SiteHeader />

      <main id="main-content" className="flex-1 py-6 sm:py-8">
        <div className="editorial-container">
          <Suspense fallback={<ArticleDetailSkeleton />}>
            <WriteForUsContent />
          </Suspense>
        </div>
      </main>

      <SiteFooter />
    </>
  );
}
