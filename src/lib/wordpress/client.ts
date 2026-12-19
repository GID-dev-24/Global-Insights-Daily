import 'server-only';

import {
  boundPageNumber,
  boundPageSize,
  DEFAULT_PAGE_SIZE,
} from '@/lib/wordpress/cache';
import {
  MAX_PROXY_IMAGE_BYTES,
  hasValidImageSignature,
  normalizeUpstreamImageMime,
  validateUploadPathSegments,
} from '@/lib/wordpress/media-proxy';
import {
  RateLimitedError,
  WordPressCircuitOpenError,
  WordPressConfigError,
  WordPressHttpError,
  WordPressQueueTimeoutError,
  WordPressServiceUnavailableError,
  WordPressTimeoutError,
  type PaginatedResult,
  type PaginationMeta,
} from '@/lib/wordpress/types';

export type WpRequestPriority = 'visitor' | 'background';

/**
 * Single-Node-Process Architecture Note:
 * All WordPress client protections in this module (in-flight GET dedupe,
 * concurrency semaphore, WP_MAX_RPS smooth pacer, global per-origin cooldownUntil,
 * and circuit breaker state) live in-memory inside ONE Node.js process
 * matching the current single-instance Hostinger deployment.
 * Multi-instance/serverless deployments would require shared external coordination.
 */

const DEFAULT_TIMEOUT_MS = 12_000;
const MAX_GET_RETRIES = 2;
const RETRY_BASE_DELAYS_MS = [1_000, 4_000] as const;
const RETRYABLE_HTTP_STATUSES = new Set([500, 502, 503, 504]);

const DEFAULT_MAX_CONCURRENT = 3;
const DEFAULT_MAX_RPS = 4;
/**
 * Default bucket capacity is 1: enforces >= 1000 / WP_MAX_RPS ms between request STARTS
 * with zero uncontrolled initial burst (so no 1s window exceeds WP_MAX_RPS, even at t=0).
 * Explicitly setting WP_BUCKET_CAPACITY > 1 (bounded 1..10) permits up to that many
 * idle-accumulated burst dispatches before pacing at 1000 / WP_MAX_RPS ms.
 */
const DEFAULT_BUCKET_CAPACITY = 1;
const MAX_BUCKET_CAPACITY = 10;
const DEFAULT_MAX_QUEUE_WAIT_MS = 4_000;
const DEFAULT_COOLDOWN_MS = 10_000;
const DEFAULT_COOLDOWN_MAX_MS = 60_000;
const DEFAULT_CIRCUIT_FAILURE_THRESHOLD = 5;
const DEFAULT_CIRCUIT_OPEN_MS = 30_000;

export type CircuitBreakerState = 'CLOSED' | 'OPEN' | 'HALF_OPEN';

interface ClientConfig {
  maxConcurrent: number;
  maxRps: number;
  bucketCapacity: number;
  maxQueueWaitMs: number;
  cooldownDefaultMs: number;
  cooldownMaxMs: number;
  circuitFailureThreshold: number;
  circuitOpenMs: number;
  retryBaseDelaysMs: readonly number[];
}

