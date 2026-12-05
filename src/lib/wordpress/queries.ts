import 'server-only';

import { cacheLife, cacheTag } from 'next/cache';
import {
  boundPageNumber,
  boundPageSize,
  CACHE_LIFETIMES,
  CACHE_TAGS,
  DEFAULT_PAGE_SIZE,
} from '@/lib/wordpress/cache';
import {
  getWordPressBaseUrl,
  wpPublicRequest,
  wpPublicRequestPaginated,
} from '@/lib/wordpress/client';
import {
  decodeHtmlEntities,
  extractRankMathSeoFromHead,
  mapWpAuthorDto,
  mapWpCategoryTree,
  mapWpPostToDetail,
  mapWpPostToSummary,
  parseWordPressHtmlToBlocks,
  stripHtmlToText,
  type WpCatalogLookups,
} from '@/lib/wordpress/mappers';
import type {
  PaginatedResult,
  WpAuthorArticleDto,
  WpAuthorDto,
  WpCatalogBootstrapResponse,
  WpCategoryDto,
  WpPageDto,
  WpPostDto,
  WpRankMathHeadResponse,
  WpTagDto,
} from '@/lib/wordpress/types';
import type {
  ArticleDetail,
  ArticleSeoMetadata,
  ArticleSummary,
  Author,
  Category,
  CategoryWithCount,
  StaticPage,
  SubcategoryWithCount,
  Tag,
} from '@/types/editorial';

const CATEGORY_FIELDS = ['id', 'name', 'slug', 'description', 'parent', 'count'] as const;
const TAG_FIELDS = ['id', 'name', 'slug', 'count'] as const;
const AUTHOR_FIELDS = [
  'id',
  'slug',
  'title',
  'content',
  'featured_media',
  'published_article_count',
  'acf',
] as const;
const POST_SUMMARY_FIELDS = [
  'id',
  'slug',
  'date',
  'date_gmt',
  'modified',
  'modified_gmt',
  'title',
  'excerpt',
  'featured_media',
  'categories',
  'tags',
  'acf',
] as const;
const POST_DETAIL_FIELDS = [...POST_SUMMARY_FIELDS, 'content', 'link'] as const;
const PAGE_FIELDS = [
  'id',
  'slug',
  'parent',
  'modified',
  'modified_gmt',
  'title',
  'content',
  'featured_media',
  'acf',
] as const;

async function fetchAllTaxonomyPages<T>(
  endpoint: string,
  fields: readonly string[],
): Promise<T[]> {
  const first = await wpPublicRequestPaginated<T>(endpoint, {
    searchParams: { page: 1, per_page: 50, orderby: 'name', order: 'asc' },
    fields,
  });

  const all = [...first.items];
  const totalPages = Math.min(first.pagination.totalPages || 1, 20);
  if (totalPages > 1) {
    const restPages = await Promise.all(
      Array.from({ length: totalPages - 1 }, (_, i) =>
        wpPublicRequestPaginated<T>(endpoint, {
          searchParams: { page: i + 2, per_page: 50, orderby: 'name', order: 'asc' },
          fields,
        }),
      ),
    );
    for (const res of restPages) {
      all.push(...res.items);
    }
  }
  return all;
}

