import 'server-only';

import { cacheLife, cacheTag } from 'next/cache';
import {
  boundPageNumber,
  boundPageSize,
  CACHE_LIFETIMES,
  CACHE_TAGS,
  DEFAULT_PAGE_SIZE,
} from '@/lib/wordpress/cache';
import type { PostSitemapItem } from '@/lib/sitemap-xml';
import {
  getWordPressBaseUrl,
  getWpOriginAvailability,
  wpPublicRequest,
  wpPublicRequestPaginated,
  type WpRequestPriority,
} from '@/lib/wordpress/client';
import { seedPublishedSlugIndex } from '@/lib/wordpress/slug-index';
import {
  executeStaleFirst,
  getStaleEntry,
  purgeArticleFromStaleStore,
} from '@/lib/wordpress/stale-store';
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
import {
  WordPressHttpError,
  WordPressServiceUnavailableError,
  type PaginatedResult,
  type WpAuthorArticleDto,
  type WpAuthorDto,
  type WpCatalogBootstrapResponse,
  type WpCategoryDto,
  type WpContactPageAcf,
  type WpHomepageBootstrapResponse,
  type WpPageDto,
  type WpPostDto,
  type WpRankMathHeadResponse,
  type WpTagDto,
} from '@/lib/wordpress/types';
import {
  DEFAULT_HOMEPAGE_TEASER_LIMIT,
  selectHomepageCategoryTeasers,
  type HomepageTeaserSelectionResult,
} from '@/lib/content/homepage-teasers';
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
  'link',
  'parent',
  'modified',
  'modified_gmt',
  'title',
  'content',
  'featured_media',
  'acf',
] as const;

const TOOL_CHILD_SLUGS = new Set([
  'da-pa-checker',
  'google-index-checker',
  'website-traffic-checker',
  'xml-sitemap-generator',
]);

async function fetchRankMathSeoForUrl(
  targetUrl: string,
  caller: string,
  purpose: string,
  priority: WpRequestPriority = 'visitor',
): Promise<ArticleSeoMetadata | undefined> {
  if (!targetUrl) return undefined;
  try {
    const rm = await wpPublicRequest<WpRankMathHeadResponse>('/rankmath/v1/getHead', {
      searchParams: { url: targetUrl },
      timeoutMs: 6_000,
      caller,
      purpose,
      priority,
    });
    if (rm.data?.success && rm.data.head) {
      return extractRankMathSeoFromHead(rm.data.head);
    }
  } catch {
    // Non-fatal: fail open cleanly when Rank Math head endpoint is temporarily unavailable.
  }
  return undefined;
}

async function fetchAllTaxonomyPages<T>(
  endpoint: string,
  fields: readonly string[],
  priority: WpRequestPriority = 'visitor',
  allowBackgroundWhenBusy = false,
): Promise<T[]> {
  const first = await wpPublicRequestPaginated<T>(endpoint, {
    searchParams: { page: 1, per_page: 50, orderby: 'name', order: 'asc' },
    fields,
    priority,
    allowBackgroundWhenBusy,
  });

  const all = [...first.items];
  const totalPages = Math.min(first.pagination.totalPages || 1, 20);
  for (let page = 2; page <= totalPages; page++) {
    const res = await wpPublicRequestPaginated<T>(endpoint, {
      searchParams: { page, per_page: 50, orderby: 'name', order: 'asc' },
      fields,
      priority,
      allowBackgroundWhenBusy,
    });
    all.push(...res.items);
  }
  return all;
}

interface RawCatalogBundle {
  rawCategories: WpCategoryDto[];
  rawAuthors: WpAuthorDto[];
  rawTags: WpTagDto[];
  contactPage: WpPageDto | null;
  breakingPosts: WpAuthorArticleDto[];
  trendingPosts: WpAuthorArticleDto[];
  latestPosts: WpAuthorArticleDto[];
  slugs?: string[];
}

const HOMEPAGE_FALLBACK_CACHE_MS = 5 * 60_000;
const HOMEPAGE_FALLBACK_GLOBAL_KEY = '__gidHomepageEndpointFallback' as const;

interface HomepageFallbackState {
  fallbackUntil: number;
  loggedOnce: boolean;
}

function getHomepageFallbackState(): HomepageFallbackState {
  const g = globalThis as typeof globalThis & {
    [HOMEPAGE_FALLBACK_GLOBAL_KEY]?: HomepageFallbackState;
  };
  if (!g[HOMEPAGE_FALLBACK_GLOBAL_KEY]) {
    g[HOMEPAGE_FALLBACK_GLOBAL_KEY] = {
      fallbackUntil: 0,
      loggedOnce: false,
    };
  }
  return g[HOMEPAGE_FALLBACK_GLOBAL_KEY]!;
}

export function isHomepageEndpointEnabled(): boolean {
  const raw = process.env.WP_USE_HOMEPAGE_ENDPOINT?.trim().toLowerCase();
  if (raw === 'false' || raw === '0' || raw === 'off') {
    return false;
  }
  return true;
}

export function _resetHomepageEndpointFallbackForTests(): void {
  const st = getHomepageFallbackState();
  st.fallbackUntil = 0;
  st.loggedOnce = false;
}

export function _getHomepageEndpointStateForTests(): {
  enabled: boolean;
  fallbackActive: boolean;
  fallbackUntil: number;
} {
  const st = getHomepageFallbackState();
  return {
    enabled: isHomepageEndpointEnabled(),
    fallbackActive: Date.now() < st.fallbackUntil,
    fallbackUntil: st.fallbackUntil,
  };
}

class HomepageInvalidShapeError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'HomepageInvalidShapeError';
  }
}

function isValidHomepagePayload(raw: unknown): raw is WpHomepageBootstrapResponse {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return false;
  }
  const obj = raw as Record<string, unknown>;
  if (
    !Array.isArray(obj.featured) ||
    !Array.isArray(obj.trending) ||
    !Array.isArray(obj.latest) ||
    !obj.byCategory ||
    typeof obj.byCategory !== 'object' ||
    Array.isArray(obj.byCategory)
  ) {
    return false;
  }
  return true;
}

function markHomepageFallback(reason: string, cacheForFiveMinutes: boolean): void {
  const st = getHomepageFallbackState();
  if (cacheForFiveMinutes) {
    st.fallbackUntil = Date.now() + HOMEPAGE_FALLBACK_CACHE_MS;
  }
  if (!st.loggedOnce) {
    st.loggedOnce = true;
    console.warn(`[wp-homepage] ${reason}; falling back to legacy category/flagged queries.`);
  }
}

