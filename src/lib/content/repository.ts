import { cache } from 'react';
import { cacheLife, cacheTag } from 'next/cache';
import { resolveAllowIndexing, resolveDeploymentUrl } from '@/config/site';
import { seoToolsCatalog, toolsOverviewContent } from '@/content/tools';
import { loadCmsCatalog, type CmsCatalog } from '@/lib/content/cms';
import {
  DEFAULT_HOMEPAGE_TEASER_LIMIT,
  selectHomepageCategoryTeasers,
  type HomepageTeaserSelectionResult,
} from '@/lib/content/homepage-teasers';
import { calculateReadingTime, countContentWords, extractHeadings } from '@/lib/utils/editorial';
import {
  boundPageNumber,
  boundPageSize,
  CACHE_LIFETIMES,
  CACHE_TAGS,
  DEFAULT_PAGE_SIZE,
} from '@/lib/wordpress/cache';
import { isWordPressConfigured } from '@/lib/wordpress/client';
import {
  wpGetAdjacentArticlesForArticle,
  wpGetArticleBySlug,
  wpGetArticleSitemapEntries,
  wpGetAuthorBySlug,
  wpGetAuthorSeo,
  wpGetAuthorSitemapEntries,
  wpGetAuthors,
  wpGetBootstrapLatestArticles,
  wpGetCategories,
  wpGetCategoryBySlug,
  wpGetCategoryGroupedPostSitemapEntries,
  wpGetCategorySeo,
  wpGetCategorySitemapEntries,
  wpGetContactPageSettings,
  wpGetFlaggedArticles,
  wpGetHomepageCategoryTeasers,
  wpGetHomepageSeo,
  wpGetPageBySlug,
  wpGetPageSitemapEntries,
  wpGetPaginatedArticles,
  wpGetPaginatedArticlesByCategory,
  wpGetPaginatedArticlesBySubcategory,
  wpGetPaginatedArticlesByTag,
  wpGetPaginatedAuthorArticles,
  wpGetRelatedArticlesForArticle,
  wpGetSubcategoryBySlugs,
  wpGetSubcategorySeo,
  wpGetTagBySlug,
  wpGetTagSeo,
  wpGetTags,
  wpSearchArticlesPaginated,
} from '@/lib/wordpress/queries';
import type { PaginatedResult, WpContactPageAcf } from '@/lib/wordpress/types';
import type {
  Article,
  ArticleDetail,
  ArticleSummary,
  Author,
  Category,
  CategoryWithCount,
  HomepageSectionsConfig,
  SiteSettings,
  StaticPage,
  Subcategory,
  SubcategoryWithCount,
  Tag,
  WriteForUsEditorialContent,
} from '@/types/editorial';
import type { ToolDefinition } from '@/types/tools';

const getCmsCatalog = cache((): CmsCatalog => loadCmsCatalog());

function buildLookups(catalog: CmsCatalog) {
  const categoryById = new Map<string, Category>(catalog.categories.map((c) => [c.id, c]));
  const categoryBySlug = new Map<string, Category>(catalog.categories.map((c) => [c.slug, c]));
  const subcategoryById = new Map<string, Subcategory>(catalog.subcategories.map((s) => [s.id, s]));
  const authorById = new Map<string, Author>(catalog.authors.map((a) => [a.id, a]));
  const authorBySlug = new Map<string, Author>(catalog.authors.map((a) => [a.slug, a]));
  const tagBySlug = new Map<string, Tag>(catalog.tags.map((t) => [t.slug, t]));
  const publishedArticles = catalog.articles.filter(
    (a) => a.editorialStatus === 'published',
  );

  return {
    categoryById,
    categoryBySlug,
    subcategoryById,
    authorById,
    authorBySlug,
    tagBySlug,
    publishedArticles,
  };
}

function toArticleSummary(
  article: Article,
  catalog: CmsCatalog,
  lookups: ReturnType<typeof buildLookups>,
): ArticleSummary {
  const category = lookups.categoryById.get(article.categoryId) ?? catalog.categories[0];
  const subcategory =
    lookups.subcategoryById.get(article.subcategoryId) ?? catalog.subcategories[0];
  const author = lookups.authorById.get(article.authorId) ?? catalog.authors[0];
  const resolvedTags = article.tagSlugs
    .map((slug) => lookups.tagBySlug.get(slug))
    .filter((tag): tag is Tag => Boolean(tag));

  return {
    id: article.id,
    slug: article.slug,
    title: article.title,
    excerpt: article.excerpt,
    category,
    subcategory,
    tags: resolvedTags,
    author,
    publishedAt: article.publishedAt,
    updatedAt: article.updatedAt,
    coverImage: article.coverImage,
    flags: article.flags,
    readingTimeMinutes: calculateReadingTime(article.content),
  };
}