export async function wpGetCatalogLookups(): Promise<WpCatalogLookups> {
  'use cache';
  cacheLife(CACHE_LIFETIMES.categories);
  cacheTag(
    CACHE_TAGS.categories,
    CACHE_TAGS.authors,
    CACHE_TAGS.tags,
    CACHE_TAGS.homepage,
    CACHE_TAGS.articles,
    CACHE_TAGS.pages,
    CACHE_TAGS.page('contact-us'),
  );

  let rawCategories: WpCategoryDto[] = [];
  let rawAuthors: WpAuthorDto[] = [];
  let rawTags: WpTagDto[] = [];
  let contactPage: WpPageDto | null = null;
  let breakingPosts: WpAuthorArticleDto[] = [];
  let trendingPosts: WpAuthorArticleDto[] = [];
  let latestPosts: WpAuthorArticleDto[] = [];

  try {
    const bootstrap = await wpPublicRequest<WpCatalogBootstrapResponse>('/gid/v1/catalog', {
      caller: 'wpGetCatalogLookups',
      purpose: 'Single-request catalog, authors, breaking/trending/latest feeds & settings',
    });
    if (bootstrap.data && Array.isArray(bootstrap.data.categories)) {
      rawCategories = bootstrap.data.categories;
      rawAuthors = Array.isArray(bootstrap.data.authors) ? bootstrap.data.authors : [];
      rawTags = Array.isArray(bootstrap.data.tags) ? bootstrap.data.tags : [];
      contactPage = bootstrap.data.contactPage ?? null;
      breakingPosts = Array.isArray(bootstrap.data.breaking) ? bootstrap.data.breaking : [];
      trendingPosts = Array.isArray(bootstrap.data.trending) ? bootstrap.data.trending : [];
      latestPosts = Array.isArray(bootstrap.data.latest) ? bootstrap.data.latest : [];
    }
  } catch {
    const [catPages, authPage, tagPages] = await Promise.all([
      fetchAllTaxonomyPages<WpCategoryDto>('/wp/v2/categories', CATEGORY_FIELDS),
      wpPublicRequestPaginated<WpAuthorDto>('/wp/v2/authors', {
        searchParams: { page: 1, per_page: 50, orderby: 'title', order: 'asc' },
        fields: AUTHOR_FIELDS,
        embed: ['wp:featuredmedia'],
        caller: 'wpGetCatalogLookups:fallback',
        purpose: 'Fallback author list fetch',
      }),
      fetchAllTaxonomyPages<WpTagDto>('/wp/v2/tags', TAG_FIELDS),
    ]);
    rawCategories = catPages;
    rawAuthors = authPage.items;
    rawTags = tagPages;
  }

  const { categories, categoryByWpId, categoryBySlug, subcategoryByWpId } =
    mapWpCategoryTree(rawCategories);

  const fallbackCategory = categories[0] ?? {
    id: 'wp-cat-general',
    slug: 'general',
    name: 'General',
    description: '',
  };

  const authorByWpId = new Map<
    number,
    Author & { wpId: number; category: Category; articleCount: number }
  >();
  const authorBySlug = new Map<
    string,
    Author & { wpId: number; category: Category; articleCount: number }
  >();

  for (const dto of rawAuthors) {
    const mapped = mapWpAuthorDto(dto, categoryByWpId, fallbackCategory);
    authorByWpId.set(dto.id, mapped);
    authorBySlug.set(mapped.slug, mapped);
  }

  const tagByWpId = new Map<number, Tag>();
  for (const t of rawTags) {
    tagByWpId.set(t.id, {
      id: `wp-tag-${t.id}`,
      slug: t.slug,
      name: decodeHtmlEntities(t.name),
    });
  }

  return {
    categories,
    categoryByWpId,
    categoryBySlug,
    subcategoryByWpId,
    authorByWpId,
    authorBySlug,
    tagByWpId,
    contactPage,
    breakingPosts,
    trendingPosts,
    latestPosts,
  };
}

export async function wpGetCategories(): Promise<CategoryWithCount[]> {
  'use cache';
  cacheLife(CACHE_LIFETIMES.categories);
  cacheTag(CACHE_TAGS.categories, CACHE_TAGS.homepage);

  const lookups = await wpGetCatalogLookups();
  return lookups.categories;
}

export async function wpGetCategoryBySlug(slug: string): Promise<CategoryWithCount | null> {
  'use cache';
  cacheLife(CACHE_LIFETIMES.categories);
  cacheTag(CACHE_TAGS.categories, CACHE_TAGS.category(slug));

  const lookups = await wpGetCatalogLookups();
  return lookups.categoryBySlug.get(slug) ?? null;
}

export async function wpGetSubcategoryBySlugs(
  categorySlug: string,
  subcategorySlug: string,
): Promise<{ category: CategoryWithCount; subcategory: SubcategoryWithCount } | null> {
  'use cache';
  cacheLife(CACHE_LIFETIMES.categories);
  cacheTag(
    CACHE_TAGS.categories,
    CACHE_TAGS.category(categorySlug),
    CACHE_TAGS.subcategory(categorySlug, subcategorySlug),
  );

  const category = await wpGetCategoryBySlug(categorySlug);
  if (!category) return null;
  const subcategory = category.subcategories.find((s) => s.slug === subcategorySlug);
  if (!subcategory) return null;
  return { category, subcategory };
}

export async function wpGetAuthors(): Promise<
  Array<Author & { category: Category; articleCount: number }>
