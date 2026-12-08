import 'server-only';

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  extractRetryAfterSecondsFromError,
  getWpOriginAvailability,
  type WpRequestPriority,
} from '@/lib/wordpress/client';
import {
  RateLimitedError,
  WordPressCircuitOpenError,
  WordPressHttpError,
  WordPressQueueTimeoutError,
  WordPressServiceUnavailableError,
  WordPressTimeoutError,
} from '@/lib/wordpress/types';

/**
 * Single-process Last-Known-Good (LKG) stale fallback store with atomic,
 * debounced JSON persistence on local disk.
 *
 * Architecture scope: designed for the current single-Node-process Hostinger
 * deployment. In-memory LRU entries, background refresh deduplication, and the
 * local disk file belong to ONE Node process.
 */

export type StaleEntryKind =
  | 'catalog'
  | 'homepage'
  | 'posts-list'
  | 'author-posts'
  | 'flagged'
  | 'article'
  | 'related'
  | 'adjacent'
  | 'page'
  | 'tags'
  | 'tag'
  | 'sitemap'
  | 'slug-index'
  | 'other';

export interface StaleEntryMeta {
  kind?: StaleEntryKind;
  slug?: string;
  objectId?: number;
}

export interface StaleStoreRecord<T = unknown> {
  value: T;
  updatedAt: number;
  byteSize: number;
  kind: StaleEntryKind;
  slug?: string;
  objectId?: number;
}

interface PersistedStalePayload {
  version: 1;
  savedAt: number;
  entries: Array<{
    key: string;
    record: StaleStoreRecord<unknown>;
  }>;
}

interface StaleStoreRuntimeConfig {
  storePath: string;
  disableDisk: boolean;
  maxEntries: number;
  maxBytes: number;
  debounceMs: number;
  maxAgeMs: number;
  refreshAfterMs: number;
  bgRefreshMinIntervalMs: number;
  nowFn: () => number;
}

interface StaleStoreState {
  loaded: boolean;
  entries: Map<string, StaleStoreRecord<unknown>>;
  totalBytes: number;
  writeTimer: ReturnType<typeof setTimeout> | null;
  inFlightBackgroundRefreshes: Map<string, Promise<void>>;
  lastGlobalBgRefreshAt: number;
  configOverride: Partial<StaleStoreRuntimeConfig> | null;
  lastLoadWarning: string | null;
  diskRuntimeDisabled: boolean;
  criticalLoggedOnce: boolean;
}

const DEFAULT_MAX_ENTRIES = 500;
const DEFAULT_MAX_BYTES = 8 * 1024 * 1024;
const DEFAULT_DEBOUNCE_MS = 250;
const DEFAULT_MAX_AGE_MS = 24 * 60 * 60_000; // 24 hours
const DEFAULT_REFRESH_AFTER_MS = 10 * 60_000; // 10 minutes
const DEFAULT_BG_REFRESH_MIN_INTERVAL_MS = 5_000; // max 1 per 5s globally
const GLOBAL_KEY = '__gidWpStaleStoreState' as const;

function parseEnvInt(
  raw: string | undefined,
  fallback: number,
  min: number,
  max: number
): number {
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw.trim(), 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.max(min, Math.min(max, parsed));
}

function resolveProjectRootForStore(): string {
  const cwd = process.cwd();
  if (fs.existsSync(path.join(cwd, 'content'))) {
    return cwd;
  }
  const nestedWeb = path.join(cwd, 'web');
  if (fs.existsSync(path.join(nestedWeb, 'content'))) {
    return nestedWeb;
  }
  return cwd;
}

function logCriticalOnce(state: StaleStoreState, message: string): void {
  if (state.criticalLoggedOnce) {
    return;
  }
  state.criticalLoggedOnce = true;
  state.lastLoadWarning = message;
  console.error(message);
}

