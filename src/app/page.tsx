import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { FeaturedGrid } from '@/components/home/FeaturedGrid';
import { LatestPostsSection } from '@/components/home/LatestPostsSection';
import { CategoryDigestGrid, CategorySection } from '@/components/sections/CategorySection';
import { CategoryDirectoryWidget } from '@/components/sidebar/CategoryDirectoryWidget';
import { SidebarListWidget } from '@/components/sidebar/SidebarListWidget';
import { SportsCarouselWidget } from '@/components/sidebar/SportsCarouselWidget';
import { TrendingWidget } from '@/components/sidebar/TrendingWidget';
import {
  getArticlesByCategory,
  getCategories,
  getFeaturedArticles,
  getHomepageSections,
  getLatestArticles,
  getTrendingArticles,
} from '@/lib/content/repository';

export default async function HomePage() {
  const [
    config,
    featuredArticles,
    trendingArticles,
    categories,
    latestArticles,
    businessArticles,
    celebrityArticles,
    lifestyleArticles,
    newsArticles,
    sportsArticles,
    aiArticles,
    entertainmentArticles,
    techArticles,
    fashionArticles,
  ] = await Promise.all([
    getHomepageSections(),
    getFeaturedArticles(4),
    getTrendingArticles(5),
    getCategories(),
    getLatestArticles(16),
    getArticlesByCategory('business'),
    getArticlesByCategory('celebrity'),
    getArticlesByCategory('lifestyle'),
    getArticlesByCategory('news'),
    getArticlesByCategory('sports'),
    getArticlesByCategory('artificial-intelligence'),
    getArticlesByCategory('entertainment'),
    getArticlesByCategory('tech'),
    getArticlesByCategory('fashion'),
  ]);

  const digestCategories = await Promise.all(
    config.additionalCoverageCategories.map(async (slug) => {
      const category = categories.find((c) => c.slug === slug);
      const articles = await getArticlesByCategory(slug);
      return category ? { category, articles } : null;
    }),
  );

  const validDigest = digestCategories.filter(
    (item): item is NonNullable<typeof item> => Boolean(item),
  );

  return (
    <>
      <SiteHeader />

      <main id="main-content" className="flex-1 pb-6">
        <div className="editorial-container">
          <FeaturedGrid articles={featuredArticles} />

          {/* Row 1: Main 2/3 + Right Sidebar 1/3 */}
          <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-8">
              <CategorySection
                title="Business"
                href="/category/business"
                articles={businessArticles}
                variant="split-feature-list"
              />

              <CategorySection
                title="Celebrity"
                href="/category/celebrity"
                articles={celebrityArticles}
                variant="feature-plus-grid"
              />

              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <CategorySection
                  title="Lifestyle"
                  href="/category/lifestyle"
                  articles={lifestyleArticles}
                  variant="dual-compact"
                />
                <CategorySection
                  title="News"
                  href="/category/news"
                  articles={newsArticles}
                  variant="dual-compact"
                />
              </div>
            </div>

            <div className="space-y-6 lg:col-span-4">
              <TrendingWidget articles={trendingArticles} title="Trending Now" />
              <SportsCarouselWidget
                title="Sports"
                href="/category/sports"
                articles={sportsArticles}
              />
            </div>
          </div>
        </div>

        {/* Full-Width Band: Artificial Intelligence */}
        <div className="mt-8">
          <CategorySection
            title={config.aiBand.title}
            href={config.aiBand.viewAllHref}
            articles={aiArticles}
            variant="overlay-pair"
          />
        </div>

        {/* Row 2: Main 2/3 + Right Sidebar 1/3 */}
        <div className="editorial-container mt-8">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-8">
              <CategorySection
                title="Entertainment"
                href="/category/entertainment"
                articles={entertainmentArticles}
                variant="split-feature-list"
              />

              <CategorySection
                title="Tech"
                href="/category/tech"
                articles={techArticles}
                variant="wide-plus-three"
              />

              <LatestPostsSection articles={latestArticles} initialCount={4} step={4} />
            </div>

            <div className="space-y-6 lg:col-span-4">
              <SidebarListWidget
                title="Fashion"
                href="/category/fashion"
                articles={fashionArticles}
              />
              <CategoryDirectoryWidget categories={categories} />
            </div>
          </div>
        </div>

        {/* Additional Category Coverage: Crypto, Gaming, Education, Health, Biography, Travel, Real Estate, Blog */}
        <CategoryDigestGrid items={validDigest} />
      </main>

      <SiteFooter />
    </>
  );
}
