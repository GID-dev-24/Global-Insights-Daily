import 'server-only';

import {
  boundPageNumber,
  boundPageSize,
  DEFAULT_PAGE_SIZE,
} from '@/lib/wordpress/cache';
import {
  WordPressConfigError,
  WordPressHttpError,
  WordPressTimeoutError,
  type PaginatedResult,
  type PaginationMeta,
} from '@/lib/wordpress/types';

const DEFAULT_TIMEOUT_MS = 12_000;
const MAX_CONCURRENT_WP_REQUESTS = 4;
const MAX_GET_RETRIES = 2;
const RETRYABLE_HTTP_STATUSES = new Set([429, 500, 502, 503, 504]);

let activeWpRequests = 0;
const wpRequestWaitQueue: Array<() => void> = [];
const inFlightPublicGets = new Map<
  string,
  Promise<{ data: unknown; headerEntries: Array<[string, string]> }>
>();

async function withWpConcurrencyLimit<T>(fn: () => Promise<T>): Promise<T> {
  if (activeWpRequests >= MAX_CONCURRENT_WP_REQUESTS) {
    await new Promise<void>((resolve) => {
      wpRequestWaitQueue.push(resolve);
    });
  }
  activeWpRequests += 1;
  try {
    return await fn();
  } finally {
    activeWpRequests -= 1;
    const next = wpRequestWaitQueue.shift();
    if (next) next();
  }
}

function isRetryableTransientError(err: unknown): boolean {
  if (err instanceof WordPressTimeoutError) {
    return true;
  }
  if (err instanceof WordPressHttpError) {
    return RETRYABLE_HTTP_STATUSES.has(err.status);
  }
  return false;
}

function getRetryDelayMs(attempt: number): number {
  const base = Math.min(2_000, 300 * Math.pow(2, attempt));
  const jitter = Math.floor(Math.random() * 150);
  return base + jitter;
}

export type WpQueryValue = string | number | boolean | null | undefined | Array<string | number>;

export interface WpPublicRequestOptions {
  searchParams?: Record<string, WpQueryValue>;
  fields?: readonly string[];
  embed?: readonly string[] | boolean;
  timeoutMs?: number;
  caller?: string;
  purpose?: string;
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
  meta?: { caller?: string; purpose?: string },
): Promise<{ data: T; headers: Headers }> {
  const startedAt = performance.now();
  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (err) {
    const durationMs = Math.round(performance.now() - startedAt);
    recordWpDiagnostic({
      endpoint: endpointLabel,
      caller: meta?.caller || 'unknown',
      purpose: meta?.purpose || 'WordPress REST fetch',
      status: 0,
      durationMs,
      recordedAt: new Date().toISOString(),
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
  const durationMs = Math.round(performance.now() - startedAt);
  recordWpDiagnostic({
    endpoint: endpointLabel,
    caller: meta?.caller || 'unknown',
    purpose: meta?.purpose || 'WordPress REST fetch',
    status: response.status,
    durationMs,
    xWpTotal: response.headers.get('x-wp-total'),
    recordedAt: new Date().toISOString(),
  });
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

async function executeFetch<T>(
  url: string,
  endpointLabel: string,
  init: RequestInit,
  timeoutMs: number,
  meta?: { caller?: string; purpose?: string; retryTransient?: boolean },
): Promise<{ data: T; headers: Headers }> {
  const maxRetries = meta?.retryTransient ? MAX_GET_RETRIES : 0;
  let lastError: unknown;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await withWpConcurrencyLimit(() =>
        executeFetchOnce<T>(url, endpointLabel, init, timeoutMs, meta),
      );
    } catch (err) {
      lastError = err;
      if (attempt >= maxRetries || !isRetryableTransientError(err)) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, getRetryDelayMs(attempt)));
    }
  }

  throw lastError;
}

/**
 * Public read-only WordPress REST request.
 * Never attaches authorization headers, never accepts non-GET methods, and rejects `context=edit`.
 * Deduplicates concurrent in-flight requests to the same URL and uses bounded concurrency + backoff.
 */
export async function wpPublicRequest<T>(
  endpoint: string,
  options: WpPublicRequestOptions = {},
): Promise<{ data: T; headers: Headers }> {
  const baseUrl = requireWordPressBaseUrl();
  const url = buildRestUrl(baseUrl, endpoint, options, { allowEditContext: false });

  let pending = inFlightPublicGets.get(url);
  if (!pending) {
    pending = executeFetch<T>(
      url,
      endpoint,
      {
        method: 'GET',
        headers: {
          Accept: 'application/json',
        },
      },
      options.timeoutMs ?? DEFAULT_TIMEOUT_MS,
      { caller: options.caller, purpose: options.purpose, retryTransient: true },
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
