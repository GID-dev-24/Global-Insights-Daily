import type { Metadata } from 'next';
import Link from 'next/link';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { CategoryDirectoryWidget } from '@/components/sidebar/CategoryDirectoryWidget';
import { TrendingWidget } from '@/components/sidebar/TrendingWidget';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { EditorialImage } from '@/components/ui/EditorialImage';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { WriteForUsForm } from '@/components/ui/WriteForUsForm';
import {
  getCategories,
  getTrendingArticles,
  getWriteForUsContent,
} from '@/lib/content/repository';

export async function generateMetadata(): Promise<Metadata> {
  const content = await getWriteForUsContent();
  return {
    title: content.seoTitle,
    description: content.seoDescription,
  };
}

export default async function WriteForUsPage() {
  const [content, categories, trending] = await Promise.all([
    getWriteForUsContent(),
    getCategories(),
    getTrendingArticles(5),
  ]);

  const categoryOptions = categories.map((cat) => ({
    slug: cat.slug,
    name: cat.name,
  }));

  return (
    <>
      <SiteHeader />

      <main id="main-content" className="flex-1 py-6">
        <div className="editorial-container">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-8">
              {/* Breadcrumbs + Editorial Hero */}
              <section className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:p-8">
                <Breadcrumbs
                  items={[
                    { label: 'Home', href: '/' },
                    { label: 'Write for Us' },
                  ]}
                />

                <div className="grid grid-cols-1 gap-6 md:grid-cols-12 md:items-center">
                  <div className="md:col-span-7">
                    <span className="inline-block rounded-[2px] bg-[var(--accent)] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white">
                      {content.hero.eyebrow}
                    </span>
                    <h1 className="mt-3 font-display text-3xl font-extrabold leading-tight tracking-tight text-[var(--ink-primary)] sm:text-[36px]">
                      {content.hero.title}
                    </h1>
                    <p className="mt-3 text-[15px] leading-relaxed text-[var(--ink-secondary)]">
                      {content.hero.subtitle}
                    </p>
                    <div className="mt-5">
                      <a
                        href="#submit-article-form"
                        className="inline-flex items-center rounded-[2px] bg-[var(--accent)] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-[var(--accent-hover)]"
                      >
                        {content.hero.ctaLabel} &darr;
                      </a>
                    </div>
                  </div>

                  <div className="relative aspect-[3/2] w-full overflow-hidden rounded-[2px] bg-[var(--bg-subtle)] md:col-span-5">
                    <EditorialImage
                      asset={content.hero.image}
                      sizes="(max-width: 768px) 100vw, 320px"
                      priority
                    />
                  </div>
                </div>
              </section>

              {/* Introduction */}
              <section className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:p-6">
                <SectionHeading title={content.intro.heading} showIcon={false} />
                <div className="space-y-3.5 text-[15px] leading-relaxed text-[var(--ink-secondary)]">
                  {content.intro.paragraphs.map((paragraph, idx) => (
                    <p key={`intro-${idx}`}>{paragraph}</p>
                  ))}
                </div>
              </section>

              {/* Accepted Topics covering all 17 categories */}
              <section className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:p-6">
                <SectionHeading title={content.topicsSection.heading} showIcon={false} />
                <p className="mb-4 text-sm leading-relaxed text-[var(--ink-secondary)]">
                  {content.topicsSection.description}
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {categories.map((cat) => (
                    <Link
                      key={cat.slug}
                      href={`/category/${cat.slug}`}
                      className="group block border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3.5 transition-colors hover:border-[var(--accent)]"
                    >
                      <div className="flex items-center justify-between">
                        <h3 className="font-display text-sm font-bold text-[var(--ink-primary)] group-hover:text-[var(--accent)]">
                          {cat.name}
                        </h3>
                        <span className="text-[11px] font-semibold text-[var(--ink-muted)] tabular-nums">
                          {cat.articleCount} stories
                        </span>
                      </div>
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[var(--ink-secondary)]">
                        {cat.description}
                      </p>
                    </Link>
                  ))}
                </div>
              </section>

              {/* Submission & Editorial Guidelines */}
              <section className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:p-6">
                <SectionHeading title={content.guidelinesSection.heading} showIcon={false} />
                <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border border-[var(--border-hairline)] bg-[var(--accent-soft)] px-4 py-3">
                  <span className="text-xs font-bold uppercase tracking-wider text-[var(--accent)]">
                    Recommended Article Length
                  </span>
                  <span className="font-display text-sm font-extrabold text-[var(--ink-primary)]">
                    {content.guidelinesSection.recommendedWordCount}
                  </span>
                </div>
                <ul className="space-y-4">
                  {content.guidelinesSection.items.map((item) => (
                    <li
                      key={item.id}
                      className="border-b border-[var(--border-hairline)] pb-4 last:border-b-0 last:pb-0"
                    >
                      <h3 className="font-display text-[15px] font-bold text-[var(--ink-primary)]">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-[13.5px] leading-relaxed text-[var(--ink-secondary)]">
                        {item.description}
                      </p>
                    </li>
                  ))}
                </ul>
              </section>

              {/* Benefits of Contributing */}
              <section className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:p-6">
                <SectionHeading title={content.benefitsSection.heading} showIcon={false} />
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {content.benefitsSection.items.map((benefit) => (
                    <div
                      key={benefit.id}
                      className="border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-4"
                    >
                      <h3 className="font-display text-sm font-bold text-[var(--ink-primary)]">
                        {benefit.title}
                      </h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                        {benefit.description}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              {/* How Editorial Review Works */}
              <section className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:p-6">
                <SectionHeading title={content.processSection.heading} showIcon={false} />
                <ol className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {content.processSection.steps.map((step) => (
                    <li
                      key={step.stepNumber}
                      className="flex items-start gap-3 border border-[var(--border-hairline)] p-4"
                    >
                      <span
                        aria-hidden="true"
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] font-display text-xs font-bold text-white tabular-nums"
                      >
                        {step.stepNumber}
                      </span>
                      <div>
                        <h3 className="font-display text-sm font-bold text-[var(--ink-primary)]">
                          {step.title}
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                          {step.description}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              </section>

              {/* Article Submission Form */}
              <section
                id="submit-article-form"
                className="scroll-mt-20 border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:p-6"
              >
                <SectionHeading title={content.formSection.heading} showIcon={false} />
                <p className="mb-5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                  {content.formSection.description}
                </p>
                <WriteForUsForm
                  categories={categoryOptions}
                  demoNotice={content.formSection.demoNotice}
                  attachmentNote={content.formSection.attachmentNote}
                  agreementLabel={content.formSection.agreementLabel}
                />
              </section>
            </div>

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
