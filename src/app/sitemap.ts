import type { MetadataRoute } from 'next';
import { connection } from 'next/server';
import {
  getArticleSitemapEntries,
  getAuthors,
  getCategories,
  getSiteSettings,
} from '@/lib/content/repository';

function toSafeLastModified(primary?: string, fallback?: string): Date {
  for (const candidate of [primary, fallback]) {
    if (!candidate) continue;
    const parsed = new Date(candidate);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed;
    }
  }
  return new Date('2026-11-28T00:00:00Z');
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const [settings, articles, categories, authors] = await Promise.all([
    getSiteSettings(),
    getArticleSitemapEntries(),
    getCategories(),
    getAuthors(),
  ]);
  // Uses configured production URL; falls back to an unroutable placeholder when siteUrl is unset (where robots.txt disallows crawling)
  const baseUrl = (settings.siteUrl ?? 'https://example.invalid').replace(/\/$/, '');

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/`, changeFrequency: 'daily', priority: 1 },
    { url: `${baseUrl}/about-us`, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${baseUrl}/contact-us`, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${baseUrl}/write-for-us`, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${baseUrl}/editorial-policy`, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${baseUrl}/corrections-policy`, changeFrequency: 'monthly', priority: 0.4 },
    { url: `${baseUrl}/disclaimer`, changeFrequency: 'yearly', priority: 0.4 },
    { url: `${baseUrl}/privacy-policy`, changeFrequency: 'yearly', priority: 0.4 },
    { url: `${baseUrl}/cookie-policy`, changeFrequency: 'yearly', priority: 0.4 },
    { url: `${baseUrl}/terms`, changeFrequency: 'yearly', priority: 0.4 },
  ];

  // Exclude empty categories and subcategories from the indexable sitemap
  const categoryRoutes: MetadataRoute.Sitemap = categories
    .filter((cat) => cat.articleCount > 0)
    .map((cat) => ({
      url: `${baseUrl}/category/${cat.slug}`,
      changeFrequency: 'daily',
      priority: 0.8,
    }));

  const subcategoryRoutes: MetadataRoute.Sitemap = categories.flatMap((cat) =>
    cat.subcategories
      .filter((sub) => sub.articleCount > 0)
      .map((sub) => ({
        url: `${baseUrl}/category/${cat.slug}/${sub.slug}`,
        changeFrequency: 'weekly' as const,
        priority: 0.7,
      })),
  );

  // Published articles only (draft and needs_review excluded inside getArticles)
  const articleRoutes: MetadataRoute.Sitemap = articles.map((article) => ({
    url: `${baseUrl}/${article.slug}`,
    lastModified: toSafeLastModified(article.updatedAt, article.publishedAt),
    changeFrequency: 'weekly',
    priority: 0.7,
  }));

  // Active authors with at least one published article
  const authorRoutes: MetadataRoute.Sitemap = authors
    .filter((author) => author.articleCount > 0)
    .map((author) => ({
      url: `${baseUrl}/author/${author.slug}`,
      changeFrequency: 'weekly',
      priority: 0.4,
    }));

  return [
    ...staticRoutes,
    ...categoryRoutes,
    ...subcategoryRoutes,
    ...articleRoutes,
    ...authorRoutes,
  ];
}