function getRuntimeConfig(state: StaleStoreState): StaleStoreRuntimeConfig {
  const override = state.configOverride;
  let disableDisk = (override?.disableDisk ?? false) || state.diskRuntimeDisabled;
  const envPath = process.env.WP_STALE_STORE_PATH?.trim() || '';
  const overridePath = override?.storePath?.trim() || '';
  const isRuntimeProduction =
    process.env.NODE_ENV === 'production' &&
    process.env.NEXT_PHASE !== 'phase-production-build';

  const rawConfiguredPath = overridePath || envPath;
  let storePath = rawConfiguredPath
    ? path.isAbsolute(rawConfiguredPath)
      ? rawConfiguredPath
      : path.resolve(resolveProjectRootForStore(), rawConfiguredPath)
    : '';

  if (!storePath && !disableDisk) {
    if (isRuntimeProduction) {
      logCriticalOnce(
        state,
        '[wp-stale-store] CRITICAL: WP_STALE_STORE_PATH is not set in production (NODE_ENV=production). Continuing in memory-only mode without disk persistence; configure a persistent path outside the deploy directory (for example /home/YOUR_HOSTINGER_USER/shared/gid-wp-stale-store.json).'
      );
      state.diskRuntimeDisabled = true;
      disableDisk = true;
    } else {
      storePath = path.join(os.tmpdir(), 'gid-wp-stale-store.json');
    }
  }

  return {
    storePath,
    disableDisk,
    maxEntries:
      override?.maxEntries ??
      parseEnvInt(
        process.env.WP_STALE_MAX_ENTRIES,
        DEFAULT_MAX_ENTRIES,
        10,
        50_000
      ),
    maxBytes:
      override?.maxBytes ??
      parseEnvInt(
        process.env.WP_STALE_MAX_BYTES,
        DEFAULT_MAX_BYTES,
        16_384,
        256 * 1024 * 1024
      ),
    debounceMs:
      override?.debounceMs ??
      parseEnvInt(
        process.env.WP_STALE_WRITE_DEBOUNCE_MS,
        DEFAULT_DEBOUNCE_MS,
        0,
        30_000
      ),
    maxAgeMs:
      override?.maxAgeMs ??
      parseEnvInt(
        process.env.WP_STALE_MAX_AGE_MS,
        DEFAULT_MAX_AGE_MS,
        1_000,
        30 * 86_400_000
      ),
    refreshAfterMs:
      override?.refreshAfterMs ??
      parseEnvInt(
        process.env.WP_STALE_REFRESH_AFTER_MS,
        DEFAULT_REFRESH_AFTER_MS,
        1_000,
        86_400_000
      ),
    bgRefreshMinIntervalMs:
      override?.bgRefreshMinIntervalMs ??
      parseEnvInt(
        process.env.WP_STALE_BG_REFRESH_MIN_INTERVAL_MS,
        DEFAULT_BG_REFRESH_MIN_INTERVAL_MS,
        100,
        300_000
      ),
    nowFn: override?.nowFn ?? (() => Date.now()),
  };
}

function getState(): StaleStoreState {
  const g = globalThis as typeof globalThis & {
    [GLOBAL_KEY]?: StaleStoreState;
  };
  if (!g[GLOBAL_KEY]) {
    g[GLOBAL_KEY] = {
      loaded: false,
      entries: new Map<string, StaleStoreRecord<unknown>>(),
      totalBytes: 0,
      writeTimer: null,
      inFlightBackgroundRefreshes: new Map<string, Promise<void>>(),
      lastGlobalBgRefreshAt: 0,
      configOverride: null,
      lastLoadWarning: null,
      diskRuntimeDisabled: false,
      criticalLoggedOnce: false,
    };
  }
  return g[GLOBAL_KEY]!;
}

function measureRecordBytes(key: string, record: StaleStoreRecord<unknown>): number {
  try {
    return Buffer.byteLength(JSON.stringify({ key, record }), 'utf8');
  } catch {
    return 0;
  }
}

function enforceCaps(state: StaleStoreState, cfg: StaleStoreRuntimeConfig): boolean {
  let changed = false;
  while (
    state.entries.size > 0 &&
    (state.entries.size > cfg.maxEntries || state.totalBytes > cfg.maxBytes)
  ) {
    const oldest = state.entries.entries().next();
    if (oldest.done) break;
    const [oldestKey, oldestRecord] = oldest.value;
    state.entries.delete(oldestKey);
    state.totalBytes = Math.max(0, state.totalBytes - oldestRecord.byteSize);
    changed = true;
  }
  return changed;
}