function readIntEnv(name: string, fallback: number, min: number, max: number): number {
  const raw = process.env[name];
  if (!raw || !raw.trim()) return fallback;
  const parsed = Number.parseInt(raw.trim(), 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.max(min, Math.min(max, parsed));
}

function readFloatEnv(name: string, fallback: number, min: number, max: number): number {
  const raw = process.env[name];
  if (!raw || !raw.trim()) return fallback;
  const parsed = Number.parseFloat(raw.trim());
  if (!Number.isFinite(parsed)) return fallback;
  return Math.max(min, Math.min(max, parsed));
}

function getClientConfig(): ClientConfig {
  if (testOverrides.config) {
    return testOverrides.config;
  }
  const cooldownDefaultMs = readIntEnv('WP_COOLDOWN_DEFAULT_MS', DEFAULT_COOLDOWN_MS, 1_000, 60_000);
  const cooldownMaxMs = Math.max(
    cooldownDefaultMs,
    readIntEnv('WP_COOLDOWN_MAX_MS', DEFAULT_COOLDOWN_MAX_MS, 1_000, 300_000),
  );
  return {
    maxConcurrent: readIntEnv('WP_MAX_CONCURRENT', DEFAULT_MAX_CONCURRENT, 1, 20),
    maxRps: readFloatEnv('WP_MAX_RPS', DEFAULT_MAX_RPS, 0.5, 50),
    bucketCapacity: readIntEnv('WP_BUCKET_CAPACITY', DEFAULT_BUCKET_CAPACITY, 1, MAX_BUCKET_CAPACITY),
    maxQueueWaitMs: readIntEnv('WP_MAX_QUEUE_WAIT_MS', DEFAULT_MAX_QUEUE_WAIT_MS, 50, 30_000),
    cooldownDefaultMs,
    cooldownMaxMs,
    circuitFailureThreshold: readIntEnv(
      'WP_CIRCUIT_FAILURE_THRESHOLD',
      DEFAULT_CIRCUIT_FAILURE_THRESHOLD,
      1,
      50,
    ),
    circuitOpenMs: readIntEnv('WP_CIRCUIT_OPEN_MS', DEFAULT_CIRCUIT_OPEN_MS, 500, 300_000),
    retryBaseDelaysMs: RETRY_BASE_DELAYS_MS,
  };
}

interface TestOverrides {
  config?: ClientConfig;
  nowMs?: () => number;
  randomFn?: () => number;
  sleepFn?: (ms: number) => Promise<void>;
  fetchFn?: typeof fetch;
  onRateLimitLog?: (payload: WpRateLimitLogEntry) => void;
}

const testOverrides: TestOverrides = {};

function nowMs(): number {
  return testOverrides.nowMs ? testOverrides.nowMs() : Date.now();
}

function randomUnit(): number {
  return testOverrides.randomFn ? testOverrides.randomFn() : Math.random();
}

function sleepMs(ms: number): Promise<void> {
  if (ms <= 0) return Promise.resolve();
  if (testOverrides.sleepFn) return testOverrides.sleepFn(ms);
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getFetchImpl(): typeof fetch {
  return testOverrides.fetchFn ?? fetch;
}

// Shared per-origin state (single Node process)
let activeWpRequests = 0;
interface ConcurrencyWaiter {
  priority: WpRequestPriority;
  grant: () => void;
  cancel: () => void;
}
const wpRequestWaitQueue: ConcurrencyWaiter[] = [];
const inFlightPublicGets = new Map<
  string,
  Promise<{ data: unknown; headerEntries: Array<[string, string]> }>
>();

// Rate limiter / pacer state (FIFO mutex using actual dispatch timestamps)
let pacerBusy = false;
const pacerWaitQueue: ConcurrencyWaiter[] = [];
let pacerLastDispatchAt = Number.NEGATIVE_INFINITY;
let pacerLastRefillAt = 0;
let pacerTokens = Number.POSITIVE_INFINITY;
let pacerInitialized = false;
let pacerInitializedBucketCap = 0;
const pacerActualDispatches: number[] = [];

// Cooldown & circuit breaker state
let cooldownUntil = 0;
let circuitState: CircuitBreakerState = 'CLOSED';
let circuitConsecutiveFailures = 0;
let circuitOpenUntil = 0;
let halfOpenProbeInFlight = false;

export interface WpRateLimitLogEntry {
  timestamp: string;
  status: 429;
  url: string;
  retryAfter: string | null;
  server: string | null;
  xHcdnHeaders: Record<string, string>;
  bodyPreview: string;
}

export function parseRetryAfterMs(
  headerValue: string | null | undefined,
  currentNowMs = Date.now(),
  defaultMs = DEFAULT_COOLDOWN_MS,
  maxMs = DEFAULT_COOLDOWN_MAX_MS,
): number {
  if (!headerValue || !headerValue.trim()) {
    return Math.min(maxMs, defaultMs);
  }

  const trimmed = headerValue.trim();
  if (/^\d+(?:\.\d+)?$/.test(trimmed)) {
    const seconds = Number.parseFloat(trimmed);
    if (!Number.isFinite(seconds) || seconds <= 0) {
      return Math.min(maxMs, defaultMs);
    }
    return Math.min(maxMs, Math.max(1, Math.ceil(seconds * 1_000)));
  }

  const parsedDateMs = Date.parse(trimmed);
  if (!Number.isNaN(parsedDateMs)) {
    const deltaMs = parsedDateMs - currentNowMs;
    if (deltaMs <= 0) {
      return Math.min(maxMs, defaultMs);
    }
    return Math.min(maxMs, deltaMs);
  }

  return Math.min(maxMs, defaultMs);
}

function sanitizeUrlForLog(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    parsed.username = '';
    parsed.password = '';
    return parsed.toString();
  } catch {
    return rawUrl;
  }
}

function logRateLimitOnce(url: string, headers: Headers, bodyText: string): void {
  const xHcdnHeaders: Record<string, string> = {};
  for (const [key, value] of headers.entries()) {
    if (key.toLowerCase().startsWith('x-hcdn-')) {
      xHcdnHeaders[key.toLowerCase()] = value;
    }
  }

  const entry: WpRateLimitLogEntry = {
    timestamp: new Date(nowMs()).toISOString(),
    status: 429,
    url: sanitizeUrlForLog(url),
    retryAfter: headers.get('retry-after'),
    server: headers.get('server'),
    xHcdnHeaders,
    bodyPreview: bodyText.slice(0, 300),
  };

  if (testOverrides.onRateLimitLog) {
    testOverrides.onRateLimitLog(entry);
  } else {
    console.warn('[WP-API 429]', JSON.stringify(entry));
  }
}

function assertNotInCooldownOrOpenCircuit(
  endpointLabel: string,
  config: ClientConfig,
): { isHalfOpenProbe: boolean } {
  const t = nowMs();

  if (circuitState === 'OPEN') {
    if (t < circuitOpenUntil) {
      const remaining = circuitOpenUntil - t;
      throw new WordPressCircuitOpenError(
        endpointLabel,
        remaining,
        circuitOpenUntil,
        `WordPress circuit breaker is OPEN for ${remaining}ms (${endpointLabel}).`,
      );
    }
    circuitState = 'HALF_OPEN';
    halfOpenProbeInFlight = false;
  }

  let isHalfOpenProbe = false;
  if (circuitState === 'HALF_OPEN') {
    if (halfOpenProbeInFlight) {
      throw new WordPressCircuitOpenError(
        endpointLabel,
        config.circuitOpenMs,
        t + config.circuitOpenMs,
        `WordPress circuit breaker HALF_OPEN probe already in flight (${endpointLabel}).`,
      );
    }
    halfOpenProbeInFlight = true;
    isHalfOpenProbe = true;
  }

  if (t < cooldownUntil) {
    if (isHalfOpenProbe) {
      halfOpenProbeInFlight = false;
    }
    const remaining = cooldownUntil - t;
    throw new RateLimitedError({
      endpoint: endpointLabel,
      message: `WordPress origin in 429 cooldown for ${remaining}ms (${endpointLabel}).`,
      retryAfterMs: remaining,
      cooldownUntil,
      fromCooldown: true,
    });
  }

  return { isHalfOpenProbe };
}

function recordCircuitSuccess(isHalfOpenProbe: boolean): void {
  if (isHalfOpenProbe || circuitState === 'HALF_OPEN') {
    circuitState = 'CLOSED';
    halfOpenProbeInFlight = false;
  }
  circuitConsecutiveFailures = 0;
}

function recordCircuitFailure(isHalfOpenProbe: boolean, config: ClientConfig): void {
  const t = nowMs();
  if (isHalfOpenProbe || circuitState === 'HALF_OPEN') {
    halfOpenProbeInFlight = false;
    circuitState = 'OPEN';
    circuitOpenUntil = t + config.circuitOpenMs;
    circuitConsecutiveFailures = config.circuitFailureThreshold;
    return;
  }

  circuitConsecutiveFailures += 1;
  if (circuitConsecutiveFailures >= config.circuitFailureThreshold) {
    circuitState = 'OPEN';
    circuitOpenUntil = t + config.circuitOpenMs;
  }
}

function releaseHalfOpenIfNeeded(isHalfOpenProbe: boolean): void {
  if (isHalfOpenProbe) {
    halfOpenProbeInFlight = false;
  }
}

function hasQueuedVisitorWaiters(): boolean {
  return (
    wpRequestWaitQueue.some((w) => w.priority === 'visitor') ||
    pacerWaitQueue.some((w) => w.priority === 'visitor')
  );
}

function isOriginQueueBusyForBackground(): boolean {
  return (
    activeWpRequests > 0 ||
    pacerBusy ||
    wpRequestWaitQueue.length > 0 ||
    pacerWaitQueue.length > 0
  );
}

function enqueueByPriority(
  queue: ConcurrencyWaiter[],
  waiter: ConcurrencyWaiter,
): void {
  if (waiter.priority === 'visitor') {
    const firstBgIdx = queue.findIndex((w) => w.priority === 'background');
    if (firstBgIdx === -1) {
      queue.push(waiter);
    } else {
      queue.splice(firstBgIdx, 0, waiter);
    }
    return;
  }
  queue.push(waiter);
}

async function acquireConcurrencySlot(
  endpointLabel: string,
  deadlineMs: number,
  priority: WpRequestPriority,
  config: ClientConfig,
  allowBackgroundWhenBusy = false,
): Promise<void> {
  if (priority === 'background' && !allowBackgroundWhenBusy && isOriginQueueBusyForBackground()) {
    throw new WordPressQueueTimeoutError(
      endpointLabel,
      0,
      `Skipped background WordPress request because origin queue is busy (${endpointLabel}).`,
    );
  }

  if (activeWpRequests < config.maxConcurrent) {
    activeWpRequests += 1;
    return;
  }

  const remainingMs = deadlineMs - nowMs();
  if (remainingMs <= 0) {
    throw new WordPressQueueTimeoutError(
      endpointLabel,
      config.maxQueueWaitMs,
      `WordPress concurrency queue wait timeout (${config.maxQueueWaitMs}ms) exceeded for ${endpointLabel}.`,
    );
  }

  const startedWaitAt = nowMs();
  await new Promise<void>((resolve, reject) => {
    let settled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const waiter: ConcurrencyWaiter = {
      priority,
      grant: () => {
        if (settled) return;
        settled = true;
        if (timer) clearTimeout(timer);
        activeWpRequests += 1;
        resolve();
      },
      cancel: () => {
        if (settled) return;
        settled = true;
        if (timer) clearTimeout(timer);
        const idx = wpRequestWaitQueue.indexOf(waiter);
        if (idx !== -1) wpRequestWaitQueue.splice(idx, 1);
        const waited = Math.max(0, nowMs() - startedWaitAt);
        reject(
          new WordPressQueueTimeoutError(
            endpointLabel,
            waited,
            `WordPress concurrency queue wait timeout after ${waited}ms for ${endpointLabel}.`,
          ),
        );
      },
    };

    enqueueByPriority(wpRequestWaitQueue, waiter);
    timer = setTimeout(() => waiter.cancel(), Math.max(1, remainingMs));
  });
}

function releaseConcurrencySlot(): void {
  activeWpRequests = Math.max(0, activeWpRequests - 1);
  // Drain visitors first; cancel queued background work if visitors are waiting
  const next = wpRequestWaitQueue.shift();
  if (next) {
    next.grant();
  }
}

async function acquirePacerMutex(
  endpointLabel: string,
  deadlineMs: number,
  priority: WpRequestPriority,
  config: ClientConfig,
  allowBackgroundWhenBusy = false,
): Promise<void> {
  if (priority === 'background' && !allowBackgroundWhenBusy && (pacerBusy || hasQueuedVisitorWaiters())) {
    throw new WordPressQueueTimeoutError(
      endpointLabel,
      0,
      `Skipped background WordPress request in pacer queue because visitor work is active (${endpointLabel}).`,
    );
  }

  if (!pacerBusy) {
    pacerBusy = true;
    return;
  }

  const remainingMs = deadlineMs - nowMs();
  if (remainingMs <= 0) {
    throw new WordPressQueueTimeoutError(
      endpointLabel,
      config.maxQueueWaitMs,
      `WordPress rate-limiter queue wait exceeded (${config.maxQueueWaitMs}ms) for ${endpointLabel}.`,
    );
  }

  const startedWaitAt = nowMs();
  await new Promise<void>((resolve, reject) => {
    let settled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const waiter: ConcurrencyWaiter = {
      priority,
      grant: () => {
        if (settled) return;
        settled = true;
        if (timer) clearTimeout(timer);
        pacerBusy = true;
        resolve();
      },
      cancel: () => {
        if (settled) return;
        settled = true;
        if (timer) clearTimeout(timer);
        const idx = pacerWaitQueue.indexOf(waiter);
        if (idx !== -1) pacerWaitQueue.splice(idx, 1);
        const waited = Math.max(0, nowMs() - startedWaitAt);
        reject(
          new WordPressQueueTimeoutError(
            endpointLabel,
            waited,
            `WordPress rate-limiter queue wait exceeded after ${waited}ms for ${endpointLabel}.`,
          ),
        );
      },
    };

    enqueueByPriority(pacerWaitQueue, waiter);
    timer = setTimeout(() => waiter.cancel(), Math.max(1, remainingMs));
  });
}

function releasePacerMutex(): void {
  const next = pacerWaitQueue.shift();
  if (next) {
    next.grant();
  } else {
    pacerBusy = false;
  }
}

/**
 * Serialized dispatch pacer enforcing WP_MAX_RPS and WP_BUCKET_CAPACITY using actual
 * dispatch timestamps. Guarantees no 1-second window exceeds WP_MAX_RPS when
 * WP_BUCKET_CAPACITY=1, and fails fast if queue wait exceeds `deadlineMs`.
 */
async function waitForSmoothPaceSlot(
  endpointLabel: string,
  deadlineMs: number,
  priority: WpRequestPriority,
  config: ClientConfig,
  allowBackgroundWhenBusy = false,
): Promise<void> {
  const minIntervalMs = 1_000 / config.maxRps;
  const maxPerSec = Math.max(1, Math.floor(config.maxRps));

  await acquirePacerMutex(endpointLabel, deadlineMs, priority, config, allowBackgroundWhenBusy);

  try {
    // Check if origin entered cooldown or circuit open while waiting for pacer lock
    const afterLockNow = nowMs();
    if (afterLockNow < cooldownUntil) {
      throw new RateLimitedError({
        endpoint: endpointLabel,
        message: `WordPress origin entered 429 cooldown while paced (${endpointLabel}).`,
        retryAfterMs: cooldownUntil - afterLockNow,
        cooldownUntil,
        fromCooldown: true,
      });
    }
    if (circuitState === 'OPEN' && afterLockNow < circuitOpenUntil) {
      throw new WordPressCircuitOpenError(
        endpointLabel,
        circuitOpenUntil - afterLockNow,
        circuitOpenUntil,
        `WordPress circuit breaker opened while paced (${endpointLabel}).`,
      );
    }

    if (!pacerInitialized || pacerInitializedBucketCap !== config.bucketCapacity) {
      pacerInitialized = true;
      pacerInitializedBucketCap = config.bucketCapacity;
      pacerTokens = config.bucketCapacity;
      pacerLastRefillAt = afterLockNow;
      pacerLastDispatchAt = Number.NEGATIVE_INFINITY;
      pacerActualDispatches.length = 0;
    }

    while (true) {
      const current = nowMs();
      if (current < cooldownUntil) {
        throw new RateLimitedError({
          endpoint: endpointLabel,
          message: `WordPress origin entered 429 cooldown while paced (${endpointLabel}).`,
          retryAfterMs: cooldownUntil - current,
          cooldownUntil,
          fromCooldown: true,
        });
      }
      if (circuitState === 'OPEN' && current < circuitOpenUntil) {
        throw new WordPressCircuitOpenError(
          endpointLabel,
          circuitOpenUntil - current,
          circuitOpenUntil,
          `WordPress circuit breaker opened while paced (${endpointLabel}).`,
        );
      }

      let waitNeededMs = 0;
      if (config.bucketCapacity === 1) {
        if (Number.isFinite(pacerLastDispatchAt)) {
          waitNeededMs = Math.max(waitNeededMs, pacerLastDispatchAt + minIntervalMs - current);
        }
        const windowSpanMs = 1_050;
        const windowFloor = current - windowSpanMs;
        while (pacerActualDispatches.length > 0 && pacerActualDispatches[0] <= windowFloor) {
          pacerActualDispatches.shift();
        }
        if (pacerActualDispatches.length >= maxPerSec) {
          waitNeededMs = Math.max(waitNeededMs, pacerActualDispatches[0] + windowSpanMs - current + 1);
        }
      } else {
        const elapsed = Math.max(0, current - pacerLastRefillAt);
        pacerTokens = Math.min(config.bucketCapacity, pacerTokens + (elapsed * config.maxRps) / 1_000);
        pacerLastRefillAt = current;
        if (pacerTokens < 1) {
          waitNeededMs = ((1 - pacerTokens) * 1_000) / config.maxRps;
        }
      }

      if (priority === 'background' && !allowBackgroundWhenBusy && hasQueuedVisitorWaiters()) {
        throw new WordPressQueueTimeoutError(
          endpointLabel,
          0,
          `Skipped background WordPress request because visitor requests are waiting (${endpointLabel}).`,
        );
      }

      if (waitNeededMs <= 0) {
        if (config.bucketCapacity > 1) {
          pacerTokens = Math.max(0, pacerTokens - 1);
        }
        pacerLastDispatchAt = current;
        pacerActualDispatches.push(current);
        break;
      }

      if (current + waitNeededMs > deadlineMs) {
        throw new WordPressQueueTimeoutError(
          endpointLabel,
          config.maxQueueWaitMs,
          `WordPress rate-limiter queue wait exceeded (${config.maxQueueWaitMs}ms) for ${endpointLabel}.`,
        );
      }

      await sleepMs(Math.ceil(waitNeededMs));
    }
  } finally {
    releasePacerMutex();
  }
}

function isRetryableServerError(err: unknown): boolean {
  if (
    err instanceof RateLimitedError ||
    err instanceof WordPressQueueTimeoutError ||
    err instanceof WordPressCircuitOpenError
  ) {
    return false;
  }
  return err instanceof WordPressHttpError && RETRYABLE_HTTP_STATUSES.has(err.status);
}

function getFullJitterBackoffMs(attempt: number, config: ClientConfig): number {
  const delays = config.retryBaseDelaysMs;
  const base = delays[Math.min(attempt, delays.length - 1)] ?? 4_000;
  return Math.floor(randomUnit() * base);
}

export type WpQueryValue = string | number | boolean | null | undefined | Array<string | number>;

export interface WpPublicRequestOptions {
  searchParams?: Record<string, WpQueryValue>;
  fields?: readonly string[];
  embed?: readonly string[] | boolean;
  timeoutMs?: number;
  caller?: string;
  purpose?: string;
  priority?: WpRequestPriority;
  allowBackgroundWhenBusy?: boolean;
  cacheBust?: boolean | string | number;
}

export interface WpRequestDiagnosticEntry {
  endpoint: string;
  caller: string;
  purpose: string;
  status: number;
  durationMs: number;
  xWpTotal?: string | null;
  recordedAt: string;
}

const DIAGNOSTICS_MAX_ENTRIES = 200;
const wpDiagnosticsBuffer: WpRequestDiagnosticEntry[] = [];

function isDiagnosticsEnabled(): boolean {
  return process.env.NODE_ENV === 'development' || process.env.WP_DIAGNOSTICS === '1';
}

function recordWpDiagnostic(entry: WpRequestDiagnosticEntry): void {
  if (!isDiagnosticsEnabled()) return;
  wpDiagnosticsBuffer.push(entry);
  if (wpDiagnosticsBuffer.length > DIAGNOSTICS_MAX_ENTRIES) {
    wpDiagnosticsBuffer.shift();
  }
  if (process.env.WP_DIAGNOSTICS === '1') {
    console.info(
      `[WP-API] ${entry.status} ${entry.endpoint} (${entry.durationMs}ms) caller=${entry.caller} purpose="${entry.purpose}"`,
    );
  }
}

export function getWpDiagnosticsLog(): WpRequestDiagnosticEntry[] {
  return [...wpDiagnosticsBuffer];
}

export function clearWpDiagnosticsLog(): void {
  wpDiagnosticsBuffer.length = 0;
}

export interface WpPrivateRequestOptions extends WpPublicRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  jsonBody?: unknown;
}