/**
 * Single-request aggregated homepage payload (`/gid/v1/homepage`) with automatic
 * deploy-order-safe fallback to the legacy 13-call path when disabled, 404, or invalid shape.
 */
export async function wpGetHomepageBootstrap(
  perCategory = 12,
): Promise<WpHomepageBootstrapResponse | null> {
  'use cache';
  cacheLife(CACHE_LIFETIMES.homepage);
  cacheTag(CACHE_TAGS.homepage, CACHE_TAGS.articles);

  if (!isHomepageEndpointEnabled()) {
    return null;
  }

  const fb = getHomepageFallbackState();
  if (Date.now() < fb.fallbackUntil) {
    return null;
  }

  const boundedPerCat = Math.max(1, Math.min(12, Math.floor(perCategory)));

  try {
    return await executeStaleFirst<WpHomepageBootstrapResponse | null>({
      key: 'homepage:bootstrap',
      endpoint: '/gid/v1/homepage',
      kind: 'homepage',
      isEmptyAuthoritative: (val) => val === null,
      fetchFresh: async (priority, extra) => {
        try {
          const res = await wpPublicRequest<unknown>('/gid/v1/homepage', {
            searchParams: { per_category: boundedPerCat },
            caller: 'wpGetHomepageBootstrap',
            purpose: 'Single-request homepage featured/trending/latest & category feeds',
            priority,
            allowBackgroundWhenBusy: Boolean(extra?.allowBackgroundWhenBusy),
          });
          if (!isValidHomepagePayload(res.data)) {
            throw new HomepageInvalidShapeError('Invalid /gid/v1/homepage payload shape');
          }
          return res.data;
        } catch (err) {
          const isRouteMissing =
            err instanceof WordPressHttpError &&
            (err.status === 404 || err.code === 'rest_no_route');
          if (isRouteMissing || err instanceof HomepageInvalidShapeError) {
            markHomepageFallback(
              isRouteMissing
                ? '/gid/v1/homepage returned 404 (old WP theme)'
                : '/gid/v1/homepage returned malformed or invalid shape',
              true,
            );
            return null;
          }
          throw err;
        }
      },
    });
  } catch (err) {
    if (err instanceof WordPressServiceUnavailableError) {
      markHomepageFallback(
        '/gid/v1/homepage temporarily unavailable (429/5xx without homepage stale)',
        false,
      );
      if (!getWpOriginAvailability().isDegraded || getStaleEntry('catalog')) {
        return null;
      }
      // If origin is degraded globally AND no legacy stale exists, preserve controlled 503.
      return null;
    }
    throw err;
  }
}

function buildCatalogLookups(bundle: RawCatalogBundle): WpCatalogLookups {
  const { categories, categoryByWpId, categoryBySlug, subcategoryByWpId } =
    mapWpCategoryTree(bundle.rawCategories);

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

  for (const dto of bundle.rawAuthors) {
    const mapped = mapWpAuthorDto(dto, categoryByWpId, fallbackCategory);
    authorByWpId.set(dto.id, mapped);
    authorBySlug.set(mapped.slug, mapped);
  }

  const tagByWpId = new Map<number, Tag>();
  for (const t of bundle.rawTags) {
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
    contactPage: bundle.contactPage,
    breakingPosts: bundle.breakingPosts,
    trendingPosts: bundle.trendingPosts,
    latestPosts: bundle.latestPosts,
  };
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

  const bundle = await executeStaleFirst<RawCatalogBundle>({
    key: 'catalog',
    endpoint: '/gid/v1/catalog',
    kind: 'catalog',
    fetchFresh: async (priority, extra) => {
      const allowBackgroundWhenBusy = Boolean(extra?.allowBackgroundWhenBusy);
      let rawCategories: WpCategoryDto[] = [];
      let rawAuthors: WpAuthorDto[] = [];
      let rawTags: WpTagDto[] = [];
      let contactPage: WpPageDto | null = null;
      let breakingPosts: WpAuthorArticleDto[] = [];
      let trendingPosts: WpAuthorArticleDto[] = [];
      let latestPosts: WpAuthorArticleDto[] = [];
      let slugs: string[] | undefined;

      try {
        const bootstrap = await wpPublicRequest<WpCatalogBootstrapResponse>(
          '/gid/v1/catalog',
          {
            caller: 'wpGetCatalogLookups',
            purpose: 'Single-request catalog, authors, breaking/trending/latest feeds & settings',
            priority,
            allowBackgroundWhenBusy,
          },
        );
        if (bootstrap.data && Array.isArray(bootstrap.data.categories)) {
          rawCategories = bootstrap.data.categories;
          rawAuthors = Array.isArray(bootstrap.data.authors)
            ? bootstrap.data.authors
            : [];
          rawTags = Array.isArray(bootstrap.data.tags) ? bootstrap.data.tags : [];
          contactPage = bootstrap.data.contactPage ?? null;
          breakingPosts = Array.isArray(bootstrap.data.breaking)
            ? bootstrap.data.breaking
            : [];
          trendingPosts = Array.isArray(bootstrap.data.trending)
            ? bootstrap.data.trending
            : [];
          latestPosts = Array.isArray(bootstrap.data.latest)
            ? bootstrap.data.latest
            : [];
          if (Array.isArray(bootstrap.data.slugs)) {
            slugs = bootstrap.data.slugs;
            seedPublishedSlugIndex(bootstrap.data.slugs);
          }
        }
      } catch (err) {
        const isRouteMissing =
          err instanceof WordPressHttpError &&
          (err.status === 404 || err.code === 'rest_no_route');
        if (!isRouteMissing) {
          throw err;
        }

        const catPages = await fetchAllTaxonomyPages<WpCategoryDto>(
          '/wp/v2/categories',
          CATEGORY_FIELDS,
          priority,
        );
        const authPage = await wpPublicRequestPaginated<WpAuthorDto>('/wp/v2/authors', {
          searchParams: { page: 1, per_page: 50, orderby: 'title', order: 'asc' },
          fields: AUTHOR_FIELDS,
          embed: ['wp:featuredmedia'],
          caller: 'wpGetCatalogLookups:fallback',
          purpose: 'Fallback author list fetch',
          priority,
        });
        const tagPages = await fetchAllTaxonomyPages<WpTagDto>(
          '/wp/v2/tags',
          TAG_FIELDS,
          priority,
        );
        rawCategories = catPages;
        rawAuthors = authPage.items;
        rawTags = tagPages;
      }

      return {
        rawCategories,
        rawAuthors,
        rawTags,
        contactPage,
        breakingPosts,
        trendingPosts,
        latestPosts,
        ...(slugs ? { slugs } : {}),
      };
    },
  });

  if (Array.isArray(bundle.slugs) && bundle.slugs.length > 0) {
    seedPublishedSlugIndex(bundle.slugs);
  }

  return buildCatalogLookups(bundle);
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

  return executeStaleFirst({
    key: 'tags:all',
    endpoint: '/wp/v2/tags',
    kind: 'tags',
    fetchFresh: async (priority) => {
      const rawTags = await fetchAllTaxonomyPages<WpTagDto>(
        '/wp/v2/tags',
        TAG_FIELDS,
        priority,
      );
      return rawTags
        .filter((t) => t.count > 0)
        .map((t) => ({
          id: `wp-tag-${t.id}`,
          slug: t.slug,
          name: decodeHtmlEntities(t.name),
          articleCount: t.count,
        }));
    },
  });
}