function ensureLoaded(): StaleStoreState {
  const state = getState();
  if (state.loaded) return state;
  state.loaded = true;

  const cfg = getRuntimeConfig(state);
  if (cfg.disableDisk || !cfg.storePath) return state;

  const dir = path.dirname(cfg.storePath);
  try {
    fs.mkdirSync(dir, { recursive: true });
    fs.accessSync(dir, fs.constants.W_OK);
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    logCriticalOnce(
      state,
      `[wp-stale-store] CRITICAL: Directory for WP_STALE_STORE_PATH (${cfg.storePath}) is missing or not writable (${detail}). Continuing in memory-only mode.`
    );
    state.diskRuntimeDisabled = true;
    return state;
  }

  try {
    const raw = fs.readFileSync(cfg.storePath, 'utf8');
    if (!raw.trim()) {
      return state;
    }

    const parsed = JSON.parse(raw) as Partial<PersistedStalePayload>;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      parsed.version !== 1 ||
      !Array.isArray(parsed.entries)
    ) {
      const warning = `[wp-stale-store] Ignoring malformed persisted store format at ${cfg.storePath}; starting empty.`;
      state.lastLoadWarning = warning;
      console.warn(warning);
      return state;
    }

    for (const item of parsed.entries) {
      if (
        !item ||
        typeof item !== 'object' ||
        typeof item.key !== 'string' ||
        !item.record ||
        typeof item.record !== 'object' ||
        !('value' in item.record)
      ) {
        continue;
      }

      const record: StaleStoreRecord<unknown> = {
        value: item.record.value,
        updatedAt:
          typeof item.record.updatedAt === 'number'
            ? item.record.updatedAt
            : Date.now(),
        byteSize:
          typeof item.record.byteSize === 'number' && item.record.byteSize > 0
            ? item.record.byteSize
            : 0,
        kind: item.record.kind ?? 'other',
        slug: typeof item.record.slug === 'string' ? item.record.slug : undefined,
        objectId:
          typeof item.record.objectId === 'number'
            ? item.record.objectId
            : undefined,
      };
      if (record.byteSize <= 0) {
        record.byteSize = measureRecordBytes(item.key, record);
      }
      if (record.byteSize <= 0 || record.byteSize > cfg.maxBytes) {
        continue;
      }

      state.entries.set(item.key, record);
      state.totalBytes += record.byteSize;
    }

    enforceCaps(state, cfg);
  } catch (err) {
    const code = (err as NodeJS.ErrnoException | null)?.code;
    if (code === 'ENOENT') {
      return state;
    }
    const detail = err instanceof Error ? err.message : String(err);
    const warning = `[wp-stale-store] Failed to load persisted store at ${cfg.storePath}: ${detail}. Starting empty.`;
    state.lastLoadWarning = warning;
    console.warn(warning);
    state.entries.clear();
    state.totalBytes = 0;
  }

  return state;
}

function writeStoreAtomicSync(state: StaleStoreState): void {
  const cfg = getRuntimeConfig(state);
  if (cfg.disableDisk || !cfg.storePath) return;

  const payload: PersistedStalePayload = {
    version: 1,
    savedAt: Date.now(),
    entries: Array.from(state.entries.entries()).map(([key, record]) => ({
      key,
      record,
    })),
  };

  const dir = path.dirname(cfg.storePath);
  const tmpPath = `${cfg.storePath}.tmp-${process.pid}-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 8)}`;

  try {
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(tmpPath, JSON.stringify(payload), 'utf8');
    fs.renameSync(tmpPath, cfg.storePath);
  } catch (err) {
    try {
      if (fs.existsSync(tmpPath)) {
        fs.unlinkSync(tmpPath);
      }
    } catch {
      // Ignore cleanup failures after failed atomic rename.
    }
    const detail = err instanceof Error ? err.message : String(err);
    state.diskRuntimeDisabled = true;
    logCriticalOnce(
      state,
      `[wp-stale-store] CRITICAL: Failed to write WP_STALE_STORE_PATH (${cfg.storePath}): ${detail}. Continuing in memory-only mode.`
    );
  }
}

function scheduleDiskWrite(state: StaleStoreState): void {
  const cfg = getRuntimeConfig(state);
  if (cfg.disableDisk) return;

  if (state.writeTimer) {
    clearTimeout(state.writeTimer);
    state.writeTimer = null;
  }

  if (cfg.debounceMs === 0) {
    writeStoreAtomicSync(state);
    return;
  }

  state.writeTimer = setTimeout(() => {
    state.writeTimer = null;
    writeStoreAtomicSync(state);
  }, cfg.debounceMs);

  if (typeof state.writeTimer.unref === 'function') {
    state.writeTimer.unref();
  }
}