export function validateWordPressBaseUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    throw new WordPressConfigError('WP_BASE_URL is empty.');
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new WordPressConfigError('WP_BASE_URL is not a valid URL.');
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new WordPressConfigError('WP_BASE_URL must use https: or http:.');
  }

  if (parsed.username || parsed.password) {
    throw new WordPressConfigError('WP_BASE_URL must not contain embedded credentials.');
  }

  const normalizedPath = parsed.pathname.replace(/\/+$/, '');
  return `${parsed.origin}${normalizedPath}`;
}

export function getWordPressBaseUrl(): string | null {
  const raw = process.env.WP_BASE_URL;
  if (!raw || !raw.trim()) {
    return null;
  }
  return validateWordPressBaseUrl(raw);
}

export function isWordPressConfigured(): boolean {
  return Boolean(getWordPressBaseUrl());
}

function requireWordPressBaseUrl(): string {
  const base = getWordPressBaseUrl();
  if (!base) {
    throw new WordPressConfigError('WP_BASE_URL environment variable is required.');
  }
  return base;
}

function buildRestUrl(
  baseUrl: string,
  endpoint: string,
  options: WpPublicRequestOptions,
  { allowEditContext }: { allowEditContext: boolean },
): string {
  const normalizedEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  if (!allowEditContext && /(?:^|[?&])context=edit(?:&|$)/i.test(normalizedEndpoint)) {
    throw new WordPressConfigError('Public WordPress client cannot request context=edit.');
  }

  const url = new URL(`${baseUrl}/wp-json${normalizedEndpoint}`);

  if (options.searchParams) {
    for (const [key, value] of Object.entries(options.searchParams)) {
      if (value === undefined || value === null || value === '') continue;

      if (!allowEditContext && key === 'context' && String(value).toLowerCase() === 'edit') {
        throw new WordPressConfigError('Public WordPress client cannot request context=edit.');
      }

      if (key === 'page') {
        url.searchParams.set('page', String(boundPageNumber(value)));
        continue;
      }

      if (key === 'per_page') {
        url.searchParams.set('per_page', String(boundPageSize(value, DEFAULT_PAGE_SIZE)));
        continue;
      }

      if (Array.isArray(value)) {
        if (value.length > 0) {
          url.searchParams.set(key, value.map(String).join(','));
        }
        continue;
      }

      url.searchParams.set(key, String(value));
    }
  }

  if (options.fields && options.fields.length > 0) {
    const fieldSet = new Set(options.fields);
    // WordPress REST requires `_links` in `_fields` when `_embed` is enabled.
    if (options.embed) {
      fieldSet.add('_links');
      fieldSet.add('_embedded');
    }
    url.searchParams.set('_fields', Array.from(fieldSet).join(','));
  }

  if (options.embed === true) {
    url.searchParams.set('_embed', '1');
  } else if (Array.isArray(options.embed) && options.embed.length > 0) {
    url.searchParams.set('_embed', options.embed.join(','));
  }

  return url.toString();
}

