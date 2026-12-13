const WINDOW_MS = 60_000;
const DEFAULT_MAX_REQUESTS_PER_MINUTE = 10;
const MAX_TRACKED_IPS = 5000;

function getStore(): Map<string, number[]> {
  const g = globalThis as unknown as Record<string, Map<string, number[]> | undefined>;
  if (!g.__gidTrafficRateLimit) {
    g.__gidTrafficRateLimit = new Map();
  }
  return g.__gidTrafficRateLimit;
}

export function checkTrafficRateLimit(
  ip: string,
  maxRequests = DEFAULT_MAX_REQUESTS_PER_MINUTE,
): { allowed: boolean; retryAfterSec: number } {
  const store = getStore();
  const now = Date.now();
  const cutoff = now - WINDOW_MS;

  const existing = store.get(ip) ?? [];
  const active = existing.filter((ts) => ts > cutoff);

  if (active.length >= maxRequests) {
    const oldest = active[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + WINDOW_MS - now) / 1000));
    store.set(ip, active);
    return { allowed: false, retryAfterSec };
  }

  if (store.size >= MAX_TRACKED_IPS && !store.has(ip)) {
    const oldestIp = store.keys().next().value;
    if (oldestIp !== undefined) store.delete(oldestIp);
  }

  active.push(now);
  store.set(ip, active);
  return { allowed: true, retryAfterSec: 0 };
}

export function resetTrafficRateLimitForTests(): void {
  getStore().clear();
}
