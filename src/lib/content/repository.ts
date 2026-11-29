import { cache } from 'react';
import { cacheLife } from 'next/cache';
import { seoToolsCatalog, toolsOverviewContent } from '@/content/tools';
import { loadCmsCatalog, type CmsCatalog } from '@/lib/content/cms';
import { calculateReadingTime, countContentWords, extractHeadings } from '@/lib/utils/editorial';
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

const getSortedSummariesCached = cache(async (): Promise<ArticleSummary[]> => {
  'use cache';
  cacheLife('hours');
  const catalog = getCmsCatalog();
  const lookups = buildLookups(catalog);
  return sortByNewest(lookups.publishedArticles).map((a) =>
    toArticleSummary(a, catalog, lookups),
  );
});

export async function getArticles(): Promise<ArticleSummary[]> {
  return getSortedSummariesCached();
}

export async function getArticleBySlug(slug: string): Promise<ArticleDetail | null> {
  'use cache';
  cacheLife('hours');
  const catalog = getCmsCatalog();
  const lookups = buildLookups(catalog);
  const found = lookups.publishedArticles.find((a) => a.slug === slug);
  return found ? toArticleDetail(found, catalog, lookups) : null;
}

export async function getAdjacentArticles(
  slug: string,
): Promise<{ previous: ArticleSummary | null; next: ArticleSummary | null }> {
  const sorted = await getSortedSummariesCached();
  const idx = sorted.findIndex((a) => a.slug === slug);
  if (idx === -1) return { previous: null, next: null };
  return {
    previous: idx < sorted.length - 1 ? sorted[idx + 1] : null,
    next: idx > 0 ? sorted[idx - 1] : null,
  };
}

