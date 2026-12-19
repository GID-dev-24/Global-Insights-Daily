import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { NextResponse, type NextRequest } from 'next/server';

export const TOOL_COOLDOWN_DAYS = 10;
export const TOOL_COOLDOWN_SECONDS = TOOL_COOLDOWN_DAYS * 24 * 60 * 60;
export const TOOL_COOLDOWN_MS = TOOL_COOLDOWN_SECONDS * 1000;

export type ToolQuotaSlug =
  | 'da-pa-checker'
  | 'google-index-checker'
  | 'website-traffic-checker'
  | 'xml-sitemap-generator';

const VALID_TOOL_SLUGS = new Set<string>([
  'da-pa-checker',
  'google-index-checker',
  'website-traffic-checker',
  'xml-sitemap-generator',
]);

const TOOL_LABELS: Record<ToolQuotaSlug, string> = {
  'da-pa-checker': 'DA/PA check',
  'google-index-checker': 'Google index check',
  'website-traffic-checker': 'website traffic check',
  'xml-sitemap-generator': 'XML sitemap generator',
};

const COOKIE_PREFIX = 'gid_tool_cooldown_';
const MAX_TRACKED_KEYS = 20_000;
const FLUSH_DEBOUNCE_MS = 1_500;
const GLOBAL_STORE_KEY = '__gidToolUsageCooldownStore' as const;

interface UsageRecord {
  usedAt: number;
  expiresAt: number;
}

interface UsageStoreState {
  loaded: boolean;
  disableDisk: boolean;
  storePath: string;
  entries: Map<string, UsageRecord>;
  flushTimer: ReturnType<typeof setTimeout> | null;
}

export function isValidToolQuotaSlug(value: string | null | undefined): value is ToolQuotaSlug {
  return Boolean(value && VALID_TOOL_SLUGS.has(value));
}

function getDefaultStorePath(): string {
  const configured = process.env.WP_TOOL_USAGE_STORE_PATH?.trim();
  if (configured) return path.resolve(configured);
  return path.join(os.tmpdir(), 'gid-tool-usage-v1.json');
}

function getStoreState(): UsageStoreState {
  const g = globalThis as typeof globalThis & {
    [GLOBAL_STORE_KEY]?: UsageStoreState;
  };
  if (!g[GLOBAL_STORE_KEY]) {
    g[GLOBAL_STORE_KEY] = {
      loaded: false,
      disableDisk: false,
      storePath: getDefaultStorePath(),
      entries: new Map<string, UsageRecord>(),
      flushTimer: null,
    };
  }
  const state = g[GLOBAL_STORE_KEY]!;
  if (!state.loaded) {
    state.loaded = true;
    loadFromDisk(state);
  }
  return state;
}

function loadFromDisk(state: UsageStoreState): void {
  if (state.disableDisk) return;
  try {
    if (!fs.existsSync(state.storePath)) return;
    const raw = fs.readFileSync(state.storePath, 'utf8');
    if (!raw.trim()) return;
    const parsed = JSON.parse(raw) as Record<string, UsageRecord>;
    if (!parsed || typeof parsed !== 'object') return;
    const now = Date.now();
    for (const [key, rec] of Object.entries(parsed)) {
      if (
        rec &&
        typeof rec.usedAt === 'number' &&
        typeof rec.expiresAt === 'number' &&
        rec.expiresAt > now
      ) {
        state.entries.set(key, rec);
      }
    }
  } catch {
    // Recover safely from unreadable or corrupt disk ledger
  }
}

function scheduleDiskFlush(state: UsageStoreState): void {
  if (state.disableDisk || state.flushTimer) return;
  state.flushTimer = setTimeout(() => {
    state.flushTimer = null;
    flushToDiskNow(state);
  }, FLUSH_DEBOUNCE_MS);
  state.flushTimer.unref?.();
}