function toArticleDetail(
  article: Article,
  catalog: CmsCatalog,
  lookups: ReturnType<typeof buildLookups>,
): ArticleDetail {
  const summary = toArticleSummary(article, catalog, lookups);
  return {
    ...summary,
    content: article.content,
    wordCount: countContentWords(article.content),
    headings: extractHeadings(article.content),
    ...(article.seo ? { seo: article.seo } : {}),
  };
}

function sortByNewest(list: Article[]): Article[] {
  return [...list].sort(
    (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime(),
  );
}

function paginateSlice<T>(items: T[], rawPage: number, rawPerPage: number): PaginatedResult<T> {
  const page = boundPageNumber(rawPage);
  const perPage = boundPageSize(rawPerPage, DEFAULT_PAGE_SIZE);
  const total = items.length;
  const totalPages = total > 0 ? Math.ceil(total / perPage) : 0;
  const offset = (page - 1) * perPage;
  const pageItems = items.slice(offset, offset + perPage);
  const hasPreviousPage = page > 1 && totalPages > 0;
  const hasNextPage = page < totalPages;

  return {
    items: pageItems,
    pagination: {
      page,
      perPage,
      total,
      totalPages,
      hasPreviousPage,
      hasNextPage,
      previousPage: hasPreviousPage ? Math.min(page - 1, totalPages) : null,
      nextPage: hasNextPage ? page + 1 : null,
    },
  };
}

const getSortedSummariesCached = cache(async (): Promise<ArticleSummary[]> => {
  'use cache';
  cacheLife(CACHE_LIFETIMES.articles);
  cacheTag(CACHE_TAGS.articles);
  const catalog = getCmsCatalog();
  const lookups = buildLookups(catalog);
  return sortByNewest(lookups.publishedArticles).map((a) =>
    toArticleSummary(a, catalog, lookups),
  );
});

export async function getArticles(options?: {
  page?: number;
  perPage?: number;
}): Promise<ArticleSummary[]> {
  if (isWordPressConfigured()) {
    const page = options?.page ?? 1;
    const perPage = options?.perPage ?? 24;
    if (page === 1 && perPage <= 24) {
      return wpGetBootstrapLatestArticles(perPage);
    }
    const res = await wpGetPaginatedArticles({ page, perPage });
    return res.items;
  }
  const all = await getSortedSummariesCached();
  if (options?.perPage || options?.page) {
    return paginateSlice(all, options.page ?? 1, options.perPage ?? DEFAULT_PAGE_SIZE).items;
  }
  return all;
}

export async function getPaginatedArticles(options?: {
  page?: number;
  perPage?: number;
  order?: 'asc' | 'desc';
}): Promise<PaginatedResult<ArticleSummary>> {
  const page = boundPageNumber(options?.page ?? 1);
  const perPage = boundPageSize(options?.perPage ?? DEFAULT_PAGE_SIZE);
  if (isWordPressConfigured()) {
    return wpGetPaginatedArticles({ page, perPage, order: options?.order });
  }
  const all = await getSortedSummariesCached();
  const ordered = options?.order === 'asc' ? [...all].reverse() : all;
  return paginateSlice(ordered, page, perPage);
}

async function getLocalArticleBySlugCached(slug: string): Promise<ArticleDetail | null> {
  'use cache';
  cacheLife(CACHE_LIFETIMES.articles);
  cacheTag(CACHE_TAGS.articles, CACHE_TAGS.article(slug));
  const catalog = getCmsCatalog();
  const lookups = buildLookups(catalog);
  const found = lookups.publishedArticles.find((a) => a.slug === slug);
  return found ? toArticleDetail(found, catalog, lookups) : null;
}

export async function getArticleBySlug(slug: string): Promise<ArticleDetail | null> {
  if (isWordPressConfigured()) {
    return wpGetArticleBySlug(slug);
  }
  return getLocalArticleBySlugCached(slug);
}

export async function getAdjacentArticles(
  slug: string,
): Promise<{ previous: ArticleSummary | null; next: ArticleSummary | null }> {
  if (isWordPressConfigured()) {
    const current = await wpGetArticleBySlug(slug);
    if (!current) return { previous: null, next: null };
    return wpGetAdjacentArticlesForArticle(current);
  }
  const sorted = await getSortedSummariesCached();
  const idx = sorted.findIndex((a) => a.slug === slug);
  if (idx === -1) return { previous: null, next: null };
  return {
    previous: idx < sorted.length - 1 ? sorted[idx + 1] : null,
    next: idx > 0 ? sorted[idx - 1] : null,
  };
}

async function getLocalCategoriesCached(): Promise<CategoryWithCount[]> {
  'use cache';
  cacheLife(CACHE_LIFETIMES.categories);
  cacheTag(CACHE_TAGS.categories, CACHE_TAGS.homepage);
  const catalog = getCmsCatalog();
  const lookups = buildLookups(catalog);
  const categoryCounts = new Map<string, number>();
  const subCounts = new Map<string, number>();

  for (const article of lookups.publishedArticles) {
    categoryCounts.set(article.categoryId, (categoryCounts.get(article.categoryId) ?? 0) + 1);
    subCounts.set(article.subcategoryId, (subCounts.get(article.subcategoryId) ?? 0) + 1);
  }

  return catalog.categories.map((cat) => {
    const catSubs: SubcategoryWithCount[] = catalog.subcategories
      .filter((s) => s.parentCategoryId === cat.id)
      .map((s) => ({
        ...s,
        parentCategorySlug: cat.slug,
        parentCategoryName: cat.name,
        articleCount: subCounts.get(s.id) ?? 0,
      }));

    return {
      ...cat,
      articleCount: categoryCounts.get(cat.id) ?? 0,
      subcategories: catSubs,
    };
  });
}

export async function getCategories(): Promise<CategoryWithCount[]> {
  if (isWordPressConfigured()) {
    return wpGetCategories();
  }
  return getLocalCategoriesCached();
}

export async function getCategoryBySlug(slug: string): Promise<CategoryWithCount | null> {
  if (isWordPressConfigured()) {
    return wpGetCategoryBySlug(slug);
  }
  const all = await getCategories();
  return all.find((c) => c.slug === slug) ?? null;
}

export async function getSubcategoryBySlugs(
  categorySlug: string,
  subcategorySlug: string,
): Promise<{ category: CategoryWithCount; subcategory: SubcategoryWithCount } | null> {
  if (isWordPressConfigured()) {
    return wpGetSubcategoryBySlugs(categorySlug, subcategorySlug);
  }
  const category = await getCategoryBySlug(categorySlug);
  if (!category) return null;
  const subcategory = category.subcategories.find((s) => s.slug === subcategorySlug);
  if (!subcategory) return null;
  return { category, subcategory };
}

export async function getPaginatedArticlesByCategory(input: {
  categorySlug: string;
  page?: number;
  perPage?: number;
  sort?: 'newest' | 'oldest';
}): Promise<PaginatedResult<ArticleSummary>> {
  const page = boundPageNumber(input.page ?? 1);
  const perPage = boundPageSize(input.perPage ?? DEFAULT_PAGE_SIZE);
  const sort = input.sort === 'oldest' ? 'oldest' : 'newest';

  if (isWordPressConfigured()) {
    return wpGetPaginatedArticlesByCategory({
      categorySlug: input.categorySlug,
      page,
      perPage,
      sort,
    });
  }

  const all = await getArticlesByCategory(input.categorySlug, sort);
  return paginateSlice(all, page, perPage);
}

async function getLocalArticlesByCategoryCached(
  categorySlug: string,
  sort: 'newest' | 'oldest' = 'newest',
): Promise<ArticleSummary[]> {
  'use cache';
  cacheLife(CACHE_LIFETIMES.categories);
  cacheTag(CACHE_TAGS.articles, CACHE_TAGS.category(categorySlug));
  const catalog = getCmsCatalog();
  const lookups = buildLookups(catalog);
  const cat = lookups.categoryBySlug.get(categorySlug);
  if (!cat) return [];
  const filtered = lookups.publishedArticles.filter((a) => a.categoryId === cat.id);
  const ordered =
    sort === 'oldest' ? [...sortByNewest(filtered)].reverse() : sortByNewest(filtered);
  return ordered.map((a) => toArticleSummary(a, catalog, lookups));
}

export async function getArticlesByCategory(
  categorySlug: string,
  sort: 'newest' | 'oldest' = 'newest',
): Promise<ArticleSummary[]> {
  if (isWordPressConfigured()) {
    const res = await wpGetPaginatedArticlesByCategory({
      categorySlug,
      page: 1,
      perPage: DEFAULT_PAGE_SIZE,
      sort,
    });
    return res.items;
  }
  return getLocalArticlesByCategoryCached(categorySlug, sort);
}

export async function getPaginatedArticlesBySubcategory(input: {
  categorySlug: string;
  subcategorySlug: string;
  page?: number;
  perPage?: number;
  sort?: 'newest' | 'oldest';
}): Promise<PaginatedResult<ArticleSummary>> {
  const page = boundPageNumber(input.page ?? 1);
  const perPage = boundPageSize(input.perPage ?? DEFAULT_PAGE_SIZE);
  const sort = input.sort === 'oldest' ? 'oldest' : 'newest';

  if (isWordPressConfigured()) {
    return wpGetPaginatedArticlesBySubcategory({
      categorySlug: input.categorySlug,
      subcategorySlug: input.subcategorySlug,
      page,
      perPage,
      sort,
    });
  }

  const all = await getArticlesBySubcategory(input.categorySlug, input.subcategorySlug, sort);
  return paginateSlice(all, page, perPage);
}

async function getLocalArticlesBySubcategoryCached(
  categorySlug: string,
  subcategorySlug: string,
  sort: 'newest' | 'oldest' = 'newest',
): Promise<ArticleSummary[]> {
  'use cache';
  cacheLife(CACHE_LIFETIMES.categories);
  cacheTag(
    CACHE_TAGS.articles,
    CACHE_TAGS.category(categorySlug),
    CACHE_TAGS.subcategory(categorySlug, subcategorySlug),
  );
  const catalog = getCmsCatalog();
  const lookups = buildLookups(catalog);
  const cat = lookups.categoryBySlug.get(categorySlug);
  if (!cat) return [];
  const sub = catalog.subcategories.find(
    (s) => s.parentCategoryId === cat.id && s.slug === subcategorySlug,
  );
  if (!sub) return [];
  const filtered = lookups.publishedArticles.filter((a) => a.subcategoryId === sub.id);
  const ordered =
    sort === 'oldest' ? [...sortByNewest(filtered)].reverse() : sortByNewest(filtered);
  return ordered.map((a) => toArticleSummary(a, catalog, lookups));
}

export async function getArticlesBySubcategory(
  categorySlug: string,
  subcategorySlug: string,
  sort: 'newest' | 'oldest' = 'newest',
): Promise<ArticleSummary[]> {
  if (isWordPressConfigured()) {
    const res = await wpGetPaginatedArticlesBySubcategory({
      categorySlug,
      subcategorySlug,
      page: 1,
      perPage: DEFAULT_PAGE_SIZE,
      sort,
    });
    return res.items;
  }
  return getLocalArticlesBySubcategoryCached(categorySlug, subcategorySlug, sort);
}

async function getLocalAuthorsCached(): Promise<
  Array<Author & { category: Category; articleCount: number }>
> {
  'use cache';
  cacheLife(CACHE_LIFETIMES.authors);
  cacheTag(CACHE_TAGS.authors);
  const catalog = getCmsCatalog();
  const lookups = buildLookups(catalog);
  const counts = new Map<string, number>();
  for (const article of lookups.publishedArticles) {
    counts.set(article.authorId, (counts.get(article.authorId) ?? 0) + 1);
  }
  return catalog.authors.map((a) => ({
    ...a,
    category: lookups.categoryById.get(a.categoryId) ?? catalog.categories[0],
    articleCount: counts.get(a.id) ?? 0,
  }));
}

export async function getAuthors(): Promise<
  Array<Author & { category: Category; articleCount: number }>
> {
  if (isWordPressConfigured()) {
    return wpGetAuthors();
  }
  return getLocalAuthorsCached();
}

async function getLocalAuthorBySlugCached(
  slug: string,
): Promise<(Author & { category: Category; articleCount?: number }) | null> {
  'use cache';
  cacheLife(CACHE_LIFETIMES.authors);
  cacheTag(CACHE_TAGS.authors, CACHE_TAGS.author(slug));
  const catalog = getCmsCatalog();
  const lookups = buildLookups(catalog);
  const found = lookups.authorBySlug.get(slug);
  if (!found) return null;
  return {
    ...found,
    category: lookups.categoryById.get(found.categoryId) ?? catalog.categories[0],
  };
}

export async function getAuthorBySlug(
  slug: string,
): Promise<(Author & { category: Category; articleCount?: number }) | null> {
  if (isWordPressConfigured()) {
    return wpGetAuthorBySlug(slug);
  }
  return getLocalAuthorBySlugCached(slug);
}

export async function getPaginatedArticlesByAuthor(input: {
  authorSlug: string;
  page?: number;
  perPage?: number;
  order?: 'asc' | 'desc';
}): Promise<PaginatedResult<ArticleSummary>> {
  const page = boundPageNumber(input.page ?? 1);
  const perPage = boundPageSize(input.perPage ?? DEFAULT_PAGE_SIZE);
  if (isWordPressConfigured()) {
    return wpGetPaginatedAuthorArticles({
      authorSlug: input.authorSlug,
      page,
      perPage,
      order: input.order,
    });
  }
  const all = await getArticlesByAuthor(input.authorSlug);
  const ordered = input.order === 'asc' ? [...all].reverse() : all;
  return paginateSlice(ordered, page, perPage);
}

async function getLocalArticlesByAuthorCached(authorSlug: string): Promise<ArticleSummary[]> {
  'use cache';
  cacheLife(CACHE_LIFETIMES.authors);
  cacheTag(CACHE_TAGS.articles, CACHE_TAGS.author(authorSlug));
  const catalog = getCmsCatalog();
  const lookups = buildLookups(catalog);
  const author = lookups.authorBySlug.get(authorSlug);
  if (!author) return [];
  return sortByNewest(
    lookups.publishedArticles.filter((a) => a.authorId === author.id),
  ).map((a) => toArticleSummary(a, catalog, lookups));
}

export async function getArticlesByAuthor(authorSlug: string): Promise<ArticleSummary[]> {
  if (isWordPressConfigured()) {
    const res = await wpGetPaginatedAuthorArticles({
      authorSlug,
      page: 1,
      perPage: DEFAULT_PAGE_SIZE,
    });
    return res.items;
  }
  return getLocalArticlesByAuthorCached(authorSlug);
}

async function getLocalTagsCached(): Promise<Array<Tag & { articleCount: number }>> {
  'use cache';
  cacheLife(CACHE_LIFETIMES.tags);
  cacheTag(CACHE_TAGS.tags);
  const catalog = getCmsCatalog();
  const lookups = buildLookups(catalog);
  const counts = new Map<string, number>();
  for (const article of lookups.publishedArticles) {
    for (const tagSlug of article.tagSlugs) {
      counts.set(tagSlug, (counts.get(tagSlug) ?? 0) + 1);
    }
  }
  return catalog.tags
    .map((t) => ({
      ...t,
      articleCount: counts.get(t.slug) ?? 0,
    }))
    .filter((t) => t.articleCount > 0);
}

export async function getTags(): Promise<Array<Tag & { articleCount: number }>> {
  if (isWordPressConfigured()) {
    return wpGetTags();
  }
  return getLocalTagsCached();
}

async function getLocalTagBySlugCached(slug: string): Promise<Tag | null> {
  'use cache';
  cacheLife(CACHE_LIFETIMES.tags);
  cacheTag(CACHE_TAGS.tags, CACHE_TAGS.tag(slug));
  const catalog = getCmsCatalog();
  return catalog.tags.find((t) => t.slug === slug) ?? null;
}

export async function getTagBySlug(slug: string): Promise<Tag | null> {
  if (isWordPressConfigured()) {
    return wpGetTagBySlug(slug);
  }
  return getLocalTagBySlugCached(slug);
}

export async function getPaginatedArticlesByTag(input: {
  tagSlug: string;
  page?: number;
  perPage?: number;
}): Promise<PaginatedResult<ArticleSummary>> {
  const page = boundPageNumber(input.page ?? 1);
  const perPage = boundPageSize(input.perPage ?? DEFAULT_PAGE_SIZE);
  if (isWordPressConfigured()) {
    return wpGetPaginatedArticlesByTag({ tagSlug: input.tagSlug, page, perPage });
  }
  const all = await getArticlesByTag(input.tagSlug);
  return paginateSlice(all, page, perPage);
}

async function getLocalArticlesByTagCached(tagSlug: string): Promise<ArticleSummary[]> {
  'use cache';
  cacheLife(CACHE_LIFETIMES.articles);
  cacheTag(CACHE_TAGS.articles, CACHE_TAGS.tag(tagSlug));
  const catalog = getCmsCatalog();
  const lookups = buildLookups(catalog);
  return sortByNewest(
    lookups.publishedArticles.filter((a) => a.tagSlugs.includes(tagSlug)),
  ).map((a) => toArticleSummary(a, catalog, lookups));
}

export async function getArticlesByTag(tagSlug: string): Promise<ArticleSummary[]> {
  if (isWordPressConfigured()) {
    const res = await wpGetPaginatedArticlesByTag({
      tagSlug,
      page: 1,
      perPage: DEFAULT_PAGE_SIZE,
    });
    return res.items;
  }
  return getLocalArticlesByTagCached(tagSlug);
}

export async function getFeaturedArticles(limit = 4): Promise<ArticleSummary[]> {
  if (isWordPressConfigured()) {
    return wpGetFlaggedArticles('is_featured', limit);
  }
  const sorted = await getSortedSummariesCached();
  const featured = sorted.filter((a) => a.flags.isFeatured);
  return (featured.length >= limit ? featured : sorted).slice(0, limit);
}

export async function getBreakingNews(limit = 6): Promise<ArticleSummary[]> {
  if (isWordPressConfigured()) {
    return wpGetFlaggedArticles('is_breaking', limit);
  }
  const sorted = await getSortedSummariesCached();
  const breaking = sorted.filter((a) => a.flags.isBreaking);
  return (breaking.length > 0 ? breaking : sorted).slice(0, limit);
}

export async function getTrendingArticles(limit = 5): Promise<ArticleSummary[]> {
  if (isWordPressConfigured()) {
    return wpGetFlaggedArticles('is_trending', limit);
  }
  const sorted = await getSortedSummariesCached();
  const trending = sorted.filter((a) => a.flags.isTrending);
  return (trending.length >= limit ? trending : sorted).slice(0, limit);
}

export async function getLatestArticles(limit = 12, offset = 0): Promise<ArticleSummary[]> {
  if (isWordPressConfigured()) {
    if (offset === 0 && limit <= 24) {
      return wpGetBootstrapLatestArticles(limit);
    }
    const page = Math.floor(offset / Math.max(1, limit)) + 1;
    const res = await wpGetPaginatedArticles({ page, perPage: limit });
    return res.items;
  }
  const sorted = await getSortedSummariesCached();
  return sorted.slice(offset, offset + limit);
}

export async function getHomepageCategoryTeasers(
  limit = DEFAULT_HOMEPAGE_TEASER_LIMIT,
): Promise<HomepageTeaserSelectionResult> {
  if (isWordPressConfigured()) {
    return wpGetHomepageCategoryTeasers(limit);
  }
  const sorted = await getSortedSummariesCached();
  return selectHomepageCategoryTeasers(sorted, limit);
}

export async function getRelatedArticles(
  articleSlug: string,
  limit = 4,
): Promise<ArticleSummary[]> {
  if (isWordPressConfigured()) {
    const current = await wpGetArticleBySlug(articleSlug);
    if (!current) return getLatestArticles(limit, 0);
    return wpGetRelatedArticlesForArticle(current, limit);
  }
  const sorted = await getSortedSummariesCached();
  const current = sorted.find((a) => a.slug === articleSlug);
  if (!current) return sorted.slice(0, limit);

  const currentTagSet = new Set(current.tags.map((t) => t.slug));
  const scored = sorted
    .filter((a) => a.slug !== articleSlug)
    .map((candidate) => {
      let score = 0;
      if (candidate.subcategory.id === current.subcategory.id) score += 5;
      if (candidate.category.id === current.category.id) score += 3;
      for (const tag of candidate.tags) {
        if (currentTagSet.has(tag.slug)) score += 2;
      }
      return { candidate, score };
    })
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, limit).map((item) => item.candidate);
}

