import { loadCmsCatalog } from '@/lib/content/cms';

const SLUG_INDEX_TTL_MS = 60_000;
const SLUG_FETCH_TIMEOUT_MS = 5_000;
const GLOBAL_KEY = '__gidPublishedSlugIndex' as const;

interface SlugIndexStore {
  slugs: Set<string>;
  fetchedAt: number;
  inFlight: Promise<Set<string> | null> | null;
}

type GlobalWithSlugIndex = typeof globalThis & {
  [GLOBAL_KEY]?: SlugIndexStore;
};

function getStore(): SlugIndexStore {
  const g = globalThis as GlobalWithSlugIndex;
  if (!g[GLOBAL_KEY]) {
    g[GLOBAL_KEY] = {
      slugs: new Set<string>(),
      fetchedAt: 0,
      inFlight: null,
    };
  }
  return g[GLOBAL_KEY];
}

function getValidatedWpBaseUrl(): string | null {
  const raw = process.env.WP_BASE_URL?.trim();
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    if (parsed.username || parsed.password) return null;
    return `${parsed.origin}${parsed.pathname.replace(/\/+$/, '')}`;
  } catch {
    return null;
  }
}

async function fetchWordPressPublishedSlugs(baseUrl: string): Promise<Set<string> | null> {
  const collected = new Set<string>();
  let totalPages = 1;

  for (let page = 1; page <= totalPages && page <= 20; page += 1) {
    const url = `${baseUrl}/wp-json/wp/v2/posts?page=${page}&per_page=50&orderby=date&order=desc&_fields=slug`;
    const res = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      cache: 'no-store',
      signal: AbortSignal.timeout(SLUG_FETCH_TIMEOUT_MS),
    });
    if (!res.ok) {
      return null;
    }

    if (page === 1) {
      const parsedPages = Number.parseInt(res.headers.get('x-wp-totalpages') ?? '1', 10);
      if (Number.isFinite(parsedPages) && parsedPages > 0) {
        totalPages = parsedPages;
      }
    }

    const items = (await res.json()) as Array<{ slug?: string }>;
    if (!Array.isArray(items)) return null;
    for (const item of items) {
      if (typeof item?.slug === 'string' && item.slug.trim()) {
        collected.add(item.slug.trim().toLowerCase());
      }
    }
  }

  return collected;
}

export function invalidatePublishedSlugIndex(): void {
  const store = getStore();
  store.fetchedAt = 0;
}

/**
 * Checks whether a single-segment slug belongs to a published article.
 * Returns:
 * - `true` when known published
 * - `false` when reliably confirmed absent (triggers HTTP 404 before streaming)
 * - `null` if WordPress could not be reached (fail open to RSC route so error handling stays intact)
 */
export async function isKnownPublishedArticleSlug(slug: string): Promise<boolean | null> {
  const normalized = slug.trim().toLowerCase();
  if (!normalized) return false;

  const wpBase = getValidatedWpBaseUrl();
  if (!wpBase) {
    const catalog = loadCmsCatalog();
    return catalog.articles.some(
      (a) => a.editorialStatus === 'published' && a.slug.toLowerCase() === normalized,
    );
  }

  const store = getStore();
  const isFresh = store.fetchedAt > 0 && Date.now() - store.fetchedAt < SLUG_INDEX_TTL_MS;
  if (isFresh) {
    return store.slugs.has(normalized);
  }

  if (!store.inFlight) {
    store.inFlight = fetchWordPressPublishedSlugs(wpBase)
      .then((nextSlugs) => {
        if (nextSlugs) {
          store.slugs = nextSlugs;
          store.fetchedAt = Date.now();
        }
        return nextSlugs;
      })
      .catch(() => null)
      .finally(() => {
        store.inFlight = null;
      });
  }

  const resolved = await store.inFlight;
  if (!resolved) {
    return null;
  }
  return resolved.has(normalized);
}