export async function wpGetTagBySlug(
  slug: string,
): Promise<(Tag & { wpId: number; articleCount: number }) | null> {
  'use cache';
  cacheLife(CACHE_LIFETIMES.tags);
  cacheTag(CACHE_TAGS.tags, CACHE_TAGS.tag(slug));

  const normalizedSlug = slug.trim().toLowerCase();
  return executeStaleFirst({
    key: `tag:${normalizedSlug}`,
    endpoint: '/wp/v2/tags',
    kind: 'tag',
    slug: normalizedSlug,
    isEmptyAuthoritative: (value) => value === null,
    fetchFresh: async (priority) => {
      const { data } = await wpPublicRequest<WpTagDto[]>('/wp/v2/tags', {
        searchParams: { slug, per_page: 1 },
        fields: TAG_FIELDS,
        caller: 'wpGetTagBySlug',
        purpose: `Resolve tag metadata for "${slug}"`,
        priority,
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
    },
  });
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

  const key = `posts-list:${JSON.stringify([
    options.page,
    options.perPage,
    options.categoryWpId,
    options.tagWpId,
    options.search,
    options.order,
  ])}`;

  return executeStaleFirst({
    key,
    endpoint: '/wp/v2/posts',
    kind: 'posts-list',
    fetchFresh: async (priority, extra) => {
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
          priority,
          allowBackgroundWhenBusy: Boolean(extra?.allowBackgroundWhenBusy),
        }),
      ]);

      return {
        items: pageRes.items.map((p) => mapWpPostToSummary(p, lookups)),
        pagination: pageRes.pagination,
      };
    },
  });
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

  // Phase 3: serve page 1 newest category slices directly from /gid/v1/homepage when active
  if (page === 1 && perPage <= DEFAULT_PAGE_SIZE && order === 'desc') {
    const homepage = await wpGetHomepageBootstrap(DEFAULT_PAGE_SIZE);
    const homepageList = homepage?.byCategory?.[input.categorySlug];
    if (homepage && Array.isArray(homepageList)) {
      const lookups = await wpGetCatalogLookups();
      const mapped = homepageList
        .slice(0, perPage)
        .map((p) => mapWpPostToSummary(p, lookups));
      const total =
        typeof homepage.categoryTotals?.[input.categorySlug] === 'number'
          ? homepage.categoryTotals[input.categorySlug]
          : Math.max(category.articleCount, mapped.length);
      const totalPages = total > 0 ? Math.ceil(total / perPage) : 0;
      return {
        items: mapped,
        pagination: {
          page: 1,
          perPage,
          total,
          totalPages,
          hasPreviousPage: false,
          hasNextPage: totalPages > 1,
          previousPage: null,
          nextPage: totalPages > 1 ? 2 : null,
        },
      };
    }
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

  const normalizedSlug = authorSlug.trim().toLowerCase();
  const key = `author-posts:${normalizedSlug}:${page}:${perPage}:${order}`;
  const endpoint = `/gid/v1/authors/${encodeURIComponent(authorSlug)}/articles`;

  return executeStaleFirst({
    key,
    endpoint,
    kind: 'author-posts',
    fetchFresh: async (priority, extra) => {
      const [lookups, pageRes] = await Promise.all([
        wpGetCatalogLookups(),
        wpPublicRequestPaginated<WpAuthorArticleDto>(endpoint, {
          searchParams: { page, per_page: perPage, order },
          caller: 'fetchAuthorArticlesCached',
          purpose: `Paginated published articles for author "${authorSlug}" page ${page}`,
          priority,
          allowBackgroundWhenBusy: Boolean(extra?.allowBackgroundWhenBusy),
        }),
      ]);

      return {
        items: pageRes.items.map((p) => mapWpPostToSummary(p, lookups)),
        pagination: pageRes.pagination,
      };
    },
  });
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

  const homepage = await wpGetHomepageBootstrap(DEFAULT_PAGE_SIZE);
  if (homepage) {
    const slotList =
      flag === 'is_featured'
        ? homepage.featured
        : flag === 'is_breaking'
          ? homepage.breaking
          : flag === 'is_trending'
            ? homepage.trending
            : homepage.editorsPick;
    if (Array.isArray(slotList) && slotList.length > 0) {
      return slotList.map((p) => mapWpPostToSummary(p, lookups));
    }
  }

  return executeStaleFirst({
    key: `flagged:${flag}`,
    endpoint: '/gid/v1/posts/flagged',
    kind: 'flagged',
    fetchFresh: async (priority) => {
      const freshLookups = await wpGetCatalogLookups();
      const flaggedRes = await wpPublicRequest<WpAuthorArticleDto[]>(
        '/gid/v1/posts/flagged',
        {
          searchParams: { flag, per_page: 6 },
          caller: 'wpGetFlaggedPoolCached',
          purpose: `Fetch flagged posts (${flag})`,
          priority,
        },
      );

      const items = Array.isArray(flaggedRes.data) ? flaggedRes.data : [];
      if (items.length > 0) {
        return items.map((p) => mapWpPostToSummary(p, freshLookups));
      }

      if (freshLookups.latestPosts.length > 0) {
        return freshLookups.latestPosts
          .slice(0, 6)
          .map((p) => mapWpPostToSummary(p, freshLookups));
      }

      const fallback = await wpGetPaginatedArticles({ page: 1, perPage: 24 });
      return fallback.items;
    },
  });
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

  const homepage = await wpGetHomepageBootstrap(DEFAULT_PAGE_SIZE);
  if (homepage && Array.isArray(homepage.latest) && homepage.latest.length >= boundedLimit) {
    return homepage.latest.slice(0, boundedLimit).map((p) => mapWpPostToSummary(p, lookups));
  }

  const fallback = await wpGetPaginatedArticles({ page: 1, perPage: Math.max(24, boundedLimit) });
  return fallback.items.slice(0, boundedLimit);
}