function parsePaginationHeaders(
  headers: Headers,
  page: number,
  perPage: number,
  itemCount: number,
): PaginationMeta {
  const rawTotal = Number.parseInt(headers.get('x-wp-total') ?? '', 10);
  const rawTotalPages = Number.parseInt(headers.get('x-wp-totalpages') ?? '', 10);

  const total = Number.isFinite(rawTotal) && rawTotal >= 0 ? rawTotal : itemCount;
  const totalPages =
    Number.isFinite(rawTotalPages) && rawTotalPages >= 0
      ? rawTotalPages
      : total > 0
        ? Math.ceil(total / perPage)
        : 0;

  const hasPreviousPage = page > 1 && totalPages > 0;
  const hasNextPage = page < totalPages;

  return {
    page,
    perPage,
    total,
    totalPages,
    hasPreviousPage,
    hasNextPage,
    previousPage: hasPreviousPage ? Math.min(page - 1, totalPages) : null,
    nextPage: hasNextPage ? page + 1 : null,
  };
}

async function executeFetchOnce<T>(
  url: string,
  endpointLabel: string,
  init: RequestInit,
  timeoutMs: number,
  config: ClientConfig,
  meta?: { caller?: string; purpose?: string },
): Promise<{ data: T; headers: Headers }> {
  const startedAt = nowMs();
  const fetchImpl = getFetchImpl();
  let response: Response;
  try {
    response = await fetchImpl(url, {
      ...init,
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (err) {
    const durationMs = Math.max(0, Math.round(nowMs() - startedAt));
    recordWpDiagnostic({
      endpoint: endpointLabel,
      caller: meta?.caller || 'unknown',
      purpose: meta?.purpose || 'WordPress REST fetch',
      status: 0,
      durationMs,
      recordedAt: new Date(nowMs()).toISOString(),
    });
    const isTimeout =
      err instanceof Error &&
      (err.name === 'TimeoutError' ||
        err.name === 'AbortError' ||
        /timeout|aborted/i.test(err.message));
    if (isTimeout) {
      throw new WordPressTimeoutError(
        endpointLabel,
        `WordPress REST request timed out after ${timeoutMs}ms: ${endpointLabel}`,
      );
    }
    throw new WordPressHttpError(
      502,
      'network_error',
      endpointLabel,
      `WordPress REST request failed for ${endpointLabel}`,
    );
  }

  const rawText = await response.text();
  const durationMs = Math.max(0, Math.round(nowMs() - startedAt));
  recordWpDiagnostic({
    endpoint: endpointLabel,
    caller: meta?.caller || 'unknown',
    purpose: meta?.purpose || 'WordPress REST fetch',
    status: response.status,
    durationMs,
    xWpTotal: response.headers.get('x-wp-total'),
    recordedAt: new Date(nowMs()).toISOString(),
  });

  if (response.status === 429) {
    logRateLimitOnce(url, response.headers, rawText);
    const current = nowMs();
    const retryAfterHeader = response.headers.get('retry-after');
    const retryAfterMs = parseRetryAfterMs(
      retryAfterHeader,
      current,
      config.cooldownDefaultMs,
      config.cooldownMaxMs,
    );
    cooldownUntil = Math.max(cooldownUntil, current + retryAfterMs);
    throw new RateLimitedError({
      endpoint: endpointLabel,
      message: `WordPress REST 429 rate limited on ${endpointLabel} (cooldown ${retryAfterMs}ms)`,
      retryAfterMs,
      cooldownUntil,
      retryAfterHeader,
      fromCooldown: false,
    });
  }

  let parsed: unknown = null;
  if (rawText) {
    try {
      parsed = JSON.parse(rawText);
    } catch {
      parsed = null;
    }
  }

  if (!response.ok) {
    const errObj = (parsed && typeof parsed === 'object' ? parsed : {}) as {
      code?: string;
      message?: string;
    };
    throw new WordPressHttpError(
      response.status,
      typeof errObj.code === 'string' ? errObj.code : null,
      endpointLabel,
      `WordPress REST ${response.status} on ${endpointLabel}`,
    );
  }

  return {
    data: parsed as T,
    headers: response.headers,
  };
}

function shouldTripBreakerForError(err: unknown): boolean {
  if (err instanceof RateLimitedError) return true;
  if (err instanceof WordPressTimeoutError) return true;
  if (err instanceof WordPressHttpError) {
    return err.status >= 500;
  }
  return false;
}

async function runSingleAttemptWithProtection<T>(
  url: string,
  endpointLabel: string,
  init: RequestInit,
  timeoutMs: number,
  config: ClientConfig,
  isHalfOpenProbe: boolean,
  priority: WpRequestPriority,
  allowBackgroundWhenBusy: boolean,
  meta?: { caller?: string; purpose?: string },
): Promise<{ data: T; headers: Headers }> {
  // Fast fail before consuming a concurrency slot if another concurrent call opened circuit/cooldown.
  const preSlotNow = nowMs();
  if (preSlotNow < cooldownUntil) {
    throw new RateLimitedError({
      endpoint: endpointLabel,
      message: `WordPress origin in 429 cooldown (${endpointLabel}).`,
      retryAfterMs: cooldownUntil - preSlotNow,
      cooldownUntil,
      fromCooldown: true,
    });
  }
  if (!isHalfOpenProbe && circuitState === 'OPEN' && preSlotNow < circuitOpenUntil) {
    throw new WordPressCircuitOpenError(
      endpointLabel,
      circuitOpenUntil - preSlotNow,
      circuitOpenUntil,
      `WordPress circuit breaker OPEN (${endpointLabel}).`,
    );
  }

  const deadlineMs = nowMs() + config.maxQueueWaitMs;
  let slotAcquired = false;

  try {
    await acquireConcurrencySlot(
      endpointLabel,
      deadlineMs,
      priority,
      config,
      allowBackgroundWhenBusy,
    );
    slotAcquired = true;

    // Re-check cooldown & breaker if request waited in concurrency queue
    const current = nowMs();
    if (current < cooldownUntil) {
      throw new RateLimitedError({
        endpoint: endpointLabel,
        message: `WordPress origin in 429 cooldown (${endpointLabel}).`,
        retryAfterMs: cooldownUntil - current,
        cooldownUntil,
        fromCooldown: true,
      });
    }
    if (!isHalfOpenProbe && circuitState === 'OPEN' && current < circuitOpenUntil) {
      throw new WordPressCircuitOpenError(
        endpointLabel,
        circuitOpenUntil - current,
        circuitOpenUntil,
        `WordPress circuit breaker OPEN (${endpointLabel}).`,
      );
    }

    await waitForSmoothPaceSlot(
      endpointLabel,
      deadlineMs,
      priority,
      config,
      allowBackgroundWhenBusy,
    );
    return await executeFetchOnce<T>(url, endpointLabel, init, timeoutMs, config, meta);
  } finally {
    if (slotAcquired) {
      releaseConcurrencySlot();
    }
  }
}

async function executeFetch<T>(
  url: string,
  endpointLabel: string,
  init: RequestInit,
  timeoutMs: number,
  meta?: {
    caller?: string;
    purpose?: string;
    retryTransient?: boolean;
    priority?: WpRequestPriority;
    allowBackgroundWhenBusy?: boolean;
  },
): Promise<{ data: T; headers: Headers }> {
  const config = getClientConfig();
  const priority: WpRequestPriority = meta?.priority === 'background' ? 'background' : 'visitor';
  const allowBackgroundWhenBusy = Boolean(meta?.allowBackgroundWhenBusy);
  const { isHalfOpenProbe } = assertNotInCooldownOrOpenCircuit(endpointLabel, config);
  // Half-open probes and background refreshes perform 1 attempt without inline retries.
  const maxRetries = meta?.retryTransient && !isHalfOpenProbe && priority === 'visitor' ? MAX_GET_RETRIES : 0;
  let lastError: unknown;

  try {
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        const result = await runSingleAttemptWithProtection<T>(
          url,
          endpointLabel,
          init,
          timeoutMs,
          config,
          isHalfOpenProbe,
          priority,
          allowBackgroundWhenBusy,
          meta,
        );
        recordCircuitSuccess(isHalfOpenProbe);
        return result;
      } catch (err) {
        lastError = err;
        // Never retry 429, cooldown rejections, queue timeouts, circuit open, timeouts, or 4xx
        if (attempt >= maxRetries || !isRetryableServerError(err)) {
          throw err;
        }
        // Abort remaining retries immediately if another concurrent caller tripped cooldown or circuit.
        const now = nowMs();
        if (now < cooldownUntil) {
          throw err;
        }
        if (circuitState === 'OPEN' && now < circuitOpenUntil) {
          throw err;
        }
        const backoffMs = getFullJitterBackoffMs(attempt, config);
        await sleepMs(backoffMs);
      }
    }
    throw lastError;
  } catch (err) {
    if (
      err instanceof WordPressQueueTimeoutError ||
      err instanceof WordPressCircuitOpenError ||
      (err instanceof RateLimitedError && err.fromCooldown)
    ) {
      releaseHalfOpenIfNeeded(isHalfOpenProbe);
      throw err;
    }
    if (shouldTripBreakerForError(err)) {
      recordCircuitFailure(isHalfOpenProbe, config);
    } else {
      // Non-outage 4xx responses (e.g., 404) confirm origin is reachable
      recordCircuitSuccess(isHalfOpenProbe);
    }
    throw err;
  }
}

/**
 * Public read-only WordPress REST request.
 * Never attaches authorization headers, never accepts non-GET methods, and rejects `context=edit`.
 * Deduplicates concurrent in-flight requests to the same URL and uses bounded concurrency,
 * smooth WP_MAX_RPS pacing, Retry-After cooldown, and circuit-breaker protection.
 */
const WEBHOOK_CACHE_BUST_GLOBAL_KEY = '__gidWpWebhookCacheBust' as const;
const DEFAULT_WEBHOOK_BUST_TTL_MS = 15_000;

function getWebhookBustWindowMs(): number {
  return readIntEnv('WP_WEBHOOK_BUST_WINDOW_MS', DEFAULT_WEBHOOK_BUST_TTL_MS, 500, 300_000);
}

interface WebhookBustEntry {
  version: string;
  expiresAt: number;
}

function getWebhookBustStore(): Map<string, WebhookBustEntry> {
  const g = globalThis as typeof globalThis & {
    [WEBHOOK_CACHE_BUST_GLOBAL_KEY]?: Map<string, WebhookBustEntry>;
  };
  if (!g[WEBHOOK_CACHE_BUST_GLOBAL_KEY]) {
    g[WEBHOOK_CACHE_BUST_GLOBAL_KEY] = new Map<string, WebhookBustEntry>();
  }
  return g[WEBHOOK_CACHE_BUST_GLOBAL_KEY]!;
}

function resolveScopesForRequest(
  endpoint: string,
  searchParams?: Record<string, WpQueryValue>,
): string[] {
  const normalized = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  if (normalized.startsWith('/gid/v1/homepage')) return ['homepage'];
  if (normalized.startsWith('/gid/v1/catalog')) return ['catalog', 'slugs'];
  if (normalized.startsWith('/gid/v1/slugs')) return ['slugs', 'catalog'];
  if (normalized.startsWith('/gid/v1/authors')) return ['authors', 'posts'];
  if (normalized.startsWith('/gid/v1/posts/flagged')) return ['posts', 'homepage'];
  if (normalized.startsWith('/wp/v2/pages')) return ['pages'];
  if (normalized.startsWith('/wp/v2/tags')) return ['tags'];
  if (normalized.startsWith('/wp/v2/categories')) return ['catalog'];
  if (normalized.startsWith('/wp/v2/authors')) return ['authors', 'catalog'];
  if (normalized.toLowerCase().startsWith('/rankmath/v1/gethead')) {
    const rawUrl = typeof searchParams?.url === 'string' ? searchParams.url.trim() : '';
    const scopes = ['rankmath'];
    if (rawUrl) {
      try {
        const pathname = new URL(rawUrl).pathname.replace(/^\/+|\/+$/g, '').toLowerCase();
        if (!pathname) {
          scopes.push('homepage');
        } else if (pathname.startsWith('category/')) {
          scopes.push('catalog');
        } else if (pathname.startsWith('authors/')) {
          scopes.push('authors');
        } else if (pathname.startsWith('tag/')) {
          scopes.push('tags');
        } else {
          const slug = pathname.split('/').pop();
          if (slug) scopes.push(`post:${slug}`);
          scopes.push('pages', 'posts');
        }
      } catch {
        // Ignore malformed URL parameter; keep generic rankmath scope
      }
    }
    return scopes;
  }
  if (normalized.startsWith('/wp/v2/posts')) {
    const slug = typeof searchParams?.slug === 'string' ? searchParams.slug.trim().toLowerCase() : '';
    return slug ? [`post:${slug}`, 'posts'] : ['posts'];
  }
  return [];
}

/**
 * Arm a scoped cache-busting refresh window (`_v=<timestamp>` + `Cache-Control: no-cache`)
 * after a webhook so ALL affected WordPress endpoint refetches within the window receive the
 * same cache-busting timestamp and bypass outdated hcdn edge responses.
 */
export function armWebhookCacheBust(options?: {
  version?: string | number;
  scopes?: string[];
  ttlMs?: number;
}): string {
  const store = getWebhookBustStore();
  const t = nowMs();
  const version = String(options?.version ?? t);
  const windowMs = options?.ttlMs ?? getWebhookBustWindowMs();
  const expiresAt = t + Math.max(100, windowMs);
  const scopes =
    options?.scopes && options.scopes.length > 0
      ? options.scopes
      : ['homepage', 'catalog', 'slugs', 'posts', 'authors', 'pages', 'tags'];

  for (const scope of scopes) {
    const clean = scope.trim().toLowerCase();
    if (clean) {
      store.set(clean, { version, expiresAt });
    }
  }
  return version;
}

export function _clearWebhookCacheBustForTests(): void {
  getWebhookBustStore().clear();
}

function findActiveCacheBustVersion(
  endpoint: string,
  options: WpPublicRequestOptions,
): string | null {
  if (options.cacheBust) {
    return typeof options.cacheBust === 'string' || typeof options.cacheBust === 'number'
      ? String(options.cacheBust)
      : String(nowMs());
  }

  const store = getWebhookBustStore();
  if (store.size === 0) {
    return null;
  }

  const t = nowMs();
  for (const [k, entry] of Array.from(store.entries())) {
    if (entry.expiresAt <= t) {
      store.delete(k);
    }
  }

  const scopes = resolveScopesForRequest(endpoint, options.searchParams);
  let chosenVersion: string | null = null;
  let maxVersionNum = -1;
  for (const s of scopes) {
    const entry = store.get(s);
    if (entry && entry.expiresAt > t) {
      const num = Number(entry.version);
      if (Number.isFinite(num) && num >= maxVersionNum) {
        maxVersionNum = num;
        chosenVersion = entry.version;
      } else if (!chosenVersion) {
        chosenVersion = entry.version;
      }
    }
  }

  return chosenVersion;
}

export async function wpPublicRequest<T>(
  endpoint: string,
  options: WpPublicRequestOptions = {},
): Promise<{ data: T; headers: Headers }> {
  const baseUrl = requireWordPressBaseUrl();
  const bustVersion = findActiveCacheBustVersion(endpoint, options);
  const effectiveOptions: WpPublicRequestOptions = bustVersion
    ? {
        ...options,
        searchParams: {
          ...options.searchParams,
          _v: bustVersion,
        },
      }
    : options;

  const url = buildRestUrl(baseUrl, endpoint, effectiveOptions, { allowEditContext: false });

  let pending = inFlightPublicGets.get(url);
  if (!pending) {
    const priority: WpRequestPriority = options.priority === 'background' ? 'background' : 'visitor';
    const requestHeaders: Record<string, string> = {
      Accept: 'application/json',
      ...(bustVersion ? { 'Cache-Control': 'no-cache' } : {}),
    };
    const fetchInit: RequestInit = {
      method: 'GET',
      headers: requestHeaders,
      ...(bustVersion ? { cache: 'no-store' as RequestCache } : {}),
    };
    pending = executeFetch<T>(
      url,
      endpoint,
      fetchInit,
      options.timeoutMs ?? DEFAULT_TIMEOUT_MS,
      {
        caller: options.caller,
        purpose: options.purpose,
        retryTransient: true,
        priority,
        allowBackgroundWhenBusy: options.allowBackgroundWhenBusy,
      },
    )
      .then((res) => ({
        data: res.data as unknown,
        headerEntries: Array.from(res.headers.entries()),
      }))
      .finally(() => {
        inFlightPublicGets.delete(url);
      });
    inFlightPublicGets.set(url, pending);
  }

  const result = await pending;
  return {
    data: result.data as T,
    headers: new Headers(result.headerEntries),
  };
}

/**
 * Public read-only paginated WordPress REST request returning items + X-WP-Total / X-WP-TotalPages metadata.
 */
export async function wpPublicRequestPaginated<T>(
  endpoint: string,
  options: WpPublicRequestOptions = {},
): Promise<PaginatedResult<T>> {
  const page = boundPageNumber(options.searchParams?.page ?? 1);
  const perPage = boundPageSize(options.searchParams?.per_page ?? DEFAULT_PAGE_SIZE);

  const { data, headers } = await wpPublicRequest<T[]>(endpoint, {
    ...options,
    searchParams: {
      ...options.searchParams,
      page,
      per_page: perPage,
    },
  });

  const items = Array.isArray(data) ? data : [];
  return {
    items,
    pagination: parsePaginationHeaders(headers, page, perPage, items.length),
  };
}

/**
 * Authenticated server-only WordPress REST client for genuinely private editorial operations.
 * Reads credentials strictly from process.env on the server and forces `cache: 'no-store'`.
 * Must NEVER be used inside public shared `'use cache'` functions or Client Components.
 */
export async function wpPrivateRequest<T>(
  endpoint: string,
  options: WpPrivateRequestOptions = {},
): Promise<{ data: T; headers: Headers }> {
  const baseUrl = requireWordPressBaseUrl();
  const username = process.env.WP_USERNAME?.trim() ?? '';
  const appPassword = process.env.WP_APP_PASSWORD?.trim() ?? '';

  if (!username || !appPassword) {
    throw new WordPressConfigError(
      'Authenticated WordPress requests require server-only WP_USERNAME and WP_APP_PASSWORD.',
    );
  }

  const method = options.method ?? 'GET';
  const url = buildRestUrl(baseUrl, endpoint, options, { allowEditContext: true });
  const headers: Record<string, string> = {
    Accept: 'application/json',
    Authorization: `Basic ${Buffer.from(`${username}:${appPassword}`).toString('base64')}`,
  };

  let body: string | undefined;
  if (options.jsonBody !== undefined) {
    headers['Content-Type'] = 'application/json; charset=utf-8';
    body = JSON.stringify(options.jsonBody);
  }

  return executeFetch<T>(
    url,
    endpoint,
    {
      method,
      headers,
      body,
      cache: 'no-store',
    },
    options.timeoutMs ?? DEFAULT_TIMEOUT_MS,
    { caller: options.caller, purpose: options.purpose, retryTransient: method === 'GET' },
  );
}

export type WpMediaFetchResult =
  | {
      ok: true;
      status: 200;
      contentType: string;
      contentLength: number | null;
      bytes: Uint8Array | null;
      etag: string | null;
      lastModified: string | null;
    }
  | {
      ok: false;
      status: 404 | 502 | 504;
      reason: string;
    };

async function readImageBodyWithinLimit(
  response: Response,
  maxBytes: number,
): Promise<Uint8Array | null> {
  if (!response.body) {
    const ab = await response.arrayBuffer();
    if (ab.byteLength > maxBytes) return null;
    return new Uint8Array(ab);
  }
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (!value || value.byteLength === 0) continue;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel().catch(() => {});
      return null;
    }
    chunks.push(value);
  }

  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return out;
}

