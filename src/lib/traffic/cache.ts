import type { TrafficCheckItem } from '@/types/tools';

interface CacheEntry {
  value: TrafficCheckItem;
  expiresAt: number;
}

export const TRAFFIC_CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_CACHE_ENTRIES = 500;

function getCacheStore(): Map<string, CacheEntry> {
  const g = globalThis as unknown as Record<string, Map<string, CacheEntry> | undefined>;
  if (!g.__gidTrafficCache) {
    g.__gidTrafficCache = new Map();
  }
  return g.__gidTrafficCache;
}

function getInFlightStore(): Map<string, Promise<TrafficCheckItem>> {
  const g = globalThis as unknown as Record<
    string,
    Map<string, Promise<TrafficCheckItem>> | undefined
  >;
  if (!g.__gidTrafficInFlight) {
    g.__gidTrafficInFlight = new Map();
  }
  return g.__gidTrafficInFlight;
}

export function getCachedTrafficItem(domain: string): TrafficCheckItem | null {
  const store = getCacheStore();
  const entry = store.get(domain);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    store.delete(domain);
    return null;
  }
  return entry.value;
}

export function setCachedTrafficItem(item: TrafficCheckItem): void {
  const store = getCacheStore();
  if (store.size >= MAX_CACHE_ENTRIES && !store.has(item.domain)) {
    const oldestKey = store.keys().next().value;
    if (oldestKey !== undefined) {
      store.delete(oldestKey);
    }
  }
  store.set(item.domain, {
    value: item,
    expiresAt: Date.now() + TRAFFIC_CACHE_TTL_MS,
  });
}

export function getInFlightTrafficPromise(
  domain: string,
): Promise<TrafficCheckItem> | undefined {
  return getInFlightStore().get(domain);
}

export function setInFlightTrafficPromise(
  domain: string,
  promise: Promise<TrafficCheckItem>,
): void {
  const store = getInFlightStore();
  store.set(domain, promise);
  void promise.finally(() => {
    if (store.get(domain) === promise) {
      store.delete(domain);
    }
  });
}

export function clearTrafficCacheForTests(): void {
  getCacheStore().clear();
  getInFlightStore().clear();
}