/**
 * Assemble up to `limit` (default 30) unique-category, unique-image published teaser cards
 * directly from already-cached `/gid/v1/homepage` and `/gid/v1/catalog` data (zero extra WP calls).
 */
export async function wpGetHomepageCategoryTeasers(
  limit = DEFAULT_HOMEPAGE_TEASER_LIMIT,
): Promise<HomepageTeaserSelectionResult> {
  'use cache';
  cacheLife(CACHE_LIFETIMES.homepage);
  cacheTag(CACHE_TAGS.homepage, CACHE_TAGS.articles);

  const [lookups, homepage] = await Promise.all([
    wpGetCatalogLookups(),
    wpGetHomepageBootstrap(DEFAULT_PAGE_SIZE),
  ]);

  const pooledDtos: WpAuthorArticleDto[] = [];
  if (homepage) {
    if (homepage.byCategory) {
      for (const list of Object.values(homepage.byCategory)) {
        if (Array.isArray(list)) pooledDtos.push(...list);
      }
    }
    if (homepage.bySubcategory) {
      for (const list of Object.values(homepage.bySubcategory)) {
        if (Array.isArray(list)) pooledDtos.push(...list);
      }
    }
    if (Array.isArray(homepage.latest)) pooledDtos.push(...homepage.latest);
    if (Array.isArray(homepage.featured)) pooledDtos.push(...homepage.featured);
    if (Array.isArray(homepage.breaking)) pooledDtos.push(...homepage.breaking);
    if (Array.isArray(homepage.trending)) pooledDtos.push(...homepage.trending);
    if (Array.isArray(homepage.editorsPick)) pooledDtos.push(...homepage.editorsPick);
  }

  pooledDtos.push(...lookups.latestPosts);
  pooledDtos.push(...lookups.breakingPosts);
  pooledDtos.push(...lookups.trendingPosts);

  const mappedPool: ArticleSummary[] = pooledDtos.map((dto) => mapWpPostToSummary(dto, lookups));

  // If homepage bootstrap endpoint was disabled/404 and catalog only had <=24 items, enrich once from /wp/v2/posts.
  if (!homepage && mappedPool.length < limit) {
    try {
      const paginated = await wpGetPaginatedArticles({ page: 1, perPage: Math.min(50, Math.max(30, limit)) });
      mappedPool.push(...paginated.items);
    } catch {
      // Keep available pool if enrichment fails under origin pressure.
    }
  }

  return selectHomepageCategoryTeasers(mappedPool, limit);
}

export async function wpGetArticleBySlug(slug: string): Promise<ArticleDetail | null> {
  'use cache';
  cacheLife(CACHE_LIFETIMES.articles);
  cacheTag(CACHE_TAGS.article(slug));

  const normalizedSlug = slug.trim().toLowerCase();
  const detail = await executeStaleFirst<ArticleDetail | null>({
    key: `article:${normalizedSlug}`,
    endpoint: '/wp/v2/posts',
    kind: 'article',
    slug: normalizedSlug,
    isEmptyAuthoritative: (value) => value === null,
    fetchFresh: async (priority, extra) => {
      const [lookups, postRes] = await Promise.all([
        wpGetCatalogLookups(),
        wpPublicRequest<WpPostDto[]>('/wp/v2/posts', {
          searchParams: { slug, per_page: 1 },
          fields: POST_DETAIL_FIELDS,
          embed: ['wp:featuredmedia', 'wp:term', 'acf:post'],
          caller: 'wpGetArticleBySlug',
          purpose: `Fetch full article detail for "${slug}"`,
          priority,
          allowBackgroundWhenBusy: Boolean(extra?.allowBackgroundWhenBusy),
        }),
      ]);

      const wpPost = postRes.data?.[0];
      if (!wpPost || wpPost.slug !== slug) {
        purgeArticleFromStaleStore(normalizedSlug);
        return null;
      }

      let seo: ArticleSeoMetadata | undefined;
      const baseUrl = getWordPressBaseUrl();
      const targetUrl = wpPost.link || (baseUrl ? `${baseUrl}/${wpPost.slug}/` : '');
      if (targetUrl) {
        seo = await fetchRankMathSeoForUrl(
          targetUrl,
          'wpGetArticleBySlug:rankmath',
          `Fetch Rank Math head metadata for "${slug}"`,
          priority,
        );
      }

      return mapWpPostToDetail(wpPost, lookups, seo);
    },
  });

  if (detail) {
    const wpId = extractWpNumericId(detail.id);
    if (wpId) {
      cacheTag(CACHE_TAGS.articleId(wpId));
    }
  }

  return detail;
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
  const normalizedSlug = article.slug.trim().toLowerCase();

  return executeStaleFirst({
    key: `related:${normalizedSlug}:${boundedLimit}`,
    endpoint: '/wp/v2/posts',
    kind: 'related',
    slug: normalizedSlug,
    allowBackgroundRefresh: false,
    fetchFresh: async () => {
      // Reuse already-warm homepage bundle or catalog latest pool before making extra WP calls
      const lookups = await wpGetCatalogLookups();
      const warmHomepage = getStaleEntry<WpHomepageBootstrapResponse>('homepage:bootstrap')?.value;
      const warmCategoryPool = warmHomepage?.byCategory?.[article.category.slug];

      let candidatePool: ArticleSummary[];
      if (Array.isArray(warmCategoryPool) && warmCategoryPool.length > 0) {
        candidatePool = warmCategoryPool.map((p) => mapWpPostToSummary(p, lookups));
      } else if (lookups.latestPosts.length > 0) {
        candidatePool = lookups.latestPosts.map((p) => mapWpPostToSummary(p, lookups));
      } else {
        const categoryRes = await wpGetPaginatedArticlesByCategory({
          categorySlug: article.category.slug,
          page: 1,
          perPage: 12,
        });
        candidatePool = categoryRes.items;
      }

      const currentTags = new Set(article.tags.map((t) => t.slug));
      const scored = candidatePool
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

      if (lookups.latestPosts.length > 0) {
        const seen = new Set([article.slug, ...scored.map((a) => a.slug)]);
        for (const raw of lookups.latestPosts) {
          const item = mapWpPostToSummary(raw, lookups);
          if (!seen.has(item.slug)) {
            scored.push(item);
            seen.add(item.slug);
            if (scored.length >= boundedLimit) break;
          }
        }
        return scored;
      }

      const latest = await wpGetPaginatedArticles({
        page: 1,
        perPage: boundedLimit + 2,
      });
      const seen = new Set([article.slug, ...scored.map((a) => a.slug)]);
      for (const item of latest.items) {
        if (!seen.has(item.slug)) {
          scored.push(item);
          seen.add(item.slug);
          if (scored.length >= boundedLimit) break;
        }
      }
      return scored;
    },
  });
}