export function flushStaleStoreToDisk(): void {
  const state = ensureLoaded();
  if (state.writeTimer) {
    clearTimeout(state.writeTimer);
    state.writeTimer = null;
  }
  writeStoreAtomicSync(state);
}

export function getStaleEntry<T = unknown>(key: string): StaleStoreRecord<T> | null {
  const state = ensureLoaded();
  const cfg = getRuntimeConfig(state);
  const existing = state.entries.get(key);
  if (!existing) return null;

  const ageMs = Math.max(0, cfg.nowFn() - existing.updatedAt);
  if (ageMs > cfg.maxAgeMs) {
    state.entries.delete(key);
    state.totalBytes = Math.max(0, state.totalBytes - existing.byteSize);
    scheduleDiskWrite(state);
    return null;
  }

  // Promote to MRU tail on read.
  state.entries.delete(key);
  state.entries.set(key, existing);
  return existing as StaleStoreRecord<T>;
}

export function setStaleEntry<T>(
  key: string,
  value: T,
  meta: StaleEntryMeta = {}
): void {
  const state = ensureLoaded();
  const cfg = getRuntimeConfig(state);

  const normalizedSlug = meta.slug?.trim().toLowerCase() || undefined;
  const draftRecord: StaleStoreRecord<unknown> = {
    value,
    updatedAt: cfg.nowFn(),
    byteSize: 0,
    kind: meta.kind ?? 'other',
    slug: normalizedSlug,
    objectId: meta.objectId,
  };
  const byteSize = measureRecordBytes(key, draftRecord);
  if (byteSize <= 0 || byteSize > cfg.maxBytes) {
    return;
  }
  draftRecord.byteSize = byteSize;

  const previous = state.entries.get(key);
  if (previous) {
    state.entries.delete(key);
    state.totalBytes = Math.max(0, state.totalBytes - previous.byteSize);
  }

  state.entries.set(key, draftRecord);
  state.totalBytes += byteSize;
  enforceCaps(state, cfg);
  scheduleDiskWrite(state);
}

export function deleteStaleEntry(key: string): boolean {
  const state = ensureLoaded();
  const existing = state.entries.get(key);
  if (!existing) return false;
  state.entries.delete(key);
  state.totalBytes = Math.max(0, state.totalBytes - existing.byteSize);
  scheduleDiskWrite(state);
  return true;
}

function matchesArticleItem(
  item: unknown,
  normalizedSlug: string | null,
  objectId: number | null
): boolean {
  if (!item || typeof item !== 'object') return false;
  const record = item as Record<string, unknown>;
  if (normalizedSlug && typeof record.slug === 'string') {
    if (record.slug.trim().toLowerCase() === normalizedSlug) {
      return true;
    }
  }
  if (objectId !== null) {
    if (record.id === objectId || record.wpId === objectId) {
      return true;
    }
  }
  return false;
}

function filterArrayByArticle(
  arr: unknown[],
  normalizedSlug: string | null,
  objectId: number | null
): { next: unknown[]; changed: boolean } {
  const next = arr.filter(
    (item) => !matchesArticleItem(item, normalizedSlug, objectId)
  );
  return {
    next,
    changed: next.length !== arr.length,
  };
}

/**
 * Purge an unpublished or deleted article from ALL matching stale entries
 * (direct article cache, related/adjacent caches, catalog feeds, paginated
 * category/tag/author/flagged lists, sitemap, and published slug index) in
 * BOTH memory and disk immediately so deleted content is never resurrected.
 */