export async function searchArticlesPaginated(input: {
  query: string;
  categorySlug?: string;
  page?: number;
  perPage?: number;
}): Promise<PaginatedResult<ArticleSummary>> {
  const page = boundPageNumber(input.page ?? 1);
  const perPage = boundPageSize(input.perPage ?? DEFAULT_PAGE_SIZE);

  if (isWordPressConfigured()) {
    return wpSearchArticlesPaginated({
      query: input.query,
      categorySlug: input.categorySlug,
      page,
      perPage,
    });
  }

  const all = await searchArticles(input.query, input.categorySlug);
  return paginateSlice(all, page, perPage);
}

export async function searchArticles(
  rawQuery: string,
  categorySlugFilter?: string,
): Promise<ArticleSummary[]> {
  if (isWordPressConfigured()) {
    const res = await wpSearchArticlesPaginated({
      query: rawQuery,
      categorySlug: categorySlugFilter,
      page: 1,
      perPage: DEFAULT_PAGE_SIZE,
    });
    return res.items;
  }

  const query = rawQuery.trim().toLowerCase();
  const sorted = await getSortedSummariesCached();

  const pool = categorySlugFilter
    ? sorted.filter((a) => a.category.slug === categorySlugFilter)
    : sorted;

  if (!query) {
    return categorySlugFilter ? pool : [];
  }

  const terms = query.split(/\s+/).filter(Boolean);

  return pool
    .map((article) => {
      const title = article.title.toLowerCase();
      const excerpt = article.excerpt.toLowerCase();
      const category = article.category.name.toLowerCase();
      const subcategory = article.subcategory.name.toLowerCase();
      const author = article.author.name.toLowerCase();
      const tagText = article.tags.map((t) => t.name.toLowerCase()).join(' ');
      const haystack = `${title} ${excerpt} ${category} ${subcategory} ${author} ${tagText}`;

      const matchesAll = terms.every((term) => haystack.includes(term));
      if (!matchesAll) return null;

      let score = 0;
      if (title.includes(query)) score += 10;
      for (const term of terms) {
        if (title.includes(term)) score += 4;
        if (subcategory.includes(term)) score += 3;
        if (category.includes(term)) score += 3;
        if (tagText.includes(term)) score += 2;
        if (author.includes(term)) score += 2;
        if (excerpt.includes(term)) score += 1;
      }
      return { article, score };
    })
    .filter((entry): entry is { article: ArticleSummary; score: number } => Boolean(entry))
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.article);
}