export async function wpGetAdjacentArticlesForArticle(
  article: ArticleSummary,
): Promise<{ previous: ArticleSummary | null; next: ArticleSummary | null }> {
  const recent = await wpGetBootstrapLatestArticles(24);
  const idx = recent.findIndex((a) => a.slug === article.slug);
  if (idx === -1) return { previous: null, next: null };
  return {
    previous: idx < recent.length - 1 ? recent[idx + 1] : null,
    next: idx > 0 ? recent[idx - 1] : null,
  };
}

export interface WpStaticPageResolved extends StaticPage {
  acf?: Record<string, unknown>;
}

/**
 * Lightweight contact/site settings lookup backed by the shared `/gid/v1/catalog`
 * payload so Layout/Footer renders do not trigger a per-page Rank Math `getHead` call.
 */
export async function wpGetContactPageSettings(): Promise<WpContactPageAcf | undefined> {
  'use cache';
  cacheLife(CACHE_LIFETIMES.settings);
  cacheTag(CACHE_TAGS.settings, CACHE_TAGS.page('contact-us'));

  const lookups = await wpGetCatalogLookups();
  const acf = lookups.contactPage?.acf;
  return acf && typeof acf === 'object' ? (acf as WpContactPageAcf) : undefined;
}

export async function wpGetPageBySlug(slug: string): Promise<WpStaticPageResolved | null> {
  'use cache';
  cacheLife(CACHE_LIFETIMES.pages);
  cacheTag(CACHE_TAGS.pages, CACHE_TAGS.page(slug));

  const normalizedSlug = slug.trim().toLowerCase();
  return executeStaleFirst({
    key: `page:${normalizedSlug}`,
    endpoint: '/wp/v2/pages',
    kind: 'page',
    slug: normalizedSlug,
    isEmptyAuthoritative: (value) => value === null,
    fetchFresh: async (priority) => {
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
          priority,
        });
        wpPage = data?.[0] ?? null;
      }

      if (!wpPage || wpPage.slug !== slug) {
        return null;
      }

      const title = decodeHtmlEntities(wpPage.title?.rendered ?? slug);
      const content = parseWordPressHtmlToBlocks(wpPage.content?.rendered ?? '');
      const firstParagraph = content.find((b) => b.type === 'paragraph');
      const fallbackDescription =
        firstParagraph && firstParagraph.type === 'paragraph'
          ? stripHtmlToText(firstParagraph.text).slice(0, 160)
          : title;

      const baseUrl = getWordPressBaseUrl();
      const fallbackPath = TOOL_CHILD_SLUGS.has(wpPage.slug)
        ? `tools/${wpPage.slug}`
        : wpPage.slug;
      const targetUrl = wpPage.link || (baseUrl ? `${baseUrl}/${fallbackPath}/` : '');
      const seo = await fetchRankMathSeoForUrl(
        targetUrl,
        'wpGetPageBySlug:rankmath',
        `Fetch Rank Math head metadata for page "${slug}"`,
        priority,
      );

      return {
        slug: wpPage.slug,
        title,
        seoTitle: seo?.metaTitle || title,
        seoDescription: seo?.fromRankMath
          ? (seo.metaDescription ?? '')
          : (seo?.metaDescription ?? fallbackDescription),
        ...(seo ? { seo } : {}),
        lastUpdated: (wpPage.modified_gmt || wpPage.modified || '').slice(0, 10) || undefined,
        content,
        acf:
          wpPage.acf && typeof wpPage.acf === 'object'
            ? (wpPage.acf as Record<string, unknown>)
            : undefined,
      };
    },
  });
}

export async function wpGetArticleSitemapEntries(): Promise<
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
  'use cache';
  cacheLife(CACHE_LIFETIMES.articles);
  cacheTag(CACHE_TAGS.articles, CACHE_TAGS.sitemap);

  return executeStaleFirst({
    key: 'sitemap:entries',
    endpoint: '/wp/v2/posts',
    kind: 'sitemap',
    fetchFresh: async (priority) => {
      const first = await wpPublicRequestPaginated<
        Pick<
          WpPostDto,
          | 'slug'
          | 'date_gmt'
          | 'modified_gmt'
          | 'link'
          | 'featured_media'
          | '_embedded'
        >
      >('/wp/v2/posts', {
        searchParams: {
          page: 1,
          per_page: 50,
          orderby: 'date',
          order: 'desc',
          status: 'publish',
        },
        fields: ['slug', 'date_gmt', 'modified_gmt', 'link', 'featured_media'],
        embed: ['wp:featuredmedia'],
        priority,
      });

      const all = [...first.items];
      const totalPages = Math.min(first.pagination.totalPages || 1, 20);
      for (let page = 2; page <= totalPages; page++) {
        const res = await wpPublicRequestPaginated<
          Pick<
            WpPostDto,
            | 'slug'
            | 'date_gmt'
            | 'modified_gmt'
            | 'link'
            | 'featured_media'
            | '_embedded'
          >
        >('/wp/v2/posts', {
          searchParams: {
            page,
            per_page: 50,
            orderby: 'date',
            order: 'desc',
            status: 'publish',
          },
          fields: ['slug', 'date_gmt', 'modified_gmt', 'link', 'featured_media'],
          embed: ['wp:featuredmedia'],
          priority,
        });
        all.push(...res.items);
      }

      const indexableEntries: Array<{
        slug: string;
        publishedAt: string;
        updatedAt?: string;
        featuredImageUrl?: string;
        featuredImageAlt?: string;
        featuredImageWidth?: number;
        featuredImageHeight?: number;
      }> = [];

      for (const post of all) {
        let isNoindex = false;
        try {
          const baseUrl = getWordPressBaseUrl();
          const targetUrl =
            post.link || (baseUrl ? `${baseUrl}/${post.slug}/` : '');
          const seo = await fetchRankMathSeoForUrl(
            targetUrl,
            'wpGetArticleSitemapEntries:rankmath',
            `Fetch Rank Math head metadata for post "${post.slug}"`,
            priority,
          );
          if (seo?.robots?.index === false) {
            isNoindex = true;
          }
        } catch {
          // Fail open: include the post if Rank Math check fails.
        }

        if (isNoindex) continue;

        const featuredMedia = post._embedded?.['wp:featuredmedia']?.[0];
        const featuredImageUrl =
          featuredMedia?.source_url ||
          (post.featured_media
            ? post._embedded?.['wp:featuredmedia']?.[0]?.source_url
            : undefined);

        indexableEntries.push({
          slug: post.slug,
          publishedAt: post.date_gmt ? `${post.date_gmt}Z` : '2026-11-28T00:00:00Z',
          ...(post.modified_gmt ? { updatedAt: `${post.modified_gmt}Z` } : {}),
          ...(featuredImageUrl
            ? {
                featuredImageUrl,
                ...(featuredMedia?.alt_text ? { featuredImageAlt: featuredMedia.alt_text } : {}),
                ...(featuredMedia?.media_details?.width
                  ? { featuredImageWidth: featuredMedia.media_details.width }
                  : {}),
                ...(featuredMedia?.media_details?.height
                  ? { featuredImageHeight: featuredMedia.media_details.height }
                  : {}),
              }
            : {}),
        });
      }

      return indexableEntries;
    },
  });
}

