import { loadCmsCatalog } from '@/lib/content/cms';
import {
  extractRetryAfterSecondsFromError,
  getWordPressBaseUrl,
  getWpOriginAvailability,
  wpPublicRequest,
  wpPublicRequestPaginated,
  type WpRequestPriority,
} from '@/lib/wordpress/client';
import {
  getStaleEntry,
  isRecoverableOriginFailure,
  purgeArticleFromStaleStore,
  setStaleEntry,
} from '@/lib/wordpress/stale-store';
import type { WpCatalogBootstrapResponse } from '@/lib/wordpress/types';

/**
 * Single-process published article slug index backed by client.ts + stale-store.ts.
 *
 * All WordPress HTTP traffic goes through wpPublicRequestPaginated (never raw fetch),
 * background refreshes use priority 'background', and missing/cold entries perform
 * a controlled 'visitor' single-slug authoritative lookup so cold caches never emit
 * false 404s and WP outages emit 503 + Retry-After instead of 404.
 */

const SLUG_INDEX_TTL_MS = 10 * 60_000;
const SLUG_INDEX_STALE_KEY = 'slug-index';
const GLOBAL_KEY = '__gidPublishedSlugIndex' as const;

interface SlugIndexEntry {
  slugs: Set<string>;
  fetchedAt: number;
}

interface PersistedSlugIndexPayload {
  slugs: string[];
  fetchedAt: number;
}

interface SlugIndexGlobalState {
  entry: SlugIndexEntry | null;
  refreshPromise: Promise<boolean> | null;
}

export type SlugProxyResolution =
  | { status: 'allow' }
  | { status: 'not_found' }
  | { status: 'unavailable'; retryAfterSeconds: number };

function getStore(): SlugIndexGlobalState {
  const g = globalThis as typeof globalThis & {
    [GLOBAL_KEY]?: SlugIndexGlobalState;
  };
  if (!g[GLOBAL_KEY]) {
    g[GLOBAL_KEY] = {
      entry: null,
      refreshPromise: null,
    };
  }
  return g[GLOBAL_KEY]!;
}

function hydrateFromStaleStore(store: SlugIndexGlobalState): SlugIndexEntry | null {
  if (store.entry) {
    return store.entry;
  }

  const stale = getStaleEntry<PersistedSlugIndexPayload>(SLUG_INDEX_STALE_KEY);
  if (!stale || !stale.value || !Array.isArray(stale.value.slugs)) {
    return null;
  }

  const hydrated: SlugIndexEntry = {
    slugs: new Set(
      stale.value.slugs
        .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
        .map((s) => s.trim().toLowerCase())
    ),
    fetchedAt:
      typeof stale.value.fetchedAt === 'number'
        ? stale.value.fetchedAt
        : stale.updatedAt,
  };
  store.entry = hydrated;
  return hydrated;
}

function persistSlugEntry(entry: SlugIndexEntry): void {
  const payload: PersistedSlugIndexPayload = {
    slugs: Array.from(entry.slugs),
    fetchedAt: entry.fetchedAt,
  };
  setStaleEntry(SLUG_INDEX_STALE_KEY, payload, {
    kind: 'slug-index',
  });
}

/**
 * Seed the single-process slug index directly from catalog bootstrap data (`0` extra WP calls).
 */
export function seedPublishedSlugIndex(slugs: readonly string[]): void {
  if (!Array.isArray(slugs) || slugs.length === 0) {
    return;
  }
  const normalized = new Set<string>();
  for (const s of slugs) {
    if (typeof s === 'string' && s.trim()) {
      normalized.add(s.trim().toLowerCase());
    }
  }
  if (normalized.size === 0) return;
  const store = getStore();
  const entry: SlugIndexEntry = {
    slugs: normalized,
    fetchedAt: Date.now(),
  };
  store.entry = entry;
  persistSlugEntry(entry);
}