export async function getHomepageSections(): Promise<HomepageSectionsConfig> {
  'use cache';
  cacheLife(CACHE_LIFETIMES.homepage);
  cacheTag(CACHE_TAGS.homepage);
  return getCmsCatalog().homepageSettings;
}

export function getBaseSiteSettings(): SiteSettings {
  const base = getCmsCatalog().siteSettings;
  const siteUrl = resolveDeploymentUrl() ?? base.siteUrl;
  return {
    ...base,
    siteUrl,
    allowIndexing: resolveAllowIndexing(siteUrl),
  };
}

export async function getSiteSettings(): Promise<SiteSettings> {
  'use cache';
  cacheLife(CACHE_LIFETIMES.settings);
  cacheTag(CACHE_TAGS.settings);
  const localSettings = getBaseSiteSettings();
  if (isWordPressConfigured()) {
    const acf = await wpGetContactPageSettings();
    if (acf?.contact_email && !process.env.NEXT_PUBLIC_EDITORIAL_EMAIL) {
      return {
        ...localSettings,
        editorialEmail: acf.contact_email,
      };
    }
  }
  return localSettings;
}

export async function getContactPageConfig(): Promise<WpContactPageAcf | undefined> {
  if (!isWordPressConfigured()) return undefined;
  const acf = await wpGetContactPageSettings();
  const envEmail = process.env.NEXT_PUBLIC_EDITORIAL_EMAIL?.trim();
  if (acf && envEmail) {
    return {
      ...acf,
      contact_email: envEmail,
    };
  }
  return acf;
}