export async function wpGetCategoryGroupedPostSitemapEntries(): Promise<PostSitemapItem[]> {
  'use cache';
  cacheLife(CACHE_LIFETIMES.articles);
  cacheTag(CACHE_TAGS.articles, CACHE_TAGS.sitemap);

  return executeStaleFirst({
    key: 'sitemap:posts-grouped',
    endpoint: '/wp/v2/posts',
    kind: 'sitemap',
    fetchFresh: async (priority) => {
      const lookups = await wpGetCatalogLookups();
      const first = await wpPublicRequestPaginated<
        Pick<
          WpPostDto,
          | 'slug'
          | 'date_gmt'
          | 'modified_gmt'
          | 'link'
          | 'featured_media'
          | 'categories'
          | 'acf'
          | '_embedded'
        > & { meta?: Record<string, unknown> }
      >('/wp/v2/posts', {
        searchParams: {
          page: 1,
          per_page: 100,
          orderby: 'date',
          order: 'desc',
          status: 'publish',
        },
        fields: ['slug', 'date_gmt', 'modified_gmt', 'link', 'featured_media', 'categories', 'acf', 'meta'],
        embed: ['wp:featuredmedia'],
        priority,
      });

      const all = [...first.items];
      const totalPages = Math.min(first.pagination.totalPages || 1, 50);
      for (let page = 2; page <= totalPages; page++) {
        const res = await wpPublicRequestPaginated<
          Pick<
            WpPostDto,
            | 'slug'
            | 'date_gmt'
            | 'modified_gmt'
            | 'link'
            | 'featured_media'
            | 'categories'
            | 'acf'
            | '_embedded'
          > & { meta?: Record<string, unknown> }
        >('/wp/v2/posts', {
          searchParams: {
            page,
            per_page: 100,
            orderby: 'date',
            order: 'desc',
            status: 'publish',
          },
          fields: ['slug', 'date_gmt', 'modified_gmt', 'link', 'featured_media', 'categories', 'acf', 'meta'],
          embed: ['wp:featuredmedia'],
          priority,
        });
        all.push(...res.items);
      }

      const seenSlugs = new Set<string>();
      const entries: PostSitemapItem[] = [];

      for (const post of all) {
        if (!post.slug || seenSlugs.has(post.slug)) continue;

        const robotsMeta = post.meta?.rank_math_robots;
        if (Array.isArray(robotsMeta) && robotsMeta.includes('noindex')) {
          continue;
        }

        seenSlugs.add(post.slug);

        const rawPrimary = Number(
          post.meta?.rank_math_primary_category ??
            (post.acf as Record<string, unknown> | undefined)?.primary_category ??
            0,
        );
        const catIds = Array.isArray(post.categories) ? post.categories : [];
        const candidateIds = rawPrimary > 0 ? [rawPrimary, ...catIds] : catIds;

        let primaryCategorySlug = 'general';
        let subcategorySlug: string | undefined;

        for (const catId of candidateIds) {
          const sub = lookups.subcategoryByWpId.get(catId);
          if (sub) {
            primaryCategorySlug = sub.parentCategorySlug;
            subcategorySlug = sub.slug;
            break;
          }
          const cat = lookups.categoryByWpId.get(catId);
          if (cat) {
            primaryCategorySlug = cat.slug;
            break;
          }
        }

        if (!subcategorySlug) {
          for (const catId of catIds) {
            const sub = lookups.subcategoryByWpId.get(catId);
            if (sub && sub.parentCategorySlug === primaryCategorySlug) {
              subcategorySlug = sub.slug;
              break;
            }
          }
        }

        const authorId = Number((post.acf as Record<string, unknown> | undefined)?.author ?? 0);
        const authorSlug = authorId > 0 ? lookups.authorByWpId.get(authorId)?.slug : undefined;

        const featuredMedia = post._embedded?.['wp:featuredmedia']?.[0];
        const featuredImageUrl =
          featuredMedia?.source_url ||
          (post.featured_media
            ? post._embedded?.['wp:featuredmedia']?.[0]?.source_url
            : undefined);

        entries.push({
          slug: post.slug,
          primaryCategorySlug,
          ...(subcategorySlug ? { subcategorySlug } : {}),
          ...(authorSlug ? { authorSlug } : {}),
          publishedAt: post.date_gmt ? `${post.date_gmt}Z` : '2026-11-28T00:00:00Z',
          ...(post.modified_gmt ? { updatedAt: `${post.modified_gmt}Z` } : {}),
          ...(featuredImageUrl
            ? {
                featuredImageUrl,
                ...(featuredMedia?.alt_text ? { featuredImageAlt: featuredMedia.alt_text } : {}),
                ...(featuredMedia?.media_details?.width
                  ? { featuredImageWidth: featuredMedia.media_details.width }
                  : {}),
                ...(featuredMedia?.media_details?.height
                  ? { featuredImageHeight: featuredMedia.media_details.height }
                  : {}),
              }
            : {}),
        });
      }

      return entries;
    },
  });
}

