import { Suspense } from 'react';
import type { Metadata } from 'next';
import { AdSlot } from '@/components/ads/AdSlot';
import { FeaturedGrid } from '@/components/home/FeaturedGrid';
import { LatestPostsSection } from '@/components/home/LatestPostsSection';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { CategoryDigestGrid, CategorySection } from '@/components/sections/CategorySection';
import { CategoryDirectoryWidget } from '@/components/sidebar/CategoryDirectoryWidget';
import { SidebarListWidget } from '@/components/sidebar/SidebarListWidget';
import { SportsCarouselWidget } from '@/components/sidebar/SportsCarouselWidget';
import { TrendingWidget } from '@/components/sidebar/TrendingWidget';
import { WriteForUsCard } from '@/components/sidebar/WriteForUsCard';
import { CoverageDigestSkeleton } from '@/components/ui/Skeletons';
import {
  getArticlesByCategory,
  getBaseSiteSettings,
  getCategories,
  getFeaturedArticles,
  getHomepageCategoryTeasers,
  getHomepageSections,
  getHomepageSeo,
  getSiteSettings,
  getTrendingArticles,
} from '@/lib/content/repository';
import {
  buildHomepageMetadata,
  buildOrganizationJsonLd,
  serializeJsonLd,
} from '@/lib/seo/metadata';
import { deferBuildToRequestWhenWordPressConfigured } from '@/lib/wordpress/runtime';
import { HomePageSkeleton } from '@/components/ui/Skeletons';

export async function generateMetadata(): Promise<Metadata> {
  await deferBuildToRequestWhenWordPressConfigured();
  const seo = await getHomepageSeo();
  return buildHomepageMetadata(getBaseSiteSettings(), seo);
}
import type { ArticleSummary, CategoryWithCount, HomepageSectionConfig } from '@/types/editorial';

async function resolveSectionArticles(
  sections: HomepageSectionConfig[],
): Promise<Map<string, ArticleSummary[]>> {
  const entries = await Promise.all(
    sections
      .filter((s) => Boolean(s.categorySlug))
      .map(async (s) => {
        const list = await getArticlesByCategory(s.categorySlug ?? '');
        return [s.id, list.slice(0, s.limit || 6)] as const;
      }),
  );
  return new Map(entries);
}

function renderMainSections(
  sections: HomepageSectionConfig[],
  articlesBySection: Map<string, ArticleSummary[]>,
) {
  const nodes: React.ReactNode[] = [];
  let i = 0;

  while (i < sections.length) {
    const current = sections[i];
    if (current.variant === 'dual-compact') {
      const compactGroup: HomepageSectionConfig[] = [];
      while (i < sections.length && sections[i].variant === 'dual-compact') {
        compactGroup.push(sections[i]);
        i += 1;
      }
      nodes.push(
        <div key={`compact-group-${compactGroup[0].id}`} className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {compactGroup.map((item) => (
            <CategorySection
              key={item.id}
              title={item.title}
              href={item.viewAllHref ?? `/category/${item.categorySlug ?? ''}`}
              articles={articlesBySection.get(item.id) ?? []}
              variant="dual-compact"
            />
          ))}
        </div>,
      );
      continue;
    }

    const mappedVariant =
      current.variant === 'feature-plus-grid' ||
      current.variant === 'overlay-pair' ||
      current.variant === 'wide-plus-three'
        ? current.variant
        : 'split-feature-list';

    nodes.push(
      <CategorySection
        key={current.id}
        title={current.title}
        href={current.viewAllHref ?? `/category/${current.categorySlug ?? ''}`}
        articles={articlesBySection.get(current.id) ?? []}
        variant={mappedVariant}
      />,
    );
    i += 1;
  }

  return nodes;
}