export async function getWriteForUsContent(): Promise<WriteForUsEditorialContent> {
  'use cache';
  cacheLife(CACHE_LIFETIMES.pages);
  cacheTag(CACHE_TAGS.pages, CACHE_TAGS.page('write-for-us'));
  const base = getCmsCatalog().writeForUsContent;
  if (isWordPressConfigured()) {
    const wpPage = await wpGetPageBySlug('write-for-us');
    if (wpPage) {
      return {
        ...base,
        title: wpPage.title || base.title,
        seoTitle: wpPage.seoTitle || base.seoTitle,
        seoDescription: wpPage.seo?.fromRankMath
          ? (wpPage.seo.metaDescription ?? '')
          : (wpPage.seoDescription || base.seoDescription),
        ...(wpPage.seo ? { seo: wpPage.seo } : {}),
        ...(wpPage.content?.length > 0 ? { bodyBlocks: wpPage.content } : {}),
      };
    }
  }
  return base;
}

async function getLocalStaticPageBySlugCached(slug: string): Promise<StaticPage | null> {
  'use cache';
  cacheLife(CACHE_LIFETIMES.pages);
  cacheTag(CACHE_TAGS.pages, CACHE_TAGS.page(slug));
  return getCmsCatalog().staticPages.find((p) => p.slug === slug) ?? null;
}