export async function wpGetPageSitemapEntries(): Promise<
  Array<{
    slug: string;
    modifiedAt?: string;
    title: string;
    canonical?: string;
  }>
> {
  'use cache';
  cacheLife(CACHE_LIFETIMES.pages);
  cacheTag(CACHE_TAGS.pages, CACHE_TAGS.sitemap);

  return executeStaleFirst({
    key: 'sitemap:pages',
    endpoint: '/wp/v2/pages',
    kind: 'sitemap',
    fetchFresh: async (priority) => {
      const { data } = await wpPublicRequest<WpPageDto[]>('/wp/v2/pages', {
        searchParams: { page: 1, per_page: 100, orderby: 'modified', order: 'desc' },
        fields: PAGE_FIELDS,
        embed: ['wp:featuredmedia'],
        priority,
      });

      const pages = Array.isArray(data) ? data : [];
      const baseUrl = getWordPressBaseUrl();
      const toolChildSlugs = new Set([
        'da-pa-checker',
        'google-index-checker',
        'website-traffic-checker',
        'xml-sitemap-generator',
      ]);

      const seenPaths = new Set<string>();
      const indexablePages: Array<{
        slug: string;
        modifiedAt?: string;
        title: string;
        canonical?: string;
      }> = [];

      // Homepage is included once.
      seenPaths.add('');
      indexablePages.push({
        slug: '',
        title: 'Home',
      });

      const wpModifiedBySlug = new Map<string, string>();
      for (const p of pages) {
        if (p.slug && p.modified_gmt) {
          wpModifiedBySlug.set(p.slug, `${p.modified_gmt}Z`);
        }
      }

      for (const page of pages) {
        if (!page.slug) continue;
        if (
          page.slug.startsWith('api-') ||
          page.slug.startsWith('wp-') ||
          page.slug.startsWith('xmlrpc')
        ) {
          continue;
        }

        const isToolPage = page.slug === 'tools' || toolChildSlugs.has(page.slug);
        const mappedSlug = toolChildSlugs.has(page.slug)
          ? `tools/${page.slug}`
          : page.slug;

        if (seenPaths.has(mappedSlug)) continue;

        if (!isToolPage) {
          let isNoindex = false;
          try {
            const targetUrl =
              page.link || (baseUrl ? `${baseUrl}/${mappedSlug}/` : '');
            const seo = await fetchRankMathSeoForUrl(
              targetUrl,
              'wpGetPageSitemapEntries:rankmath',
              `Fetch Rank Math head metadata for page "${page.slug}"`,
              priority,
            );
            if (seo?.robots?.index === false) {
              isNoindex = true;
            }
          } catch {
            // Fail open: include the page if Rank Math check fails.
          }
          if (isNoindex) continue;
        }

        seenPaths.add(mappedSlug);
        indexablePages.push({
          slug: mappedSlug,
          ...(page.modified_gmt ? { modifiedAt: `${page.modified_gmt}Z` } : {}),
          title: decodeHtmlEntities(page.title?.rendered ?? page.slug),
          ...(page.link ? { canonical: page.link } : {}),
        });
      }

      // Ensure tools hub and all 4 tool pages are always present with canonical /tools/* paths.
      const requiredTools: Array<{ wpSlug: string; path: string; title: string }> = [
        { wpSlug: 'tools', path: 'tools', title: 'SEO Tools' },
        { wpSlug: 'da-pa-checker', path: 'tools/da-pa-checker', title: 'DA / PA Checker' },
        { wpSlug: 'google-index-checker', path: 'tools/google-index-checker', title: 'Google Index Checker' },
        { wpSlug: 'website-traffic-checker', path: 'tools/website-traffic-checker', title: 'Website Traffic Checker' },
        { wpSlug: 'xml-sitemap-generator', path: 'tools/xml-sitemap-generator', title: 'XML Sitemap Generator' },
      ];
      for (const tool of requiredTools) {
        if (!seenPaths.has(tool.path)) {
          seenPaths.add(tool.path);
          const modifiedAt = wpModifiedBySlug.get(tool.wpSlug);
          indexablePages.push({
            slug: tool.path,
            ...(modifiedAt ? { modifiedAt } : {}),
            title: tool.title,
          });
        }
      }

      return indexablePages;
    },
  });
}

export async function wpGetCategorySitemapEntries(): Promise<
  Array<{
    slug: string;
    parentSlug?: string;
    articleCount: number;
    lastmod?: string;
  }>
> {
  'use cache';
  cacheLife(CACHE_LIFETIMES.categories);
  cacheTag(CACHE_TAGS.categories, CACHE_TAGS.sitemap);

  const [lookups, posts] = await Promise.all([
    wpGetCatalogLookups(),
    wpGetCategoryGroupedPostSitemapEntries().catch(() => []),
  ]);

  const latestByCat = new Map<string, string>();
  const latestBySub = new Map<string, string>();
  for (const post of posts) {
    const candidate = post.updatedAt ?? post.publishedAt;
    const prevCat = latestByCat.get(post.primaryCategorySlug);
    if (!prevCat || candidate > prevCat) {
      latestByCat.set(post.primaryCategorySlug, candidate);
    }
    if (post.subcategorySlug) {
      const subKey = `${post.primaryCategorySlug}/${post.subcategorySlug}`;
      const prevSub = latestBySub.get(subKey);
      if (!prevSub || candidate > prevSub) {
        latestBySub.set(subKey, candidate);
      }
    }
  }

  const indexable: Array<{
    slug: string;
    parentSlug?: string;
    articleCount: number;
    lastmod?: string;
  }> = [];

  for (const cat of lookups.categories) {
    if (cat.articleCount <= 0) continue;
    const lastmod = latestByCat.get(cat.slug);
    indexable.push({
      slug: cat.slug,
      articleCount: cat.articleCount,
      ...(lastmod ? { lastmod } : {}),
    });

    for (const sub of cat.subcategories) {
      if (sub.articleCount <= 0) continue;
      const subLastmod = latestBySub.get(`${cat.slug}/${sub.slug}`);
      indexable.push({
        slug: sub.slug,
        parentSlug: cat.slug,
        articleCount: sub.articleCount,
        ...(subLastmod ? { lastmod: subLastmod } : {}),
      });
    }
  }

  return indexable;
}