/**
 * Fetch a validated static image from the configured WordPress `/wp-content/uploads/`
 * origin without forwarding client credentials or following arbitrary redirects.
 */
export async function wpFetchUploadMedia(
  encodedUploadPath: string,
  method: 'GET' | 'HEAD' = 'GET',
): Promise<WpMediaFetchResult> {
  const baseUrl = requireWordPressBaseUrl();
  const baseParsed = new URL(baseUrl);
  const uploadPrefix = `${baseParsed.pathname.replace(/\/+$/, '')}/wp-content/uploads/`;
  let targetUrl = new URL(`${uploadPrefix}${encodedUploadPath}`, baseParsed.origin);

  if (targetUrl.origin !== baseParsed.origin || targetUrl.search || targetUrl.hash) {
    return { ok: false, status: 502, reason: 'invalid_upstream_target' };
  }

  const fetchImpl = getFetchImpl();
  const controller = new AbortController();
  const timeoutTimer = setTimeout(() => controller.abort(), 15_000);

  try {
    let upstream: Response | null = null;

    for (let hop = 0; hop < 2; hop += 1) {
      upstream = await fetchImpl(targetUrl.toString(), {
        method,
        redirect: 'manual',
        cache: 'no-store',
        signal: controller.signal,
        headers: {
          Accept: 'image/jpeg,image/png,image/gif,image/webp,image/avif,*/*;q=0.5',
          'User-Agent': 'GlobalInsightsDaily-MediaProxy/1.0',
        },
      });

      if (upstream.status >= 300 && upstream.status < 400) {
        const location = upstream.headers.get('location');
        await upstream.body?.cancel().catch(() => {});
        if (!location || hop === 1) {
          return { ok: false, status: 502, reason: 'unsafe_redirect' };
        }
        let nextUrl: URL;
        try {
          nextUrl = new URL(location, targetUrl);
        } catch {
          return { ok: false, status: 502, reason: 'invalid_redirect_url' };
        }
        if (
          nextUrl.origin !== baseParsed.origin ||
          !nextUrl.pathname.startsWith(uploadPrefix) ||
          nextUrl.search ||
          nextUrl.hash
        ) {
          return { ok: false, status: 502, reason: 'cross_origin_redirect_blocked' };
        }
        let decodedSegments: string[];
        try {
          decodedSegments = nextUrl.pathname
            .slice(uploadPrefix.length)
            .split('/')
            .map((seg) => decodeURIComponent(seg));
        } catch {
          return { ok: false, status: 502, reason: 'invalid_redirect_encoding' };
        }
        const revalidated = validateUploadPathSegments(decodedSegments);
        if (!revalidated.valid) {
          return { ok: false, status: 502, reason: 'unsafe_redirect_target' };
        }
        targetUrl = new URL(`${uploadPrefix}${revalidated.encodedPath}`, baseParsed.origin);
        continue;
      }
      break;
    }

    if (!upstream) {
      return { ok: false, status: 502, reason: 'missing_upstream_response' };
    }

    if (upstream.status === 404 || upstream.status === 410) {
      await upstream.body?.cancel().catch(() => {});
      return { ok: false, status: 404, reason: 'not_found' };
    }

    if (!upstream.ok) {
      await upstream.body?.cancel().catch(() => {});
      return { ok: false, status: 502, reason: `upstream_http_${upstream.status}` };
    }

    const contentType = normalizeUpstreamImageMime(upstream.headers.get('content-type'));
    if (!contentType) {
      await upstream.body?.cancel().catch(() => {});
      return { ok: false, status: 502, reason: 'disallowed_upstream_mime' };
    }

    const contentLengthHeader = upstream.headers.get('content-length');
    const declaredLength = contentLengthHeader ? Number.parseInt(contentLengthHeader, 10) : null;
    if (
      declaredLength !== null &&
      (!Number.isFinite(declaredLength) || declaredLength < 0 || declaredLength > MAX_PROXY_IMAGE_BYTES)
    ) {
      await upstream.body?.cancel().catch(() => {});
      return { ok: false, status: 502, reason: 'image_too_large' };
    }

    const etag = upstream.headers.get('etag');
    const lastModified = upstream.headers.get('last-modified');

    if (method === 'HEAD') {
      await upstream.body?.cancel().catch(() => {});
      return {
        ok: true,
        status: 200,
        contentType,
        contentLength: declaredLength,
        bytes: null,
        etag,
        lastModified,
      };
    }

    const bytes = await readImageBodyWithinLimit(upstream, MAX_PROXY_IMAGE_BYTES);
    if (!bytes) {
      return { ok: false, status: 502, reason: 'image_exceeded_byte_limit' };
    }

    if (!hasValidImageSignature(bytes, contentType)) {
      return { ok: false, status: 502, reason: 'invalid_image_magic_bytes' };
    }

    return {
      ok: true,
      status: 200,
      contentType,
      contentLength: bytes.byteLength,
      bytes,
      etag,
      lastModified,
    };
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      return { ok: false, status: 504, reason: 'upstream_timeout' };
    }
    return { ok: false, status: 502, reason: 'upstream_fetch_error' };
  } finally {
    clearTimeout(timeoutTimer);
  }
}