async function fetchWordPressPublishedSlugs(
  priority: WpRequestPriority
): Promise<Set<string>> {
  // 1. Reuse already-warm catalog bootstrap slug list if present (`0` extra WP calls).
  const staleCatalog = getStaleEntry<{ slugs?: unknown }>('catalog');
  if (
    staleCatalog?.value &&
    Array.isArray(staleCatalog.value.slugs) &&
    staleCatalog.value.slugs.length > 0 &&
    Date.now() - staleCatalog.updatedAt < SLUG_INDEX_TTL_MS
  ) {
    return new Set(
      staleCatalog.value.slugs
        .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
        .map((s) => s.trim().toLowerCase())
    );
  }

  // 2. Single-request catalog / slugs fetch (`1` call instead of 20-page /wp/v2/posts loop).
  try {
    const catalogRes = await wpPublicRequest<WpCatalogBootstrapResponse>('/gid/v1/catalog', {
      caller: 'slug-index:catalog',
      purpose: 'Refresh published slug index from catalog endpoint',
      priority,
    });
    if (catalogRes.data && Array.isArray(catalogRes.data.slugs)) {
      return new Set(
        catalogRes.data.slugs
          .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
          .map((s) => s.trim().toLowerCase())
      );
    }
  } catch {
    // Fall through to /gid/v1/slugs or legacy /wp/v2/posts pagination
  }

  try {
    const slugsRes = await wpPublicRequest<{ slugs?: unknown[] }>('/gid/v1/slugs', {
      caller: 'slug-index:slugs',
      purpose: 'Refresh published slug index from /gid/v1/slugs',
      priority,
    });
    if (slugsRes.data && Array.isArray(slugsRes.data.slugs)) {
      return new Set(
        slugsRes.data.slugs
          .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
          .map((s) => s.trim().toLowerCase())
      );
    }
  } catch {
    // Fall back to paginated /wp/v2/posts when older WP theme lacks slugs endpoint
  }

  const collected = new Set<string>();
  let totalPages = 1;

  for (let page = 1; page <= totalPages && page <= 20; page += 1) {
    const res = await wpPublicRequestPaginated<{ slug?: unknown }>('/wp/v2/posts', {
      searchParams: {
        page,
        per_page: 50,
        orderby: 'date',
        order: 'desc',
      },
      fields: ['slug'],
      caller: 'slug-index:refresh',
      purpose: `Refresh published article slug index (page ${page})`,
      priority,
    });

    if (page === 1) {
      totalPages = Math.max(1, res.pagination.totalPages || 1);
    }

    for (const item of res.items) {
      if (item && typeof item.slug === 'string' && item.slug.trim()) {
        collected.add(item.slug.trim().toLowerCase());
      }
    }
  }

  return collected;
}

export async function refreshPublishedSlugIndex(
  priority: WpRequestPriority = 'background'
): Promise<boolean> {
  if (!getWordPressBaseUrl()) {
    return false;
  }

  if (priority === 'background' && !getWpOriginAvailability().canRunBackgroundRefresh) {
    return false;
  }

  const store = getStore();
  if (store.refreshPromise) {
    return store.refreshPromise;
  }

  store.refreshPromise = (async () => {
    try {
      const slugs = await fetchWordPressPublishedSlugs(priority);
      const nextEntry: SlugIndexEntry = {
        slugs,
        fetchedAt: Date.now(),
      };
      store.entry = nextEntry;
      persistSlugEntry(nextEntry);
      return true;
    } catch {
      return false;
    } finally {
      store.refreshPromise = null;
    }
  })();

  return store.refreshPromise;
}

export function invalidatePublishedSlugIndex(options?: {
  removeSlug?: string | null;
}): void {
  const store = getStore();
  const removeSlug = options?.removeSlug?.trim().toLowerCase();

  if (removeSlug && store.entry) {
    store.entry.slugs.delete(removeSlug);
  }

  if (store.entry) {
    store.entry.fetchedAt = 0;
  }
}