export function purgeArticleFromStaleStore(
  slug?: string | null,
  objectId?: number | null
): number {
  const state = ensureLoaded();
  const normalizedSlug = slug?.trim().toLowerCase() || null;
  const normalizedId =
    typeof objectId === 'number' && Number.isFinite(objectId) && objectId > 0
      ? objectId
      : null;

  if (!normalizedSlug && normalizedId === null) {
    return 0;
  }

  let purgedCount = 0;
  let mutated = false;

  for (const [key, record] of Array.from(state.entries.entries())) {
    if (
      (normalizedSlug &&
        (key === `article:${normalizedSlug}` ||
          key.startsWith(`related:${normalizedSlug}:`) ||
          key.startsWith(`adjacent:${normalizedSlug}:`) ||
          record.slug === normalizedSlug)) ||
      (normalizedId !== null && record.objectId === normalizedId)
    ) {
      state.entries.delete(key);
      state.totalBytes = Math.max(0, state.totalBytes - record.byteSize);
      purgedCount += 1;
      mutated = true;
      continue;
    }

    if (record.kind === 'article' && matchesArticleItem(record.value, normalizedSlug, normalizedId)) {
      state.entries.delete(key);
      state.totalBytes = Math.max(0, state.totalBytes - record.byteSize);
      purgedCount += 1;
      mutated = true;
      continue;
    }

    if (!record.value || typeof record.value !== 'object') {
      continue;
    }

    let recordValueChanged = false;
    let nextValue: unknown = record.value;

    if (record.kind === 'catalog') {
      const cat = record.value as Record<string, unknown>;
      const updatedCat = { ...cat };
      for (const feedKey of ['breakingPosts', 'trendingPosts', 'latestPosts']) {
        const feed = cat[feedKey];
        if (Array.isArray(feed)) {
          const { next, changed } = filterArrayByArticle(
            feed,
            normalizedSlug,
            normalizedId
          );
          if (changed) {
            updatedCat[feedKey] = next;
            recordValueChanged = true;
          }
        }
      }
      if (recordValueChanged) {
        nextValue = updatedCat;
      }
    } else if (record.kind === 'homepage') {
      const hp = record.value as Record<string, unknown>;
      const updatedHp = { ...hp };
      for (const feedKey of ['featured', 'breaking', 'trending', 'editorsPick', 'latest']) {
        const feed = hp[feedKey];
        if (Array.isArray(feed)) {
          const { next, changed } = filterArrayByArticle(
            feed,
            normalizedSlug,
            normalizedId
          );
          if (changed) {
            updatedHp[feedKey] = next;
            recordValueChanged = true;
          }
        }
      }
      if (hp.byCategory && typeof hp.byCategory === 'object' && !Array.isArray(hp.byCategory)) {
        const nextByCat = { ...(hp.byCategory as Record<string, unknown>) };
        for (const [catSlug, items] of Object.entries(nextByCat)) {
          if (Array.isArray(items)) {
            const { next, changed } = filterArrayByArticle(
              items,
              normalizedSlug,
              normalizedId
            );
            if (changed) {
              nextByCat[catSlug] = next;
              recordValueChanged = true;
            }
          }
        }
        if (recordValueChanged) {
          updatedHp.byCategory = nextByCat;
        }
      }
      if (recordValueChanged) {
        nextValue = updatedHp;
      }
    } else if (
      record.kind === 'posts-list' ||
      record.kind === 'author-posts' ||
      record.kind === 'flagged' ||
      record.kind === 'related'
    ) {
      if (Array.isArray(record.value)) {
        const { next, changed } = filterArrayByArticle(
          record.value,
          normalizedSlug,
          normalizedId
        );
        if (changed) {
          nextValue = next;
          recordValueChanged = true;
        }
      } else {
        const paginated = record.value as Record<string, unknown>;
        if (Array.isArray(paginated.items)) {
          const { next, changed } = filterArrayByArticle(
            paginated.items,
            normalizedSlug,
            normalizedId
          );
          if (changed) {
            nextValue = {
              ...paginated,
              items: next,
            };
            recordValueChanged = true;
          }
        }
      }
    } else if (record.kind === 'sitemap' && Array.isArray(record.value)) {
      const { next, changed } = filterArrayByArticle(
        record.value,
        normalizedSlug,
        normalizedId
      );
      if (changed) {
        nextValue = next;
        recordValueChanged = true;
      }
    } else if (record.kind === 'slug-index' && normalizedSlug) {
      const slugPayload = record.value as { slugs?: unknown };
      if (Array.isArray(slugPayload.slugs)) {
        const filtered = slugPayload.slugs.filter(
          (entry) =>
            typeof entry === 'string' &&
            entry.trim().toLowerCase() !== normalizedSlug
        );
        if (filtered.length !== slugPayload.slugs.length) {
          nextValue = {
            ...slugPayload,
            slugs: filtered,
          };
          recordValueChanged = true;
        }
      }
    }

    if (recordValueChanged) {
      const updatedRecord: StaleStoreRecord<unknown> = {
        ...record,
        value: nextValue,
        updatedAt: Date.now(),
        byteSize: 0,
      };
      updatedRecord.byteSize = measureRecordBytes(key, updatedRecord);
      state.totalBytes = Math.max(0, state.totalBytes - record.byteSize);
      state.entries.set(key, updatedRecord);
      state.totalBytes += updatedRecord.byteSize;
      purgedCount += 1;
      mutated = true;
    }
  }

  if (mutated) {
    flushStaleStoreToDisk();
  }

  return purgedCount;
}