export async function getStaticPageBySlug(slug: string): Promise<StaticPage | null> {
  if (isWordPressConfigured()) {
    const wpPage = await wpGetPageBySlug(slug);
    if (wpPage) return wpPage;
  }
  return getLocalStaticPageBySlugCached(slug);
}

export async function getSeoTools(): Promise<ToolDefinition[]> {
  'use cache';
  cacheLife(CACHE_LIFETIMES.pages);
  cacheTag(CACHE_TAGS.pages);
  return seoToolsCatalog;
}

export async function getSeoToolBySlug(slug: string): Promise<ToolDefinition | null> {
  'use cache';
  cacheLife(CACHE_LIFETIMES.pages);
  cacheTag(CACHE_TAGS.pages, CACHE_TAGS.page(slug));
  return seoToolsCatalog.find((t) => t.slug === slug) ?? null;
}

export async function getToolsOverviewContent() {
  return toolsOverviewContent;
}

export async function getHomepageSeo() {
  return isWordPressConfigured() ? wpGetHomepageSeo() : null;
}

export async function getCategorySeo(slug: string) {
  return isWordPressConfigured() ? wpGetCategorySeo(slug) : null;
}

export async function getSubcategorySeo(categorySlug: string, subcategorySlug: string) {
  return isWordPressConfigured() ? wpGetSubcategorySeo(categorySlug, subcategorySlug) : null;
}