> {
  'use cache';
  cacheLife(CACHE_LIFETIMES.authors);
  cacheTag(CACHE_TAGS.authors);

  const lookups = await wpGetCatalogLookups();
  return Array.from(lookups.authorByWpId.values());
}

export async function wpGetAuthorBySlug(
  slug: string,
): Promise<(Author & { category: Category; articleCount: number }) | null> {
  'use cache';
  cacheLife(CACHE_LIFETIMES.authors);
  cacheTag(CACHE_TAGS.authors, CACHE_TAGS.author(slug));

  const lookups = await wpGetCatalogLookups();
  return lookups.authorBySlug.get(slug) ?? null;
}

export async function wpGetTags(): Promise<Array<Tag & { articleCount: number }>> {
  'use cache';
  cacheLife(CACHE_LIFETIMES.tags);
  cacheTag(CACHE_TAGS.tags);

  const rawTags = await fetchAllTaxonomyPages<WpTagDto>('/wp/v2/tags', TAG_FIELDS);
  return rawTags
    .filter((t) => t.count > 0)
    .map((t) => ({
      id: `wp-tag-${t.id}`,
      slug: t.slug,
      name: decodeHtmlEntities(t.name),
      articleCount: t.count,
    }));
}

export async function wpGetTagBySlug(
  slug: string,
): Promise<(Tag & { wpId: number; articleCount: number }) | null> {
  'use cache';
  cacheLife(CACHE_LIFETIMES.tags);
  cacheTag(CACHE_TAGS.tags, CACHE_TAGS.tag(slug));

  const { data } = await wpPublicRequest<WpTagDto[]>('/wp/v2/tags', {
    searchParams: { slug, per_page: 1 },
    fields: TAG_FIELDS,
    caller: 'wpGetTagBySlug',
    purpose: `Resolve tag metadata for "${slug}"`,
  });
  const tag = data[0];
  if (!tag) return null;
  return {
    wpId: tag.id,
    id: `wp-tag-${tag.id}`,
    slug: tag.slug,
    name: decodeHtmlEntities(tag.name),
    articleCount: tag.count,
  };
}

function extractWpNumericId(prefixedId: string): number | null {
  const m = prefixedId.match(/(\d+)$/);
  return m ? Number.parseInt(m[1], 10) : null;
}

async function fetchPaginatedPostsCached(options: {
  page: number;
  perPage: number;
  categoryWpId: number | null;
  tagWpId: number | null;
  search: string;
  order: 'asc' | 'desc';
  tags: string[];
  lifetime: 'minutes' | 'hours';
}): Promise<PaginatedResult<ArticleSummary>> {
  'use cache';
  if (options.lifetime === 'minutes') {
    cacheLife('minutes');
  } else {
    cacheLife('hours');
  }
  cacheTag(...options.tags);

  const [lookups, pageRes] = await Promise.all([
    wpGetCatalogLookups(),
    wpPublicRequestPaginated<WpPostDto>('/wp/v2/posts', {
      searchParams: {
        page: options.page,
        per_page: options.perPage,
        categories: options.categoryWpId ?? undefined,
        tags: options.tagWpId ?? undefined,
        search: options.search || undefined,
        orderby: 'date',
        order: options.order,
      },
      fields: POST_SUMMARY_FIELDS,
      embed: ['wp:featuredmedia', 'wp:term', 'acf:post'],
      caller: 'fetchPaginatedPostsCached',
      purpose: `Paginated posts query page=${options.page} cat=${options.categoryWpId ?? 'all'} tag=${options.tagWpId ?? 'all'}`,
    }),
  ]);

  return {
    items: pageRes.items.map((p) => mapWpPostToSummary(p, lookups)),
    pagination: pageRes.pagination,
  };
}

export async function wpGetPaginatedArticles(input?: {
  page?: number;
  perPage?: number;
  order?: 'asc' | 'desc';
}): Promise<PaginatedResult<ArticleSummary>> {
  const page = boundPageNumber(input?.page ?? 1);
  const perPage = boundPageSize(input?.perPage ?? DEFAULT_PAGE_SIZE);
  const order = input?.order === 'asc' ? 'asc' : 'desc';

  return fetchPaginatedPostsCached({
    page,
    perPage,
    categoryWpId: null,
    tagWpId: null,
    search: '',
    order,
    tags: [CACHE_TAGS.articles, CACHE_TAGS.homepage],
    lifetime: CACHE_LIFETIMES.homepage,
  });
}