/**
 * Read-only snapshot of single-process WordPress client resilience state.
 */
export function getWpClientProtectionState(): {
  activeRequests: number;
  queuedWaiters: number;
  inFlightDedupeSize: number;
  cooldownUntil: number;
  circuitState: CircuitBreakerState;
  circuitConsecutiveFailures: number;
  circuitOpenUntil: number;
  halfOpenProbeInFlight: boolean;
} {
  return {
    activeRequests: activeWpRequests,
    queuedWaiters: wpRequestWaitQueue.length,
    inFlightDedupeSize: inFlightPublicGets.size,
    cooldownUntil,
    circuitState,
    circuitConsecutiveFailures,
    circuitOpenUntil,
    halfOpenProbeInFlight,
  };
}

/**
 * Returns whether the single-process WordPress client permits low-priority background work
 * (cooldown inactive, circuit CLOSED, and no visitor requests active or queued) plus the
 * suggested Retry-After seconds when degraded.
 */
export function getWpOriginAvailability(): {
  isDegraded: boolean;
  circuitState: CircuitBreakerState;
  canRunBackgroundRefresh: boolean;
  retryAfterSeconds: number;
} {
  const t = nowMs();
  const inCooldown = t < cooldownUntil;
  const circuitOpen = circuitState === 'OPEN' && t < circuitOpenUntil;
  const isDegraded = inCooldown || circuitOpen;
  const busy = isOriginQueueBusyForBackground();
  const retryAfterMs = Math.max(
    inCooldown ? cooldownUntil - t : 0,
    circuitOpen ? circuitOpenUntil - t : 0,
    1_000,
  );
  return {
    isDegraded,
    circuitState,
    canRunBackgroundRefresh: !isDegraded && circuitState === 'CLOSED' && !busy,
    retryAfterSeconds: Math.max(1, Math.ceil(retryAfterMs / 1_000)),
  };
}

