import type { DaPaMetricItem } from '@/types/tools';

interface CacheEntry {
  value: DaPaMetricItem;
  expiresAt: number;
}

const CACHE_TTL_MS = 15 * 60 * 1000;
const MAX_CACHE_ENTRIES = 500;

function getStore(): Map<string, CacheEntry> {
  const g = globalThis as unknown as Record<string, Map<string, CacheEntry> | undefined>;
  if (!g.__gidDaPaCache) {
    g.__gidDaPaCache = new Map();
  }
  return g.__gidDaPaCache;
}

export function getCachedDaPaMetric(domain: string): DaPaMetricItem | null {
  const store = getStore();
  const entry = store.get(domain);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    store.delete(domain);
    return null;
  }
  return entry.value;
}

export function setCachedDaPaMetric(item: DaPaMetricItem): void {
  const store = getStore();
  if (store.size >= MAX_CACHE_ENTRIES && !store.has(item.domain)) {
    const oldestKey = store.keys().next().value;
    if (oldestKey !== undefined) {
      store.delete(oldestKey);
    }
  }
  store.set(item.domain, {
    value: item,
    expiresAt: Date.now() + CACHE_TTL_MS,
  });
}

export function clearDaPaCacheForTests(): void {
  getStore().clear();
}