/**
 * All origin failures that MUST route to the stale-first fallback path rather
 * than bubbling to GlobalErrorBoundary when cached content exists:
 * - RateLimitedError (429 / cooldown)
 * - WordPressQueueTimeoutError (queueWait timeout at low RPS)
 * - WordPressCircuitOpenError (circuit open)
 * - WordPressTimeoutError (upstream abort/network failure)
 * - WordPressHttpError with HTTP >= 500
 */
export function isRecoverableOriginFailure(err: unknown): boolean {
  if (
    err instanceof RateLimitedError ||
    err instanceof WordPressQueueTimeoutError ||
    err instanceof WordPressCircuitOpenError ||
    err instanceof WordPressTimeoutError
  ) {
    return true;
  }
  if (err instanceof WordPressHttpError) {
    return err.status >= 500;
  }
  return false;
}

export interface FetchFreshExtraOptions {
  allowBackgroundWhenBusy?: boolean;
}

function scheduleBackgroundRefresh<T>(
  options: {
    key: string;
    kind: StaleEntryKind;
    slug?: string;
    objectId?: number;
    staleAgeMs: number;
    fetchFresh: (
      priority: WpRequestPriority,
      extra?: FetchFreshExtraOptions
    ) => Promise<T>;
    serialize?: (value: T) => unknown;
    isEmptyAuthoritative?: (value: T) => boolean;
  },
  state: StaleStoreState
): void {
  const cfg = getRuntimeConfig(state);
  const avail = getWpOriginAvailability();
  if (avail.isDegraded || avail.circuitState !== 'CLOSED') {
    return;
  }

  const isAgedBeyondRefreshThreshold = options.staleAgeMs > cfg.refreshAfterMs;
  const now = cfg.nowFn();

  if (isAgedBeyondRefreshThreshold) {
    // Allow at most 1 paced background refresh every 5s globally even if visitors are active,
    // so aged stale entries (>10 min) never starve indefinitely under steady traffic.
    if (now - state.lastGlobalBgRefreshAt < cfg.bgRefreshMinIntervalMs) {
      return;
    }
  } else if (!avail.canRunBackgroundRefresh) {
    return;
  }

  if (state.inFlightBackgroundRefreshes.has(options.key)) {
    return;
  }

  if (isAgedBeyondRefreshThreshold) {
    state.lastGlobalBgRefreshAt = now;
  }

  const refreshPromise = (async () => {
    try {
      const fresh = await options.fetchFresh('background', {
        allowBackgroundWhenBusy: isAgedBeyondRefreshThreshold,
      });
      if (options.isEmptyAuthoritative?.(fresh)) {
        if (options.slug || options.objectId !== undefined) {
          purgeArticleFromStaleStore(options.slug, options.objectId);
        } else {
          deleteStaleEntry(options.key);
        }
        return;
      }
      const serialized = options.serialize ? options.serialize(fresh) : fresh;
      setStaleEntry(options.key, serialized, {
        kind: options.kind,
        slug: options.slug,
        objectId: options.objectId,
      });
    } catch {
      // Background refreshes must never fail a visitor request or emit unhandled rejections.
    } finally {
      state.inFlightBackgroundRefreshes.delete(options.key);
    }
  })();

  state.inFlightBackgroundRefreshes.set(options.key, refreshPromise);
}

export interface StaleFirstOptions<T> {
  key: string;
  endpoint: string;
  kind?: StaleEntryKind;
  slug?: string;
  objectId?: number;
  allowBackgroundRefresh?: boolean;
  serialize?: (value: T) => unknown;
  deserialize?: (raw: unknown) => T;
  isEmptyAuthoritative?: (value: T) => boolean;
  fetchFresh: (
    priority: WpRequestPriority,
    extra?: FetchFreshExtraOptions
  ) => Promise<T>;
}