export function resetSlugIndexForTests(): void {
  const store = getStore();
  store.entry = null;
  store.refreshPromise = null;
}

async function lookupSinglePublishedSlug(
  normalizedSlug: string
): Promise<SlugProxyResolution> {
  try {
    const res = await wpPublicRequestPaginated<{ id?: unknown; slug?: unknown }>(
      '/wp/v2/posts',
      {
        searchParams: {
          slug: normalizedSlug,
          per_page: 1,
        },
        fields: ['id', 'slug'],
        caller: 'slug-index:single-lookup',
        purpose: `Authoritative single-slug check for "${normalizedSlug}"`,
        priority: 'visitor',
      }
    );

    const matched = res.items.find(
      (item) =>
        item &&
        typeof item.slug === 'string' &&
        item.slug.trim().toLowerCase() === normalizedSlug
    );

    if (matched) {
      const store = getStore();
      const existing = hydrateFromStaleStore(store);
      if (existing) {
        existing.slugs.add(normalizedSlug);
        persistSlugEntry(existing);
      } else {
        const seeded: SlugIndexEntry = {
          slugs: new Set([normalizedSlug]),
          // Keep fetchedAt=0 so a background full refresh can still populate remaining slugs later.
          fetchedAt: 0,
        };
        store.entry = seeded;
        persistSlugEntry(seeded);
      }
      return { status: 'allow' };
    }

    // Authoritative empty response from WP -> never keep or resurrect stale article data.
    const store = getStore();
    if (store.entry) {
      store.entry.slugs.delete(normalizedSlug);
    }
    purgeArticleFromStaleStore(normalizedSlug);
    return { status: 'not_found' };
  } catch (err) {
    if (isRecoverableOriginFailure(err)) {
      return {
        status: 'unavailable',
        retryAfterSeconds: extractRetryAfterSecondsFromError(err),
      };
    }
    throw err;
  }
}

/**
 * Authoritative proxy slug resolver:
 * - Warm index hit -> allow immediately (triggering background refresh only if TTL expired & queue idle).
 * - Cold index OR index miss -> single visitor-priority lookup against /wp/v2/posts?slug=...:
 *   - Found -> cache in index & allow (cold index NEVER 404s a valid published article).
 *   - Authoritatively absent -> purge stale & return 'not_found' (404).
 *   - WP rate-limited / queue timeout / circuit open / 5xx / timeout -> return 'unavailable' (503 + Retry-After), NEVER 404.
 */
export async function resolveArticleSlugForProxy(
  slug: string
): Promise<SlugProxyResolution> {
  const normalized = slug.trim().toLowerCase();
  if (!normalized) {
    return { status: 'not_found' };
  }

  const baseUrl = getWordPressBaseUrl();
  if (!baseUrl) {
    const catalog = loadCmsCatalog();
    const exists = catalog.articles.some(
      (article) => article.slug.toLowerCase() === normalized
    );
    return exists ? { status: 'allow' } : { status: 'not_found' };
  }

  const store = getStore();
  const cached = hydrateFromStaleStore(store);

  if (cached && cached.slugs.has(normalized)) {
    const isFresh =
      cached.fetchedAt > 0 && Date.now() - cached.fetchedAt < SLUG_INDEX_TTL_MS;
    if (!isFresh) {
      void refreshPublishedSlugIndex('background');
    }
    return { status: 'allow' };
  }

  return lookupSinglePublishedSlug(normalized);
}

/**
 * Backward-compatible boolean helper (`true` = allow, `false` = 404, `null` = degraded/unknown).
 */
export async function isKnownPublishedArticleSlug(
  slug: string
): Promise<boolean | null> {
  const resolution = await resolveArticleSlugForProxy(slug);
  if (resolution.status === 'allow') return true;
  if (resolution.status === 'not_found') return false;
  return null;
}
