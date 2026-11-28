import type { MetadataRoute } from 'next';
import { siteSettings } from '@/config/site';
import {
  getArticles,
  getAuthors,
  getCategories,
  getTags,
} from '@/lib/content/repository';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = (siteSettings.siteUrl ?? 'http://localhost:3000').replace(/\/$/, '');

  const [articles, categories, authors, tags] = await Promise.all([
    getArticles(),
    getCategories(),
    getAuthors(),
    getTags(),
  ]);

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/`, changeFrequency: 'daily', priority: 1 },
    { url: `${baseUrl}/about-us`, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${baseUrl}/write-for-us`, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${baseUrl}/tools`, changeFrequency: 'weekly', priority: 0.7 },
    { url: `${baseUrl}/tools/da-pa-checker`, changeFrequency: 'weekly', priority: 0.7 },
    { url: `${baseUrl}/tools/google-index-checker`, changeFrequency: 'weekly', priority: 0.7 },
    { url: `${baseUrl}/tools/website-traffic-checker`, changeFrequency: 'weekly', priority: 0.7 },
    { url: `${baseUrl}/tools/xml-sitemap-generator`, changeFrequency: 'weekly', priority: 0.7 },
    { url: `${baseUrl}/contact-us`, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${baseUrl}/privacy-policy`, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${baseUrl}/terms`, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${baseUrl}/sitemap`, changeFrequency: 'weekly', priority: 0.4 },
  ];

  const categoryRoutes: MetadataRoute.Sitemap = categories.map((cat) => ({
    url: `${baseUrl}/category/${cat.slug}`,
    changeFrequency: 'daily',
    priority: 0.8,
  }));

  const articleRoutes: MetadataRoute.Sitemap = articles.map((article) => ({
    url: `${baseUrl}/${article.slug}`,
    lastModified: new Date(article.updatedAt ?? article.publishedAt),
    changeFrequency: 'weekly',
    priority: 0.7,
  }));

  const authorRoutes: MetadataRoute.Sitemap = authors.map((author) => ({
    url: `${baseUrl}/author/${author.slug}`,
    changeFrequency: 'weekly',
    priority: 0.4,
  }));

  const tagRoutes: MetadataRoute.Sitemap = tags.map((tag) => ({
    url: `${baseUrl}/tag/${tag.slug}`,
    changeFrequency: 'weekly',
    priority: 0.4,
  }));

  return [
    ...staticRoutes,
    ...categoryRoutes,
    ...articleRoutes,
    ...authorRoutes,
    ...tagRoutes,
  ];
}