/**
 * Stale-first wrapper for WordPress read paths.
 * - On healthy upstream response: stores LKG value and returns it immediately.
 * - On recoverable failure (`RateLimitedError`, `WordPressQueueTimeoutError`,
 *   `WordPressCircuitOpenError`, `WordPressTimeoutError`, or `5xx`):
 *   immediately returns the LKG value if present and within `WP_STALE_MAX_AGE_MS`
 *   (default 24h), NEVER waiting out `Retry-After`.
 * - Logs a warning whenever stale older than `WP_STALE_REFRESH_AFTER_MS` (default 10m)
 *   is served and triggers at most 1 paced background refresh per 5s globally if circuit is CLOSED.
 * - If no stale entry exists (or it expired past `WP_STALE_MAX_AGE_MS`): throws typed
 *   `WordPressServiceUnavailableError` carrying safe `retryAfterSeconds`.
 */
export async function executeStaleFirst<T>(
  options: StaleFirstOptions<T>
): Promise<T> {
  const state = ensureLoaded();
  const cfg = getRuntimeConfig(state);
  const kind = options.kind ?? 'other';

  try {
    const fresh = await options.fetchFresh('visitor');
    if (options.isEmptyAuthoritative?.(fresh)) {
      if (options.slug || options.objectId !== undefined) {
        purgeArticleFromStaleStore(options.slug, options.objectId);
      } else {
        deleteStaleEntry(options.key);
      }
      return fresh;
    }

    const serialized = options.serialize ? options.serialize(fresh) : fresh;
    setStaleEntry(options.key, serialized, {
      kind,
      slug: options.slug,
      objectId: options.objectId,
    });
    return fresh;
  } catch (err) {
    if (!isRecoverableOriginFailure(err)) {
      throw err;
    }

    const stale = getStaleEntry<unknown>(options.key);
    if (stale) {
      const ageMs = Math.max(0, cfg.nowFn() - stale.updatedAt);
      if (ageMs > cfg.refreshAfterMs) {
        console.warn(
          `[wp-stale-store] Serving stale entry "${options.key}" (age=${Math.round(
            ageMs / 1000
          )}s > refreshAfter=${Math.round(cfg.refreshAfterMs / 1000)}s)`
        );
      }

      if (options.allowBackgroundRefresh !== false) {
        scheduleBackgroundRefresh(
          {
            key: options.key,
            kind,
            slug: options.slug,
            objectId: options.objectId,
            staleAgeMs: ageMs,
            fetchFresh: options.fetchFresh,
            serialize: options.serialize,
            isEmptyAuthoritative: options.isEmptyAuthoritative,
          },
          state
        );
      }

      return options.deserialize
        ? options.deserialize(stale.value)
        : (stale.value as T);
    }

    const retryAfterSeconds = extractRetryAfterSecondsFromError(err);
    throw new WordPressServiceUnavailableError(
      options.endpoint,
      retryAfterSeconds,
      `WordPress origin unavailable for ${options.endpoint}; retry in ${retryAfterSeconds}s`,
      err
    );
  }
}

function isRecordFreshEnough(
  state: StaleStoreState,
  key: string,
  maxAgeMs: number,
  nowMsValue: number
): boolean {
  const record = state.entries.get(key);
  if (!record) return false;
  return nowMsValue - record.updatedAt <= maxAgeMs;
}

export function hasStaleEntry(key: string): boolean {
  const state = ensureLoaded();
  const cfg = getRuntimeConfig(state);
  return isRecordFreshEnough(state, key, cfg.maxAgeMs, cfg.nowFn());
}

/**
 * Used by proxy/route short-circuits when the origin circuit/cooldown is open:
 * checks whether we have enough non-expired LKG state to render the requested route without
 * hitting WordPress cold.
 */