export async function getAuthorSeo(slug: string) {
  return isWordPressConfigured() ? wpGetAuthorSeo(slug) : null;
}

export async function getTagSeo(slug: string) {
  return isWordPressConfigured() ? wpGetTagSeo(slug) : null;
}

export async function getPageSeoBySlug(slug: string) {
  if (!isWordPressConfigured()) return null;
  const page = await wpGetPageBySlug(slug);
  return page?.seo ?? null;
}

export async function getArticleSitemapEntries(): Promise<
  Array<{ slug: string; publishedAt: string; updatedAt?: string }>
> {
  if (isWordPressConfigured()) {
    return wpGetArticleSitemapEntries();
  }
  const all = await getSortedSummariesCached();
  return all.map((a) => ({
    slug: a.slug,
    publishedAt: a.publishedAt,
    ...(a.updatedAt ? { updatedAt: a.updatedAt } : {}),
  }));
}

export async function getPostSitemapEntries(): Promise<
  Array<{
    slug: string;
    publishedAt: string;
    updatedAt?: string;
    featuredImageUrl?: string;
    featuredImageAlt?: string;
    featuredImageWidth?: number;
    featuredImageHeight?: number;
  }>
> {
  if (!isWordPressConfigured()) return [];
  return wpGetArticleSitemapEntries();
}

