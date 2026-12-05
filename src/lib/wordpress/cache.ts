export const DEFAULT_PAGE_SIZE = 12;
export const MAX_PAGE_SIZE = 50;
export const MAX_PAGE_NUMBER = 1000;

export const CACHE_TAGS = {
  homepage: 'wp:homepage',
  articles: 'wp:articles',
  article: (slug: string) => `wp:article:${slug}`,
  articleId: (id: number | string) => `wp:article:id:${id}`,
  related: (categorySlug: string) => `wp:related:${categorySlug}`,
  categories: 'wp:categories',
  category: (slug: string) => `wp:category:${slug}`,
  subcategory: (catSlug: string, subSlug: string) => `wp:subcategory:${catSlug}:${subSlug}`,
  authors: 'wp:authors',
  author: (slug: string) => `wp:author:${slug}`,
  tags: 'wp:tags',
  tag: (slug: string) => `wp:tag:${slug}`,
  pages: 'wp:pages',
  page: (slug: string) => `wp:page:${slug}`,
  settings: 'wp:settings',
  sitemap: 'wp:sitemap',
} as const;

export const CACHE_LIFETIMES = {
  homepage: 'minutes',
  categories: 'minutes',
  articles: 'hours',
  authors: 'hours',
  tags: 'hours',
  pages: 'days',
  settings: 'hours',
} as const;

export function boundPageNumber(rawPage: unknown): number {
  const parsed = typeof rawPage === 'number' ? rawPage : Number.parseInt(String(rawPage ?? '1'), 10);
  if (!Number.isFinite(parsed) || parsed < 1) return 1;
  return Math.min(MAX_PAGE_NUMBER, Math.trunc(parsed));
}

export function boundPageSize(rawPerPage: unknown, fallback = DEFAULT_PAGE_SIZE): number {
  const parsed =
    typeof rawPerPage === 'number' ? rawPerPage : Number.parseInt(String(rawPerPage ?? fallback), 10);
  if (!Number.isFinite(parsed) || parsed < 1) return fallback;
  return Math.min(MAX_PAGE_SIZE, Math.trunc(parsed));
}