export function hasStaleFallbackForPath(pathname: string): boolean {
  const state = ensureLoaded();
  const cfg = getRuntimeConfig(state);
  const now = cfg.nowFn();
  const hasValid = (k: string) => isRecordFreshEnough(state, k, cfg.maxAgeMs, now);
  const normalized = pathname.trim().toLowerCase() || '/';

  if (normalized === '/' || normalized === '') {
    return hasValid('catalog') || hasValid('homepage:bootstrap');
  }

  if (normalized === '/sitemap.xml') {
    return hasValid('sitemap:entries');
  }

  if (normalized.startsWith('/sections/')) {
    return hasValid('catalog');
  }

  if (normalized.startsWith('/author/')) {
    const slug = normalized.slice('/author/'.length).split('/')[0];
    return Boolean(
      slug &&
        (hasValid('catalog') ||
          Array.from(state.entries.keys()).some(
            (k) => k.startsWith(`author-posts:${slug}:`) && hasValid(k)
          ))
    );
  }

  if (normalized.startsWith('/tag/')) {
    const slug = normalized.slice('/tag/'.length).split('/')[0];
    return Boolean(slug && (hasValid(`tag:${slug}`) || hasValid('tags:all')));
  }

  const singleMatch = /^\/([a-z0-9-]+)\/?$/i.exec(normalized);
  if (singleMatch) {
    const slug = singleMatch[1].toLowerCase();
    return hasValid(`article:${slug}`) || hasValid(`page:${slug}`);
  }

  return hasValid('catalog');
}

export function getStaleStoreStatsForTests(): {
  entriesCount: number;
  totalBytes: number;
  storePath: string;
  diskEnabled: boolean;
  lastLoadWarning: string | null;
  pendingBackgroundRefreshes: number;
  lastGlobalBgRefreshAt: number;
} {
  const state = ensureLoaded();
  const cfg = getRuntimeConfig(state);
  return {
    entriesCount: state.entries.size,
    totalBytes: state.totalBytes,
    storePath: cfg.storePath,
    diskEnabled: !cfg.disableDisk && Boolean(cfg.storePath),
    lastLoadWarning: state.lastLoadWarning,
    pendingBackgroundRefreshes: state.inFlightBackgroundRefreshes.size,
    lastGlobalBgRefreshAt: state.lastGlobalBgRefreshAt,
  };
}

export function resetStaleStoreForTests(options?: {
  storePath?: string;
  disableDisk?: boolean;
  maxEntries?: number;
  maxBytes?: number;
  debounceMs?: number;
  maxAgeMs?: number;
  refreshAfterMs?: number;
  bgRefreshMinIntervalMs?: number;
  nowFn?: () => number;
  clear?: boolean;
  removeFile?: boolean;
}): void {
  const state = getState();
  if (state.writeTimer) {
    clearTimeout(state.writeTimer);
    state.writeTimer = null;
  }

  let previousPath = '';
  if (options?.removeFile && !options.storePath) {
    try {
      previousPath = getRuntimeConfig(state).storePath;
    } catch {
      previousPath = '';
    }
  }

  state.diskRuntimeDisabled = false;
  state.criticalLoggedOnce = false;

  if (options === undefined) {
    state.configOverride = null;
    state.loaded = false;
    state.entries.clear();
    state.totalBytes = 0;
    state.lastLoadWarning = null;
    state.lastGlobalBgRefreshAt = 0;
    state.inFlightBackgroundRefreshes.clear();
    return;
  }

  state.configOverride = {
    ...(options.storePath !== undefined ? { storePath: options.storePath } : {}),
    ...(options.disableDisk !== undefined
      ? { disableDisk: options.disableDisk }
      : {}),
    ...(options.maxEntries !== undefined
      ? { maxEntries: options.maxEntries }
      : {}),
    ...(options.maxBytes !== undefined ? { maxBytes: options.maxBytes } : {}),
    ...(options.debounceMs !== undefined
      ? { debounceMs: options.debounceMs }
      : {}),
    ...(options.maxAgeMs !== undefined ? { maxAgeMs: options.maxAgeMs } : {}),
    ...(options.refreshAfterMs !== undefined
      ? { refreshAfterMs: options.refreshAfterMs }
      : {}),
    ...(options.bgRefreshMinIntervalMs !== undefined
      ? { bgRefreshMinIntervalMs: options.bgRefreshMinIntervalMs }
      : {}),
    ...(options.nowFn !== undefined ? { nowFn: options.nowFn } : {}),
  };

  if (options.removeFile) {
    const target = options.storePath ?? previousPath;
    try {
      if (target && fs.existsSync(target)) {
        fs.unlinkSync(target);
      }
    } catch {
      // Ignore cleanup failures in test reset.
    }
  }

  if (options.clear !== false) {
    state.entries.clear();
    state.totalBytes = 0;
    state.lastLoadWarning = null;
    state.lastGlobalBgRefreshAt = 0;
    state.inFlightBackgroundRefreshes.clear();
  }

  state.loaded = false;
}