export async function getCategories(): Promise<CategoryWithCount[]> {
  'use cache';
  cacheLife('hours');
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

export async function getCategoryBySlug(slug: string): Promise<CategoryWithCount | null> {
  const all = await getCategories();
  return all.find((c) => c.slug === slug) ?? null;
}

export async function getSubcategoryBySlugs(
  categorySlug: string,
  subcategorySlug: string,
): Promise<{ category: CategoryWithCount; subcategory: SubcategoryWithCount } | null> {
  const category = await getCategoryBySlug(categorySlug);
  if (!category) return null;
  const subcategory = category.subcategories.find((s) => s.slug === subcategorySlug);
  if (!subcategory) return null;
  return { category, subcategory };
}

export async function getArticlesByCategory(
  categorySlug: string,
  sort: 'newest' | 'oldest' = 'newest',
): Promise<ArticleSummary[]> {
  'use cache';
  cacheLife('hours');
  const catalog = getCmsCatalog();
  const lookups = buildLookups(catalog);
  const cat = lookups.categoryBySlug.get(categorySlug);
  if (!cat) return [];
  const filtered = lookups.publishedArticles.filter((a) => a.categoryId === cat.id);
  const ordered =
    sort === 'oldest' ? [...sortByNewest(filtered)].reverse() : sortByNewest(filtered);
  return ordered.map((a) => toArticleSummary(a, catalog, lookups));
}

export async function getArticlesBySubcategory(
  categorySlug: string,
  subcategorySlug: string,
  sort: 'newest' | 'oldest' = 'newest',
): Promise<ArticleSummary[]> {
  'use cache';
  cacheLife('hours');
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

export async function getAuthors(): Promise<
  Array<Author & { category: Category; articleCount: number }>
> {
  'use cache';
  cacheLife('hours');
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

export async function getAuthorBySlug(
  slug: string,
): Promise<(Author & { category: Category }) | null> {
  'use cache';
  cacheLife('hours');
  const catalog = getCmsCatalog();
  const lookups = buildLookups(catalog);
  const found = lookups.authorBySlug.get(slug);
  if (!found) return null;
  return {
    ...found,
    category: lookups.categoryById.get(found.categoryId) ?? catalog.categories[0],
  };
}

export async function getArticlesByAuthor(authorSlug: string): Promise<ArticleSummary[]> {
  'use cache';
  cacheLife('hours');
  const catalog = getCmsCatalog();
  const lookups = buildLookups(catalog);
  const author = lookups.authorBySlug.get(authorSlug);
  if (!author) return [];
  return sortByNewest(
    lookups.publishedArticles.filter((a) => a.authorId === author.id),
  ).map((a) => toArticleSummary(a, catalog, lookups));
}

export async function getTags(): Promise<Array<Tag & { articleCount: number }>> {
  'use cache';
  cacheLife('hours');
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

export async function getTagBySlug(slug: string): Promise<Tag | null> {
  'use cache';
  cacheLife('hours');
  const catalog = getCmsCatalog();
  return catalog.tags.find((t) => t.slug === slug) ?? null;
}

export async function getArticlesByTag(tagSlug: string): Promise<ArticleSummary[]> {
  'use cache';
  cacheLife('hours');
  const catalog = getCmsCatalog();
  const lookups = buildLookups(catalog);
  return sortByNewest(
    lookups.publishedArticles.filter((a) => a.tagSlugs.includes(tagSlug)),
  ).map((a) => toArticleSummary(a, catalog, lookups));
}

export async function getFeaturedArticles(limit = 4): Promise<ArticleSummary[]> {
  const sorted = await getSortedSummariesCached();
  const featured = sorted.filter((a) => a.flags.isFeatured);
  return (featured.length >= limit ? featured : sorted).slice(0, limit);
}

export async function getBreakingNews(limit = 6): Promise<ArticleSummary[]> {
  const sorted = await getSortedSummariesCached();
  const breaking = sorted.filter((a) => a.flags.isBreaking);
  return (breaking.length > 0 ? breaking : sorted).slice(0, limit);
}

export async function getTrendingArticles(limit = 5): Promise<ArticleSummary[]> {
  const sorted = await getSortedSummariesCached();
  const trending = sorted.filter((a) => a.flags.isTrending);
  return (trending.length >= limit ? trending : sorted).slice(0, limit);
}

export async function getLatestArticles(limit = 12, offset = 0): Promise<ArticleSummary[]> {
  const sorted = await getSortedSummariesCached();
  return sorted.slice(offset, offset + limit);
}

export async function getRelatedArticles(
  articleSlug: string,
  limit = 4,
): Promise<ArticleSummary[]> {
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

export async function searchArticles(
  rawQuery: string,
  categorySlugFilter?: string,
): Promise<ArticleSummary[]> {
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
  cacheLife('hours');
  return getCmsCatalog().homepageSettings;
}

export async function getSiteSettings(): Promise<SiteSettings> {
  'use cache';
  cacheLife('hours');
  return getCmsCatalog().siteSettings;
}

export async function getWriteForUsContent(): Promise<WriteForUsEditorialContent> {
  'use cache';
  cacheLife('hours');
  return getCmsCatalog().writeForUsContent;
}

export async function getStaticPageBySlug(slug: string): Promise<StaticPage | null> {
  'use cache';
  cacheLife('hours');
  return getCmsCatalog().staticPages.find((p) => p.slug === slug) ?? null;
}

export async function getSeoTools(): Promise<ToolDefinition[]> {
  'use cache';
  cacheLife('hours');
  return seoToolsCatalog;
}

export async function getSeoToolBySlug(slug: string): Promise<ToolDefinition | null> {
  'use cache';
  cacheLife('hours');
  return seoToolsCatalog.find((t) => t.slug === slug) ?? null;
}

export async function getToolsOverviewContent() {
  return toolsOverviewContent;
}

export async function getAllArticleSlugs(): Promise<string[]> {
  'use cache';
  cacheLife('hours');
  const { publishedArticles } = buildLookups(getCmsCatalog());
  return publishedArticles.map((a) => a.slug);
}

export async function getAllCategorySlugs(): Promise<string[]> {
  'use cache';
  cacheLife('hours');
  return getCmsCatalog().categories.map((c) => c.slug);
}

export async function getAllSubcategoryParams(): Promise<
  Array<{ categorySlug: string; subcategorySlug: string }>
> {
  'use cache';
  cacheLife('hours');
  const catalog = getCmsCatalog();
  const categoryById = new Map(catalog.categories.map((c) => [c.id, c]));
  return catalog.subcategories.map((sub) => {
    const parent = categoryById.get(sub.parentCategoryId);
    return {
      categorySlug: parent?.slug ?? 'tech',
      subcategorySlug: sub.slug,
    };
  });
}

export async function getAllAuthorSlugs(): Promise<string[]> {
  'use cache';
  cacheLife('hours');
  return getCmsCatalog().authors.map((a) => a.slug);
}

export async function getAllTagSlugs(): Promise<string[]> {
  'use cache';
  cacheLife('hours');
  return getCmsCatalog().tags.map((t) => t.slug);
}