async function HomeContent() {
  await deferBuildToRequestWhenWordPressConfigured();
  const [settings, config, featuredArticles, trendingArticles, categories, teaserResult] =
    await Promise.all([
      getSiteSettings(),
      getHomepageSections(),
      getFeaturedArticles(4),
      getTrendingArticles(5),
      getCategories(),
      getHomepageCategoryTeasers(30),
    ]);

  const allConfiguredSections = [
    ...config.row1Main,
    ...config.row1Sidebar,
    config.techBand,
    ...config.row2Main,
    ...config.row2Sidebar,
  ];

  const articlesBySection = await resolveSectionArticles(allConfiguredSections);

  const organizationJsonLd = buildOrganizationJsonLd(settings);

  return (
    <main id="main-content" className="flex-1 pb-6">
      <h1 className="sr-only">
        {settings.name} — {settings.tagline}
      </h1>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(organizationJsonLd) }}
      />

      <div className="editorial-container">
        <FeaturedGrid articles={featuredArticles} />

        <AdSlot id="home-top-leaderboard" placement="homepage-between-sections" />

        {/* Row 1: Main 2/3 + Right Sidebar 1/3 */}
        <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            {renderMainSections(config.row1Main, articlesBySection)}
          </div>

          <div className="space-y-6 lg:col-span-4">
            {config.row1Sidebar.map((widget) => {
              if (widget.variant === 'sidebar-trending') {
                return (
                  <TrendingWidget
                    key={widget.id}
                    articles={trendingArticles.slice(0, widget.limit || 5)}
                    title={widget.title}
                  />
                );
              }
              if (widget.variant === 'sidebar-carousel') {
                return (
                  <SportsCarouselWidget
                    key={widget.id}
                    title={widget.title}
                    href={widget.viewAllHref ?? `/category/${widget.categorySlug ?? ''}`}
                    articles={articlesBySection.get(widget.id) ?? []}
                  />
                );
              }
              return (
                <SidebarListWidget
                  key={widget.id}
                  title={widget.title}
                  href={widget.viewAllHref ?? `/category/${widget.categorySlug ?? ''}`}
                  articles={articlesBySection.get(widget.id) ?? []}
                />
              );
            })}
            <WriteForUsCard
              siteName={settings.name}
              editorialEmail={settings.editorialEmail}
              categoryCount={categories.length}
            />
          </div>
        </div>
      </div>

      {/* Full-Width Band */}
      <div className="mt-8">
        <CategorySection
          title={config.techBand.title}
          href={config.techBand.viewAllHref ?? `/category/${config.techBand.categorySlug ?? 'tech'}`}
          articles={articlesBySection.get(config.techBand.id) ?? []}
          variant="overlay-pair"
        />
      </div>

      {/* Row 2: Main 2/3 + Right Sidebar 1/3 */}
      <div className="editorial-container mt-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            {renderMainSections(config.row2Main, articlesBySection)}
          </div>

          <div className="space-y-6 lg:col-span-4">
            {config.row2Sidebar.map((widget) => (
              <SidebarListWidget
                key={widget.id}
                title={widget.title}
                href={widget.viewAllHref ?? `/category/${widget.categorySlug ?? ''}`}
                articles={articlesBySection.get(widget.id) ?? []}
              />
            ))}
            <CategoryDirectoryWidget categories={categories} />
          </div>
        </div>
      </div>

      {/* Latest Posts Full-Width Band — up to 30 distinct-category, unique-image teasers */}
      <div className="editorial-container mt-8">
        <LatestPostsSection items={teaserResult.items} initialCount={4} step={8} />
      </div>

      {/* Additional Category Coverage */}
      <Suspense fallback={<CoverageDigestSkeleton />}>
        <CoverageDigestSection
          slugs={config.additionalCoverageCategories}
          categories={categories}
        />
      </Suspense>
    </main>
  );
}

export default function HomePage() {
  return (
    <>
      <SiteHeader />
      <Suspense
        fallback={
          <main id="main-content" className="flex-1 pb-6">
            <HomePageSkeleton />
          </main>
        }
      >
        <HomeContent />
      </Suspense>
      <SiteFooter />
    </>
  );
}

async function CoverageDigestSection({
  slugs,
  categories,
}: {
  slugs: string[];
  categories: CategoryWithCount[];
}) {
  const digestCategories = await Promise.all(
    slugs.map(async (slug) => {
      const category = categories.find((c) => c.slug === slug);
      const articles = await getArticlesByCategory(slug);
      return category ? { category, articles } : null;
    }),
  );

  const validDigest = digestCategories.filter(
    (item): item is NonNullable<typeof item> => Boolean(item),
  );

  return <CategoryDigestGrid items={validDigest} />;
}