export async function wpGetPaginatedArticlesByCategory(input: {
  categorySlug: string;
  page?: number;
  perPage?: number;
  sort?: 'newest' | 'oldest';
}): Promise<PaginatedResult<ArticleSummary>> {
  const page = boundPageNumber(input.page ?? 1);
  const perPage = boundPageSize(input.perPage ?? DEFAULT_PAGE_SIZE);
  const order = input.sort === 'oldest' ? 'asc' : 'desc';

  const category = await wpGetCategoryBySlug(input.categorySlug);
  const categoryWpId = category ? extractWpNumericId(category.id) : null;
  if (!category || !categoryWpId) {
    return {
      items: [],
      pagination: {
        page,
        perPage,
        total: 0,
        totalPages: 0,
        hasPreviousPage: false,
        hasNextPage: false,
        previousPage: null,
        nextPage: null,
      },
    };
  }

  return fetchPaginatedPostsCached({
    page,
    perPage,
    categoryWpId,
    tagWpId: null,
    search: '',
    order,
    tags: [CACHE_TAGS.articles, CACHE_TAGS.category(input.categorySlug)],
    lifetime: CACHE_LIFETIMES.categories,
  });
}

export async function wpGetPaginatedArticlesBySubcategory(input: {
  categorySlug: string;
  subcategorySlug: string;
  page?: number;
  perPage?: number;
  sort?: 'newest' | 'oldest';
}): Promise<PaginatedResult<ArticleSummary>> {
  const page = boundPageNumber(input.page ?? 1);
  const perPage = boundPageSize(input.perPage ?? DEFAULT_PAGE_SIZE);
  const order = input.sort === 'oldest' ? 'asc' : 'desc';

  const resolved = await wpGetSubcategoryBySlugs(input.categorySlug, input.subcategorySlug);
  const subWpId = resolved ? extractWpNumericId(resolved.subcategory.id) : null;
  if (!resolved || !subWpId) {
    return {
      items: [],
      pagination: {
        page,
        perPage,
        total: 0,
        totalPages: 0,
        hasPreviousPage: false,
        hasNextPage: false,
        previousPage: null,
        nextPage: null,
      },
    };
  }

  return fetchPaginatedPostsCached({
    page,
    perPage,
    categoryWpId: subWpId,
    tagWpId: null,
    search: '',
    order,
    tags: [
      CACHE_TAGS.articles,
      CACHE_TAGS.category(input.categorySlug),
      CACHE_TAGS.subcategory(input.categorySlug, input.subcategorySlug),
    ],
    lifetime: CACHE_LIFETIMES.categories,
  });
}

export async function wpGetPaginatedArticlesByTag(input: {
  tagSlug: string;
  page?: number;
  perPage?: number;
}): Promise<PaginatedResult<ArticleSummary>> {
  const page = boundPageNumber(input.page ?? 1);
  const perPage = boundPageSize(input.perPage ?? DEFAULT_PAGE_SIZE);

  const tag = await wpGetTagBySlug(input.tagSlug);
  if (!tag) {
    return {
      items: [],
      pagination: {
        page,
        perPage,
        total: 0,
        totalPages: 0,
        hasPreviousPage: false,
        hasNextPage: false,
        previousPage: null,
        nextPage: null,
      },
    };
  }

  return fetchPaginatedPostsCached({
    page,
    perPage,
    categoryWpId: null,
    tagWpId: tag.wpId,
    search: '',
    order: 'desc',
    tags: [CACHE_TAGS.articles, CACHE_TAGS.tag(input.tagSlug)],
    lifetime: CACHE_LIFETIMES.articles,
  });
}

async function fetchAuthorArticlesCached(
  authorSlug: string,
  page: number,
  perPage: number,
  order: 'asc' | 'desc',
): Promise<PaginatedResult<ArticleSummary>> {
  'use cache';
  cacheLife(CACHE_LIFETIMES.authors);
  cacheTag(CACHE_TAGS.articles, CACHE_TAGS.author(authorSlug));

  const [lookups, pageRes] = await Promise.all([
    wpGetCatalogLookups(),
    wpPublicRequestPaginated<WpAuthorArticleDto>(
      `/gid/v1/authors/${encodeURIComponent(authorSlug)}/articles`,
      {
        searchParams: { page, per_page: perPage, order },
        caller: 'fetchAuthorArticlesCached',
        purpose: `Paginated published articles for author "${authorSlug}" page ${page}`,
      },
    ),
  ]);

  return {
    items: pageRes.items.map((p) => mapWpPostToSummary(p, lookups)),
    pagination: pageRes.pagination,
  };
}