export function extractRetryAfterSecondsFromError(err: unknown): number {
  const t = nowMs();
  if (err instanceof WordPressServiceUnavailableError) {
    return err.retryAfterSeconds;
  }
  if (err instanceof RateLimitedError) {
    return Math.max(1, Math.ceil(err.retryAfterMs / 1_000));
  }
  if (err instanceof WordPressCircuitOpenError) {
    return Math.max(1, Math.ceil(err.retryAfterMs / 1_000));
  }
  if (t < cooldownUntil) {
    return Math.max(1, Math.ceil((cooldownUntil - t) / 1_000));
  }
  if (circuitState === 'OPEN' && t < circuitOpenUntil) {
    return Math.max(1, Math.ceil((circuitOpenUntil - t) / 1_000));
  }
  return 10;
}

/**
 * Test-only hook for deterministic Phase 1 unit tests (no effect unless called in tests).
 */
export function _configureWpClientForTests(overrides: Partial<TestOverrides> & { reset?: boolean }): void {
  if (overrides.reset) {
    getWebhookBustStore().clear();
    activeWpRequests = 0;
    while (wpRequestWaitQueue.length > 0) {
      wpRequestWaitQueue.shift();
    }
    inFlightPublicGets.clear();
    pacerBusy = false;
    while (pacerWaitQueue.length > 0) {
      pacerWaitQueue.shift();
    }
    pacerLastDispatchAt = Number.NEGATIVE_INFINITY;
    pacerLastRefillAt = 0;
    pacerTokens = Number.POSITIVE_INFINITY;
    pacerInitialized = false;
    pacerInitializedBucketCap = 0;
    pacerActualDispatches.length = 0;
    cooldownUntil = 0;
    circuitState = 'CLOSED';
    circuitConsecutiveFailures = 0;
    circuitOpenUntil = 0;
    halfOpenProbeInFlight = false;
    wpDiagnosticsBuffer.length = 0;
    delete testOverrides.config;
    delete testOverrides.nowMs;
    delete testOverrides.randomFn;
    delete testOverrides.sleepFn;
    delete testOverrides.fetchFn;
    delete testOverrides.onRateLimitLog;
  }
  if ('config' in overrides) testOverrides.config = overrides.config;
  if ('nowMs' in overrides) testOverrides.nowMs = overrides.nowMs;
  if ('randomFn' in overrides) testOverrides.randomFn = overrides.randomFn;
  if ('sleepFn' in overrides) testOverrides.sleepFn = overrides.sleepFn;
  if ('fetchFn' in overrides) testOverrides.fetchFn = overrides.fetchFn;
  if ('onRateLimitLog' in overrides) testOverrides.onRateLimitLog = overrides.onRateLimitLog;
}
