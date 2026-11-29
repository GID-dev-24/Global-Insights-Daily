import Link from 'next/link';
import {
  CompactHorizontalCard,
  FeatureArticleCard,
  OverlayArticleCard,
  SplitFeatureCard,
} from '@/components/articles/ArticleCard';
import { SectionHeading } from '@/components/ui/SectionHeading';
import type { ArticleSummary, CategoryWithCount, HomepageSectionVariant } from '@/types/editorial';

interface CategorySectionProps {
  title: string;
  href?: string;
  articles: ArticleSummary[];
  variant: Extract<
    HomepageSectionVariant,
    'split-feature-list' | 'feature-plus-grid' | 'dual-compact' | 'overlay-pair' | 'wide-plus-three'
  >;
}

export function CategorySection({
  title,
  href,
  articles,
  variant,
}: CategorySectionProps) {
  if (articles.length === 0) return null;

  if (variant === 'overlay-pair') {
    const pair = articles.slice(0, 2);
    return (
      <section className="bg-[var(--bg-band)] py-8">
        <div className="editorial-container">
          <SectionHeading title={title} href={href} />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {pair.map((article) => (
              <OverlayArticleCard
                key={article.id}
                article={article}
                heightClass="h-[260px] sm:h-[310px]"
                titleClass="text-lg sm:text-xl leading-snug"
                sizes="(max-width: 768px) 100vw, 580px"
              />
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (variant === 'split-feature-list') {
    const [lead, ...rest] = articles;
    return (
      <section className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5">
        <SectionHeading title={title} href={href} />
        <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
          <div className="md:col-span-6">
            <OverlayArticleCard
              article={lead}
              eager
              heightClass="h-[280px] sm:h-[340px]"
              titleClass="text-lg sm:text-xl leading-snug"
              showExcerpt
              sizes="(max-width: 768px) 100vw, 380px"
            />
          </div>
          <div className="flex flex-col justify-between gap-3.5 md:col-span-6">
            {rest.slice(0, 5).map((article) => (
              <CompactHorizontalCard key={article.id} article={article} />
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (variant === 'feature-plus-grid') {
    const [lead, ...rest] = articles;
    return (
      <section className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5">
        <SectionHeading title={title} href={href} />
        <SplitFeatureCard article={lead} />
        {rest.length > 0 ? (
          <div className="mt-5 grid grid-cols-1 gap-4 border-t border-[var(--border-hairline)] pt-5 sm:grid-cols-2">
            {rest.slice(0, 4).map((article) => (
              <CompactHorizontalCard key={article.id} article={article} />
            ))}
          </div>
        ) : null}
      </section>
    );
  }

  if (variant === 'wide-plus-three') {
    const [lead, ...rest] = articles;
    return (
      <section className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5">
        <SectionHeading title={title} href={href} />
        <OverlayArticleCard
          article={lead}
          heightClass="h-[260px] sm:h-[360px]"
          titleClass="text-xl sm:text-2xl leading-snug"
          showExcerpt
          sizes="(max-width: 1024px) 100vw, 760px"
        />
        {rest.length > 0 ? (
          <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-3">
            {rest.slice(0, 3).map((article) => (
              <FeatureArticleCard
                key={article.id}
                article={article}
                showExcerpt={false}
                sizes="(max-width: 640px) 100vw, 240px"
              />
            ))}
          </div>
        ) : null}
      </section>
    );
  }

  // dual-compact (stacked column box like Lifestyle & News)
  const [lead, ...rest] = articles;
  return (
    <section className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5">
      <SectionHeading title={title} href={href} />
      <FeatureArticleCard
        article={lead}
        showReadMore
        sizes="(max-width: 768px) 100vw, 360px"
      />
      {rest.length > 0 ? (
        <div className="mt-5 space-y-3.5 border-t border-[var(--border-hairline)] pt-4">
          {rest.slice(0, 3).map((article) => (
            <CompactHorizontalCard key={article.id} article={article} />
          ))}
        </div>
      ) : null}
    </section>
  );
}

interface CategoryDigestGridProps {
  items: Array<{
    category: CategoryWithCount;
    articles: ArticleSummary[];
  }>;
}

export function CategoryDigestGrid({ items }: CategoryDigestGridProps) {
  return (
    <section className="editorial-container mt-8" aria-label="Additional magazine sections">
      <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5">
        <SectionHeading title="Across the Desk — More Sections" href="/sitemap.xml" />
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {items.map(({ category, articles }) => {
            const [lead, ...others] = articles;
            if (!lead) return null;
            return (
              <div
                key={category.slug}
                className="flex flex-col border-b border-[var(--border-hairline)] pb-4 sm:border-b-0 sm:pb-0"
              >
                <div className="mb-2.5 flex items-center justify-between border-b border-[var(--border-hairline)] pb-1.5">
                  <Link
                    href={`/category/${category.slug}`}
                    className="font-display text-sm font-bold uppercase tracking-wide text-[var(--accent)] hover:underline"
                  >
                    {category.name}
                  </Link>
                  <span className="text-[11px] font-semibold text-[var(--ink-muted)] tabular-nums">
                    {category.articleCount}
                  </span>
                </div>

                <FeatureArticleCard
                  article={lead}
                  showExcerpt={false}
                  sizes="(max-width: 640px) 100vw, 270px"
                />

                {others.length > 0 ? (
                  <ul className="mt-3 space-y-2 border-t border-[var(--border-hairline)] pt-2.5">
                    {others.slice(0, 2).map((item) => (
                      <li key={item.id}>
                        <Link
                          href={`/${item.slug}`}
                          className="block text-xs font-medium leading-snug text-[var(--ink-secondary)] transition-colors hover:text-[var(--accent)] line-clamp-2"
                        >
                          &rsaquo; {item.title}
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