export async function wpGetPaginatedAuthorArticles(input: {
  authorSlug: string;
  page?: number;
  perPage?: number;
  order?: 'asc' | 'desc';
}): Promise<PaginatedResult<ArticleSummary>> {
  const page = boundPageNumber(input.page ?? 1);
  const perPage = boundPageSize(input.perPage ?? DEFAULT_PAGE_SIZE);
  const order = input.order === 'asc' ? 'asc' : 'desc';

  const author = await wpGetAuthorBySlug(input.authorSlug);
  if (!author) {
    return {
      items: [],
      pagination: {
        page,
        perPage,
        total: 0,
        totalPages: 0,
        hasPreviousPage: false,
        hasNextPage: false,
        previousPage: null,
        nextPage: null,
      },
    };
  }

  return fetchAuthorArticlesCached(input.authorSlug, page, perPage, order);
}

export async function wpSearchArticlesPaginated(input: {
  query: string;
  categorySlug?: string;
  page?: number;
  perPage?: number;
}): Promise<PaginatedResult<ArticleSummary>> {
  const trimmedQuery = input.query.trim();
  const categorySlug = input.categorySlug?.trim() || '';
  const page = boundPageNumber(input.page ?? 1);
  const perPage = boundPageSize(input.perPage ?? DEFAULT_PAGE_SIZE);

  if (!trimmedQuery && !categorySlug) {
    return {
      items: [],
      pagination: {
        page,
        perPage,
        total: 0,
        totalPages: 0,
        hasPreviousPage: false,
        hasNextPage: false,
        previousPage: null,
        nextPage: null,
      },
    };
  }

  let categoryWpId: number | null = null;
  if (categorySlug) {
    const cat = await wpGetCategoryBySlug(categorySlug);
    if (!cat) {
      return {
        items: [],
        pagination: {
          page,
          perPage,
          total: 0,
          totalPages: 0,
          hasPreviousPage: false,
          hasNextPage: false,
          previousPage: null,
          nextPage: null,
        },
      };
    }
    categoryWpId = extractWpNumericId(cat.id);
  }

  return fetchPaginatedPostsCached({
    page,
    perPage,
    categoryWpId,
    tagWpId: null,
    search: trimmedQuery,
    order: 'desc',
    tags: [
      CACHE_TAGS.articles,
      ...(categorySlug ? [CACHE_TAGS.category(categorySlug)] : []),
    ],
    lifetime: CACHE_LIFETIMES.homepage,
  });
}

async function wpGetFlaggedPoolCached(
  flag: 'is_featured' | 'is_breaking' | 'is_trending' | 'is_editors_pick',
): Promise<ArticleSummary[]> {
  'use cache';
  cacheLife(CACHE_LIFETIMES.homepage);
  cacheTag(CACHE_TAGS.homepage, CACHE_TAGS.articles);

  const lookups = await wpGetCatalogLookups();
  if (flag === 'is_breaking' && lookups.breakingPosts.length > 0) {
    return lookups.breakingPosts.map((p) => mapWpPostToSummary(p, lookups));
  }
  if (flag === 'is_trending' && lookups.trendingPosts.length > 0) {
    return lookups.trendingPosts.map((p) => mapWpPostToSummary(p, lookups));
  }

  const flaggedRes = await wpPublicRequest<WpAuthorArticleDto[]>('/gid/v1/posts/flagged', {
    searchParams: { flag, per_page: 6 },
    caller: 'wpGetFlaggedPoolCached',
    purpose: `Fetch flagged posts (${flag})`,
  });

  const items = Array.isArray(flaggedRes.data) ? flaggedRes.data : [];
  if (items.length > 0) {
    return items.map((p) => mapWpPostToSummary(p, lookups));
  }

  if (lookups.latestPosts.length > 0) {
    return lookups.latestPosts.slice(0, 6).map((p) => mapWpPostToSummary(p, lookups));
  }

  const fallback = await wpGetPaginatedArticles({ page: 1, perPage: 24 });
  return fallback.items;
}