export async function wpGetAuthorSitemapEntries(): Promise<
  Array<{
    slug: string;
    articleCount: number;
    name?: string;
    lastmod?: string;
  }>
> {
  'use cache';
  cacheLife(CACHE_LIFETIMES.authors);
  cacheTag(CACHE_TAGS.authors, CACHE_TAGS.sitemap);

  const [lookups, posts] = await Promise.all([
    wpGetCatalogLookups(),
    wpGetCategoryGroupedPostSitemapEntries().catch(() => []),
  ]);

  const latestByAuthor = new Map<string, string>();
  for (const post of posts) {
    if (!post.authorSlug) continue;
    const candidate = post.updatedAt ?? post.publishedAt;
    const prev = latestByAuthor.get(post.authorSlug);
    if (!prev || candidate > prev) {
      latestByAuthor.set(post.authorSlug, candidate);
    }
  }

  const authors = Array.from(lookups.authorByWpId.values());
  const indexable: Array<{
    slug: string;
    articleCount: number;
    name?: string;
    lastmod?: string;
  }> = [];

  for (const author of authors) {
    if (!author.slug || author.articleCount <= 0) continue;
    const lastmod = latestByAuthor.get(author.slug);
    indexable.push({
      slug: author.slug,
      articleCount: author.articleCount,
      ...(author.name ? { name: author.name } : {}),
      ...(lastmod ? { lastmod } : {}),
    });
  }

  return indexable;
}

export async function wpGetHomepageSeo(): Promise<ArticleSeoMetadata | null> {
  'use cache';
  cacheLife(CACHE_LIFETIMES.homepage);
  cacheTag(CACHE_TAGS.homepage, CACHE_TAGS.settings);

  return executeStaleFirst<ArticleSeoMetadata | null>({
    key: 'seo:homepage',
    endpoint: '/rankmath/v1/getHead',
    kind: 'other',
    isEmptyAuthoritative: (value) => value === null,
    fetchFresh: async (priority) => {
      const baseUrl = getWordPressBaseUrl();
      if (!baseUrl) return null;
      const seo = await fetchRankMathSeoForUrl(
        `${baseUrl}/`,
        'wpGetHomepageSeo',
        'Fetch Rank Math homepage head metadata',
        priority,
      );
      return seo ?? null;
    },
  });
}

export async function wpGetCategorySeo(slug: string): Promise<ArticleSeoMetadata | null> {
  'use cache';
  cacheLife(CACHE_LIFETIMES.categories);
  cacheTag(CACHE_TAGS.categories, CACHE_TAGS.category(slug));

  const normalized = slug.trim().toLowerCase();
  return executeStaleFirst<ArticleSeoMetadata | null>({
    key: `seo:category:${normalized}`,
    endpoint: '/rankmath/v1/getHead',
    kind: 'other',
    slug: normalized,
    isEmptyAuthoritative: (value) => value === null,
    fetchFresh: async (priority) => {
      const baseUrl = getWordPressBaseUrl();
      if (!baseUrl) return null;
      const seo = await fetchRankMathSeoForUrl(
        `${baseUrl}/category/${normalized}/`,
        'wpGetCategorySeo',
        `Fetch Rank Math metadata for category "${normalized}"`,
        priority,
      );
      return seo ?? null;
    },
  });
}

export async function wpGetSubcategorySeo(
  categorySlug: string,
  subcategorySlug: string,
): Promise<ArticleSeoMetadata | null> {
  'use cache';
  cacheLife(CACHE_LIFETIMES.categories);
  cacheTag(
    CACHE_TAGS.categories,
    CACHE_TAGS.category(categorySlug),
    CACHE_TAGS.subcategory(categorySlug, subcategorySlug),
  );

  const cat = categorySlug.trim().toLowerCase();
  const sub = subcategorySlug.trim().toLowerCase();
  return executeStaleFirst<ArticleSeoMetadata | null>({
    key: `seo:subcategory:${cat}:${sub}`,
    endpoint: '/rankmath/v1/getHead',
    kind: 'other',
    slug: `${cat}/${sub}`,
    isEmptyAuthoritative: (value) => value === null,
    fetchFresh: async (priority) => {
      const baseUrl = getWordPressBaseUrl();
      if (!baseUrl) return null;
      const seo = await fetchRankMathSeoForUrl(
        `${baseUrl}/category/${cat}/${sub}/`,
        'wpGetSubcategorySeo',
        `Fetch Rank Math metadata for subcategory "${cat}/${sub}"`,
        priority,
      );
      return seo ?? null;
    },
  });
}

export async function wpGetAuthorSeo(slug: string): Promise<ArticleSeoMetadata | null> {
  'use cache';
  cacheLife(CACHE_LIFETIMES.authors);
  cacheTag(CACHE_TAGS.authors, CACHE_TAGS.author(slug));

  const normalized = slug.trim().toLowerCase();
  return executeStaleFirst<ArticleSeoMetadata | null>({
    key: `seo:author:${normalized}`,
    endpoint: '/rankmath/v1/getHead',
    kind: 'other',
    slug: normalized,
    isEmptyAuthoritative: (value) => value === null,
    fetchFresh: async (priority) => {
      const baseUrl = getWordPressBaseUrl();
      if (!baseUrl) return null;
      const seo = await fetchRankMathSeoForUrl(
        `${baseUrl}/authors/${normalized}/`,
        'wpGetAuthorSeo',
        `Fetch Rank Math metadata for author "${normalized}"`,
        priority,
      );
      return seo ?? null;
    },
  });
}

export async function wpGetTagSeo(slug: string): Promise<ArticleSeoMetadata | null> {
  'use cache';
  cacheLife(CACHE_LIFETIMES.tags);
  cacheTag(CACHE_TAGS.tags, CACHE_TAGS.tag(slug));

  const normalized = slug.trim().toLowerCase();
  return executeStaleFirst<ArticleSeoMetadata | null>({
    key: `seo:tag:${normalized}`,
    endpoint: '/rankmath/v1/getHead',
    kind: 'other',
    slug: normalized,
    isEmptyAuthoritative: (value) => value === null,
    fetchFresh: async (priority) => {
      const baseUrl = getWordPressBaseUrl();
      if (!baseUrl) return null;
      const seo = await fetchRankMathSeoForUrl(
        `${baseUrl}/tag/${normalized}/`,
        'wpGetTagSeo',
        `Fetch Rank Math metadata for tag "${normalized}"`,
        priority,
      );
      return seo ?? null;
    },
  });
}