export async function getPageSitemapEntries(): Promise<
  Array<{
    slug: string;
    modifiedAt?: string;
    title: string;
    canonical?: string;
  }>
> {
  if (!isWordPressConfigured()) return [];
  return wpGetPageSitemapEntries();
}

export async function getCategoryGroupedPostSitemapEntries() {
  if (!isWordPressConfigured()) return [];
  return wpGetCategoryGroupedPostSitemapEntries();
}

export async function getCategorySitemapEntries(): Promise<
  Array<{
    slug: string;
    parentSlug?: string;
    articleCount: number;
    lastmod?: string;
  }>
> {
  if (!isWordPressConfigured()) return [];
  return wpGetCategorySitemapEntries();
}

export async function getSubcategorySitemapEntries(): Promise<
  Array<{
    slug: string;
    parentSlug?: string;
    articleCount: number;
    lastmod?: string;
  }>
> {
  if (!isWordPressConfigured()) return [];
  const all = await wpGetCategorySitemapEntries();
  return all.filter((entry) => Boolean(entry.parentSlug));
}

export async function getAuthorSitemapEntries(): Promise<
  Array<{
    slug: string;
    articleCount: number;
    name?: string;
    lastmod?: string;
  }>
> {
  if (!isWordPressConfigured()) return [];
  return wpGetAuthorSitemapEntries();
}

async function getLocalAllArticleSlugsCached(): Promise<string[]> {
  'use cache';
  cacheLife(CACHE_LIFETIMES.articles);
  cacheTag(CACHE_TAGS.articles);
  const { publishedArticles } = buildLookups(getCmsCatalog());
  return publishedArticles.map((a) => a.slug);
}

export async function getAllArticleSlugs(): Promise<string[]> {
  if (isWordPressConfigured()) {
    const entries = await wpGetArticleSitemapEntries();
    return entries.map((e) => e.slug);
  }
  return getLocalAllArticleSlugsCached();
}

export async function getAllCategorySlugs(): Promise<string[]> {
  const categories = await getCategories();
  return categories.map((c) => c.slug);
}

export async function getAllSubcategoryParams(): Promise<
  Array<{ categorySlug: string; subcategorySlug: string }>
> {
  const categories = await getCategories();
  return categories.flatMap((cat) =>
    cat.subcategories.map((sub) => ({
      categorySlug: cat.slug,
      subcategorySlug: sub.slug,
    })),
  );
}

export async function getAllAuthorSlugs(): Promise<string[]> {
  const authors = await getAuthors();
  return authors.map((a) => a.slug);
}

export async function getAllTagSlugs(): Promise<string[]> {
  const tags = await getTags();
  return tags.map((t) => t.slug);
}