export async function wpGetFlaggedArticles(
  flag: 'is_featured' | 'is_breaking' | 'is_trending' | 'is_editors_pick',
  limit: number,
): Promise<ArticleSummary[]> {
  const boundedLimit = boundPageSize(limit, 6);
  const pool = await wpGetFlaggedPoolCached(flag);
  return pool.slice(0, boundedLimit);
}

export async function wpGetBootstrapLatestArticles(limit = 24): Promise<ArticleSummary[]> {
  'use cache';
  cacheLife(CACHE_LIFETIMES.homepage);
  cacheTag(CACHE_TAGS.homepage, CACHE_TAGS.articles);

  const boundedLimit = boundPageSize(limit, 24);
  const lookups = await wpGetCatalogLookups();
  if (lookups.latestPosts.length >= boundedLimit) {
    return lookups.latestPosts.slice(0, boundedLimit).map((p) => mapWpPostToSummary(p, lookups));
  }
  const fallback = await wpGetPaginatedArticles({ page: 1, perPage: Math.max(24, boundedLimit) });
  return fallback.items.slice(0, boundedLimit);
}

export async function wpGetArticleBySlug(slug: string): Promise<ArticleDetail | null> {
  'use cache';
  cacheLife(CACHE_LIFETIMES.articles);
  cacheTag(CACHE_TAGS.article(slug));

  const [lookups, postRes] = await Promise.all([
    wpGetCatalogLookups(),
    wpPublicRequest<WpPostDto[]>('/wp/v2/posts', {
      searchParams: { slug, per_page: 1 },
      fields: POST_DETAIL_FIELDS,
      embed: ['wp:featuredmedia', 'wp:term', 'acf:post'],
      caller: 'wpGetArticleBySlug',
      purpose: `Fetch full article detail for "${slug}"`,
    }),
  ]);

  const wpPost = postRes.data?.[0];
  if (!wpPost || wpPost.slug !== slug) {
    return null;
  }

  cacheTag(CACHE_TAGS.articleId(wpPost.id));

  let seo: ArticleSeoMetadata | undefined;
  const baseUrl = getWordPressBaseUrl();
  const targetUrl = wpPost.link || (baseUrl ? `${baseUrl}/${wpPost.slug}/` : '');
  if (targetUrl) {
    try {
      const rm = await wpPublicRequest<WpRankMathHeadResponse>('/rankmath/v1/getHead', {
        searchParams: { url: targetUrl },
        timeoutMs: 6_000,
        caller: 'wpGetArticleBySlug:rankmath',
        purpose: `Fetch Rank Math head metadata for "${slug}"`,
      });
      if (rm.data?.success && rm.data.head) {
        seo = extractRankMathSeoFromHead(rm.data.head);
      }
    } catch {
      // Fall back gracefully to WordPress title & excerpt when Rank Math head is unreachable.
    }
  }

  return mapWpPostToDetail(wpPost, lookups, seo);
}