function flushToDiskNow(state: UsageStoreState): void {
  if (state.disableDisk) return;
  const now = Date.now();
  const serializable: Record<string, UsageRecord> = {};
  for (const [k, rec] of state.entries.entries()) {
    if (rec.expiresAt > now) {
      serializable[k] = rec;
    } else {
      state.entries.delete(k);
    }
  }
  try {
    fs.mkdirSync(path.dirname(state.storePath), { recursive: true });
    const tmp = `${state.storePath}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(serializable), 'utf8');
    fs.renameSync(tmp, state.storePath);
  } catch {
    // Non-fatal on read-only filesystems; in-memory Map still enforces limits
  }
}

function getCookieSecret(): string | null {
  return (
    process.env.TOOL_USAGE_SECRET?.trim() ||
    process.env.WP_REVALIDATE_SECRET?.trim() ||
    process.env.RECAPTCHA_SECRET_KEY?.trim() ||
    null
  );
}

function encodeCookieValue(expiresAt: number): string {
  const payload = String(Math.trunc(expiresAt));
  const secret = getCookieSecret();
  if (!secret) return payload;
  const sig = crypto
    .createHmac('sha256', secret)
    .update(`gid-tool:${payload}`)
    .digest('hex')
    .slice(0, 24);
  return `${payload}.${sig}`;
}

function decodeCookieValue(raw: string | undefined, nowMs: number): number | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  const [payloadStr, sig] = trimmed.split('.');
  if (!payloadStr || !/^\d+$/.test(payloadStr)) return null;
  const expiresAt = Number.parseInt(payloadStr, 10);
  if (!Number.isFinite(expiresAt) || expiresAt <= nowMs) return null;
  if (expiresAt > nowMs + TOOL_COOLDOWN_MS + 60_000) return null;

  const secret = getCookieSecret();
  if (secret) {
    if (!sig) return null;
    const expected = crypto
      .createHmac('sha256', secret)
      .update(`gid-tool:${payloadStr}`)
      .digest('hex')
      .slice(0, 24);
    if (sig !== expected) return null;
  } else if (sig) {
    return null;
  }

  return expiresAt;
}

export function extractToolClientIp(req: NextRequest): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  const realIp = req.headers.get('x-real-ip')?.trim();
  return realIp || 'unknown';
}

export function formatToolCooldownDate(timestampMs: number): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(timestampMs));
}

export function buildToolCooldownMessage(
  toolSlug: ToolQuotaSlug,
  nextAvailableAt: number,
): string {
  const label = TOOL_LABELS[toolSlug];
  return `You have already used your free ${label}. You can use this tool again after ${TOOL_COOLDOWN_DAYS} days (available on ${formatToolCooldownDate(nextAvailableAt)}).`;
}

export function checkToolUsageLimit(
  req: NextRequest,
  toolSlug: ToolQuotaSlug,
  nowMs = Date.now(),
): {
  allowed: boolean;
  nextAvailableAt: number | null;
  remainingMs: number;
  retryAfterSec: number;
  message: string | null;
} {
  const state = getStoreState();
  const clientIp = extractToolClientIp(req);

  let lockedUntil: number | null = null;

  if (clientIp !== 'unknown') {
    const ipKey = `${toolSlug}:ip:${clientIp}`;
    const record = state.entries.get(ipKey);
    if (record) {
      if (record.expiresAt > nowMs) {
        lockedUntil = record.expiresAt;
      } else {
        state.entries.delete(ipKey);
      }
    }
  }

  const cookieName = `${COOKIE_PREFIX}${toolSlug}`;
  const cookieExpiry = decodeCookieValue(req.cookies.get(cookieName)?.value, nowMs);
  if (cookieExpiry !== null && (lockedUntil === null || cookieExpiry > lockedUntil)) {
    lockedUntil = cookieExpiry;
  }

  if (lockedUntil !== null && lockedUntil > nowMs) {
    const remainingMs = lockedUntil - nowMs;
    const retryAfterSec = Math.max(1, Math.ceil(remainingMs / 1000));
    return {
      allowed: false,
      nextAvailableAt: lockedUntil,
      remainingMs,
      retryAfterSec,
      message: buildToolCooldownMessage(toolSlug, lockedUntil),
    };
  }

  return {
    allowed: true,
    nextAvailableAt: null,
    remainingMs: 0,
    retryAfterSec: 0,
    message: null,
  };
}

export function createToolCooldownResponse(
  toolSlug: ToolQuotaSlug,
  limit: { nextAvailableAt: number | null; retryAfterSec: number; message: string | null },
): NextResponse {
  const message =
    limit.message ??
    (limit.nextAvailableAt
      ? buildToolCooldownMessage(toolSlug, limit.nextAvailableAt)
      : `You have already used this free tool. You can use it again after ${TOOL_COOLDOWN_DAYS} days.`);
  return NextResponse.json(
    {
      error: message,
      message,
      code: 'tool_cooldown',
      nextAvailableAt: limit.nextAvailableAt,
    },
    {
      status: 429,
      headers: {
        'Retry-After': String(Math.max(1, limit.retryAfterSec)),
        'Cache-Control': 'no-store',
      },
    },
  );
}

export function recordToolUsage(
  req: NextRequest,
  res: NextResponse,
  toolSlug: ToolQuotaSlug,
  nowMs = Date.now(),
): { usedAt: number; nextAvailableAt: number } {
  const state = getStoreState();
  const expiresAt = nowMs + TOOL_COOLDOWN_MS;
  const clientIp = extractToolClientIp(req);

  if (clientIp !== 'unknown') {
    const ipKey = `${toolSlug}:ip:${clientIp}`;
    if (state.entries.size >= MAX_TRACKED_KEYS && !state.entries.has(ipKey)) {
      const oldestKey = state.entries.keys().next().value;
      if (oldestKey !== undefined) state.entries.delete(oldestKey);
    }
    state.entries.set(ipKey, { usedAt: nowMs, expiresAt });
    scheduleDiskFlush(state);
  }

  const cookieName = `${COOKIE_PREFIX}${toolSlug}`;
  res.cookies.set(cookieName, encodeCookieValue(expiresAt), {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: TOOL_COOLDOWN_SECONDS,
    secure: process.env.NODE_ENV === 'production' && req.nextUrl.protocol === 'https:',
  });

  return { usedAt: nowMs, nextAvailableAt: expiresAt };
}

export function _resetToolUsageStoreForTests(options?: {
  disableDisk?: boolean;
  storePath?: string;
}): void {
  const state = getStoreState();
  if (state.flushTimer) {
    clearTimeout(state.flushTimer);
    state.flushTimer = null;
  }
  state.entries.clear();
  if (options?.disableDisk !== undefined) {
    state.disableDisk = options.disableDisk;
  }
  if (options?.storePath !== undefined) {
    state.storePath = options.storePath;
    state.loaded = true;
    loadFromDisk(state);
  }
}