export async function wpGetRelatedArticlesForArticle(
  article: ArticleSummary,
  limit = 4,
): Promise<ArticleSummary[]> {
  'use cache';
  cacheLife(CACHE_LIFETIMES.articles);
  cacheTag(
    CACHE_TAGS.articles,
    CACHE_TAGS.article(article.slug),
    CACHE_TAGS.category(article.category.slug),
    CACHE_TAGS.related(article.category.slug),
  );

  const boundedLimit = boundPageSize(limit, 4);
  const categoryRes = await wpGetPaginatedArticlesByCategory({
    categorySlug: article.category.slug,
    page: 1,
    perPage: 12,
  });

  const currentTags = new Set(article.tags.map((t) => t.slug));
  const scored = categoryRes.items
    .filter((candidate) => candidate.slug !== article.slug)
    .map((candidate) => {
      let score = 0;
      if (candidate.subcategory.slug === article.subcategory.slug) score += 5;
      if (candidate.category.slug === article.category.slug) score += 3;
      for (const t of candidate.tags) {
        if (currentTags.has(t.slug)) score += 2;
      }
      return { candidate, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, boundedLimit)
    .map((entry) => entry.candidate);

  if (scored.length >= boundedLimit) {
    return scored;
  }

  const latest = await wpGetPaginatedArticles({ page: 1, perPage: boundedLimit + 2 });
  const seen = new Set([article.slug, ...scored.map((a) => a.slug)]);
  for (const item of latest.items) {
    if (!seen.has(item.slug)) {
      scored.push(item);
      seen.add(item.slug);
      if (scored.length >= boundedLimit) break;
    }
  }
  return scored;
}

export async function wpGetAdjacentArticlesForArticle(
  article: ArticleSummary,
): Promise<{ previous: ArticleSummary | null; next: ArticleSummary | null }> {
  const recent = await wpGetPaginatedArticles({ page: 1, perPage: 24 });
  const idx = recent.items.findIndex((a) => a.slug === article.slug);
  if (idx === -1) return { previous: null, next: null };
  return {
    previous: idx < recent.items.length - 1 ? recent.items[idx + 1] : null,
    next: idx > 0 ? recent.items[idx - 1] : null,
  };
}

export interface WpStaticPageResolved extends StaticPage {
  acf?: Record<string, unknown>;
}

export async function wpGetPageBySlug(slug: string): Promise<WpStaticPageResolved | null> {
  'use cache';
  cacheLife(CACHE_LIFETIMES.pages);
  cacheTag(CACHE_TAGS.pages, CACHE_TAGS.page(slug));

  let wpPage: WpPageDto | null = null;
  if (slug === 'contact-us') {
    const lookups = await wpGetCatalogLookups();
    wpPage = lookups.contactPage;
  }

  if (!wpPage) {
    const { data } = await wpPublicRequest<WpPageDto[]>('/wp/v2/pages', {
      searchParams: { slug, per_page: 1 },
      fields: PAGE_FIELDS,
      embed: ['wp:featuredmedia'],
    });
    wpPage = data?.[0] ?? null;
  }

  if (!wpPage || wpPage.slug !== slug) {
    return null;
  }

  const title = decodeHtmlEntities(wpPage.title?.rendered ?? slug);
  const content = parseWordPressHtmlToBlocks(wpPage.content?.rendered ?? '');
  const firstParagraph = content.find((b) => b.type === 'paragraph');
  const seoDescription =
    firstParagraph && firstParagraph.type === 'paragraph'
      ? stripHtmlToText(firstParagraph.text).slice(0, 160)
      : title;

  return {
    slug: wpPage.slug,
    title,
    seoTitle: title,
    seoDescription,
    lastUpdated: (wpPage.modified_gmt || wpPage.modified || '').slice(0, 10) || undefined,
    content,
    acf:
      wpPage.acf && typeof wpPage.acf === 'object'
        ? (wpPage.acf as Record<string, unknown>)
        : undefined,
  };
}

export async function wpGetArticleSitemapEntries(): Promise<
  Array<{ slug: string; publishedAt: string; updatedAt?: string }>
> {
  'use cache';
  cacheLife(CACHE_LIFETIMES.articles);
  cacheTag(CACHE_TAGS.articles, CACHE_TAGS.sitemap);

  const first = await wpPublicRequestPaginated<Pick<WpPostDto, 'slug' | 'date_gmt' | 'modified_gmt'>>(
    '/wp/v2/posts',
    {
      searchParams: { page: 1, per_page: 50, orderby: 'date', order: 'desc' },
      fields: ['slug', 'date_gmt', 'modified_gmt'],
    },
  );

  const all = [...first.items];
  const totalPages = Math.min(first.pagination.totalPages || 1, 20);
  if (totalPages > 1) {
    const rest = await Promise.all(
      Array.from({ length: totalPages - 1 }, (_, i) =>
        wpPublicRequestPaginated<Pick<WpPostDto, 'slug' | 'date_gmt' | 'modified_gmt'>>(
          '/wp/v2/posts',
          {
            searchParams: { page: i + 2, per_page: 50, orderby: 'date', order: 'desc' },
            fields: ['slug', 'date_gmt', 'modified_gmt'],
          },
        ),
      ),
    );
    for (const r of rest) {
      all.push(...r.items);
    }
  }

  return all.map((p) => ({
    slug: p.slug,
    publishedAt: p.date_gmt ? `${p.date_gmt}Z` : '2026-11-28T00:00:00Z',
    ...(p.modified_gmt ? { updatedAt: `${p.modified_gmt}Z` } : {}),
  }));
}
