import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { NextResponse, type NextRequest } from 'next/server';
import { revalidateTag } from 'next/cache';
import { CACHE_TAGS } from '@/lib/wordpress/cache';
import { armWebhookCacheBust } from '@/lib/wordpress/client';
import { invalidatePublishedSlugIndex } from '@/lib/wordpress/slug-index';
import { purgeArticleFromStaleStore } from '@/lib/wordpress/stale-store';
import type { RevalidateEventName, RevalidateWebhookPayload } from '@/lib/wordpress/types';

const ALLOWED_EVENTS = new Set<RevalidateEventName>([
  'post.created',
  'post.updated',
  'post.unpublished',
  'post.deleted',
  'category.updated',
  'author.updated',
  'page.updated',
  'homepage.updated',
]);

const SLUG_RE = /^[a-z0-9-]+$/;
const MAX_CLOCK_SKEW_SECONDS = 300; // 5 minutes
const REPLAY_CACHE_MAX_ENTRIES = 5000;
const REPLAY_LEDGER_PATH = path.join(os.tmpdir(), 'gid-revalidate-replay-ledger.json');

// Bounded in-memory + disk/KV-backed replay ledger for webhook nonces across restarts & instances.
const seenDeliveries = new Map<string, number>();

function pruneReplayCache(nowSeconds: number) {
  for (const [key, expiresAt] of seenDeliveries.entries()) {
    if (expiresAt <= nowSeconds) {
      seenDeliveries.delete(key);
    }
  }
  while (seenDeliveries.size >= REPLAY_CACHE_MAX_ENTRIES) {
    const oldestKey = seenDeliveries.keys().next().value;
    if (!oldestKey) break;
    seenDeliveries.delete(oldestKey);
  }
}

async function claimReplayNonce(replayKey: string, nowSeconds: number): Promise<boolean> {
  const expiresAt = nowSeconds + MAX_CLOCK_SKEW_SECONDS;
  pruneReplayCache(nowSeconds);
  if (seenDeliveries.has(replayKey)) {
    return false;
  }

  // 1. Optional distributed REST KV / Upstash Redis lock for multi-instance deployments.
  const kvUrl = (
    process.env.KV_REST_API_URL ||
    process.env.UPSTASH_REDIS_REST_URL ||
    ''
  )
    .trim()
    .replace(/\/+$/, '');
  const kvToken = (
    process.env.KV_REST_API_TOKEN ||
    process.env.UPSTASH_REDIS_REST_TOKEN ||
    ''
  ).trim();

  if (kvUrl && kvToken) {
    const keyHash = crypto.createHash('sha256').update(replayKey).digest('hex');
    const kvEndpoint = `${kvUrl}/set/${encodeURIComponent(`gid:webhook:${keyHash}`)}/1/EX/${MAX_CLOCK_SKEW_SECONDS}/NX`;
    const kvRes = await fetch(kvEndpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${kvToken}`,
      },
      cache: 'no-store',
    });
    if (kvRes.ok) {
      const kvData = (await kvRes.json().catch(() => null)) as { result?: unknown } | null;
      if (kvData?.result !== 'OK') {
        seenDeliveries.set(replayKey, expiresAt);
        return false;
      }
      seenDeliveries.set(replayKey, expiresAt);
      return true;
    }
  }

  // 2. Durable filesystem replay ledger fallback surviving server restarts on single-host Node.
  let diskMap: Record<string, number> = {};
  try {
    const raw = await fs.readFile(REPLAY_LEDGER_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      diskMap = parsed as Record<string, number>;
    }
  } catch {
    // Missing or unreadable ledger is initialized cleanly.
  }

  for (const [k, exp] of Object.entries(diskMap)) {
    if (typeof exp !== 'number' || exp <= nowSeconds) {
      delete diskMap[k];
    }
  }

  if (typeof diskMap[replayKey] === 'number' && diskMap[replayKey] > nowSeconds) {
    seenDeliveries.set(replayKey, diskMap[replayKey]);
    return false;
  }

  diskMap[replayKey] = expiresAt;
  const entries = Object.entries(diskMap);
  if (entries.length > REPLAY_CACHE_MAX_ENTRIES) {
    entries.sort((a, b) => a[1] - b[1]);
    diskMap = Object.fromEntries(entries.slice(-REPLAY_CACHE_MAX_ENTRIES));
  }

  seenDeliveries.set(replayKey, expiresAt);
  try {
    const tmpPath = `${REPLAY_LEDGER_PATH}.${process.pid}.tmp`;
    await fs.writeFile(tmpPath, JSON.stringify(diskMap), 'utf8');
    await fs.rename(tmpPath, REPLAY_LEDGER_PATH);
  } catch {
    // Non-fatal on read-only serverless filesystems; memory + timestamp window still guard requests.
  }

  return true;
}

function parseTimestampSeconds(rawHeader: string | null): number | null {
  if (!rawHeader) return null;
  const trimmed = rawHeader.trim();
  if (/^\d+$/.test(trimmed)) {
    const num = Number.parseInt(trimmed, 10);
    // Support milliseconds or seconds cleanly.
    return num > 1_000_000_000_000 ? Math.floor(num / 1000) : num;
  }
  const parsed = Date.parse(trimmed);
  return Number.isNaN(parsed) ? null : Math.floor(parsed / 1000);
}

function verifyHmacSignature(
  timestampHeader: string,
  rawBody: string,
  signatureHeader: string,
  secret: string,
): boolean {
  const normalizedSig = signatureHeader.trim().replace(/^sha256=/i, '');
  if (!/^[a-f0-9]{64}$/i.test(normalizedSig)) {
    return false;
  }

  const expectedHex = crypto
    .createHmac('sha256', secret)
    .update(`${timestampHeader}.${rawBody}`)
    .digest('hex');

  const expectedBuf = Buffer.from(expectedHex, 'hex');
  const providedBuf = Buffer.from(normalizedSig, 'hex');
  if (expectedBuf.length !== providedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuf, providedBuf);
}

function cleanSlugList(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const valid: string[] = [];
  for (const item of raw) {
    if (typeof item === 'string' && SLUG_RE.test(item)) {
      valid.push(item);
    }
    if (valid.length >= 25) break;
  }
  return valid;
}

function collectInvalidatedTags(payload: RevalidateWebhookPayload): string[] {
  const tags = new Set<string>();
  const slug = payload.slug && SLUG_RE.test(payload.slug) ? payload.slug : null;
  const previousSlug =
    payload.previousSlug && SLUG_RE.test(payload.previousSlug) ? payload.previousSlug : null;
  const authorSlug =
    payload.authorSlug && SLUG_RE.test(payload.authorSlug) ? payload.authorSlug : null;
  const previousAuthorSlug =
    payload.previousAuthorSlug && SLUG_RE.test(payload.previousAuthorSlug)
      ? payload.previousAuthorSlug
      : null;

  const allCategorySlugs = Array.from(
    new Set([
      ...cleanSlugList(payload.categorySlugs),
      ...cleanSlugList(payload.previousCategorySlugs),
    ]),
  );
  const allSubcategorySlugs = Array.from(
    new Set([
      ...cleanSlugList(payload.subcategorySlugs),
      ...cleanSlugList(payload.previousSubcategorySlugs),
    ]),
  );
  const allTagSlugs = Array.from(
    new Set([
      ...cleanSlugList(payload.tagSlugs),
      ...cleanSlugList(payload.previousTagSlugs),
    ]),
  );

  switch (payload.event) {
    case 'post.created':
    case 'post.updated':
    case 'post.unpublished':
    case 'post.deleted': {
      tags.add(CACHE_TAGS.homepage);
      tags.add(CACHE_TAGS.articles);
      tags.add(CACHE_TAGS.articleId(payload.objectId));
      tags.add(CACHE_TAGS.categories);
      tags.add(CACHE_TAGS.authors);
      tags.add(CACHE_TAGS.tags);
      tags.add(CACHE_TAGS.sitemap);
      if (slug) tags.add(CACHE_TAGS.article(slug));
      if (previousSlug) tags.add(CACHE_TAGS.article(previousSlug));
      if (authorSlug) tags.add(CACHE_TAGS.author(authorSlug));
      if (previousAuthorSlug) tags.add(CACHE_TAGS.author(previousAuthorSlug));
      for (const catSlug of allCategorySlugs) {
        tags.add(CACHE_TAGS.category(catSlug));
        tags.add(CACHE_TAGS.related(catSlug));
        for (const subSlug of allSubcategorySlugs) {
          tags.add(CACHE_TAGS.subcategory(catSlug, subSlug));
        }
      }
      for (const tagSlug of allTagSlugs) {
        tags.add(CACHE_TAGS.tag(tagSlug));
      }
      break;
    }

    case 'category.updated': {
      tags.add(CACHE_TAGS.categories);
      tags.add(CACHE_TAGS.homepage);
      tags.add(CACHE_TAGS.sitemap);
      if (slug) {
        tags.add(CACHE_TAGS.category(slug));
        tags.add(CACHE_TAGS.related(slug));
      }
      for (const catSlug of allCategorySlugs) {
        tags.add(CACHE_TAGS.category(catSlug));
        tags.add(CACHE_TAGS.related(catSlug));
      }
      break;
    }

    case 'author.updated': {
      tags.add(CACHE_TAGS.authors);
      tags.add(CACHE_TAGS.sitemap);
      if (authorSlug) tags.add(CACHE_TAGS.author(authorSlug));
      else if (slug) tags.add(CACHE_TAGS.author(slug));
      if (previousAuthorSlug) tags.add(CACHE_TAGS.author(previousAuthorSlug));
      break;
    }

    case 'page.updated': {
      tags.add(CACHE_TAGS.pages);
      tags.add(CACHE_TAGS.sitemap);
      if (slug) tags.add(CACHE_TAGS.page(slug));
      if (previousSlug) tags.add(CACHE_TAGS.page(previousSlug));
      if (slug === 'contact-us') tags.add(CACHE_TAGS.settings);
      break;
    }

    case 'homepage.updated': {
      tags.add(CACHE_TAGS.homepage);
      tags.add(CACHE_TAGS.settings);
      tags.add(CACHE_TAGS.sitemap);
      break;
    }
  }

  return Array.from(tags);
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  const secret = process.env.WP_REVALIDATE_SECRET?.trim() ?? '';
  if (!secret) {
    return NextResponse.json(
      { ok: false, error: 'Webhook endpoint is not configured.' },
      { status: 503 },
    );
  }

  const timestampHeader = request.headers.get('x-gid-timestamp');
  const signatureHeader = request.headers.get('x-gid-signature');
  const deliveryHeader = request.headers.get('x-gid-delivery');

  if (!timestampHeader || !signatureHeader) {
    return NextResponse.json(
      { ok: false, error: 'Missing required webhook security headers.' },
      { status: 401 },
    );
  }

  const tsSeconds = parseTimestampSeconds(timestampHeader);
  const nowSeconds = Math.floor(Date.now() / 1000);
  if (
    tsSeconds === null ||
    Math.abs(nowSeconds - tsSeconds) > MAX_CLOCK_SKEW_SECONDS
  ) {
    return NextResponse.json(
      { ok: false, error: 'Webhook timestamp is missing or outside allowed window.' },
      { status: 401 },
    );
  }

  let rawBody: string;
  try {
    rawBody = await request.text();
  } catch {
    return NextResponse.json({ ok: false, error: 'Unable to read request body.' }, { status: 400 });
  }

  if (!rawBody || rawBody.length > 64 * 1024) {
    return NextResponse.json(
      { ok: false, error: 'Invalid webhook payload size.' },
      { status: 400 },
    );
  }

  if (!verifyHmacSignature(timestampHeader, rawBody, signatureHeader, secret)) {
    return NextResponse.json({ ok: false, error: 'Invalid webhook signature.' }, { status: 401 });
  }

  pruneReplayCache(nowSeconds);
  const replayKey = `${deliveryHeader?.trim() || ''}:${signatureHeader.trim().toLowerCase()}`;

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ ok: false, error: 'Malformed JSON payload.' }, { status: 400 });
  }

  const payload = (parsed && typeof parsed === 'object' ? parsed : {}) as Partial<RevalidateWebhookPayload>;
  if (
    typeof payload.event !== 'string' ||
    !ALLOWED_EVENTS.has(payload.event as RevalidateEventName) ||
    typeof payload.objectId !== 'number' ||
    !Number.isSafeInteger(payload.objectId) ||
    payload.objectId <= 0
  ) {
    return NextResponse.json(
      { ok: false, error: 'Invalid webhook event or object identifier.' },
      { status: 400 },
    );
  }

  const isFreshDelivery = await claimReplayNonce(replayKey, nowSeconds);
  if (!isFreshDelivery) {
    return NextResponse.json(
      { ok: false, error: 'Duplicate webhook delivery rejected.' },
      { status: 409 },
    );
  }

  const tagsToRevalidate = collectInvalidatedTags(payload as RevalidateWebhookPayload);
  if (payload.event.startsWith('post.')) {
    const isRemoval =
      payload.event === 'post.unpublished' || payload.event === 'post.deleted';
    const currentSlug =
      typeof payload.slug === 'string' && SLUG_RE.test(payload.slug)
        ? payload.slug
        : null;
    const oldSlug =
      typeof payload.previousSlug === 'string' && SLUG_RE.test(payload.previousSlug)
        ? payload.previousSlug
        : null;

    invalidatePublishedSlugIndex(
      isRemoval ? { removeSlug: currentSlug ?? oldSlug } : undefined
    );

    if (isRemoval) {
      purgeArticleFromStaleStore(currentSlug, payload.objectId);
      if (oldSlug && oldSlug !== currentSlug) {
        purgeArticleFromStaleStore(oldSlug, payload.objectId);
      }
    } else if (oldSlug && oldSlug !== currentSlug) {
      purgeArticleFromStaleStore(oldSlug, payload.objectId);
    }

    armWebhookCacheBust({
      scopes: [
        'homepage',
        'catalog',
        'slugs',
        'posts',
        'authors',
        'tags',
        'rankmath',
        ...(currentSlug ? [`post:${currentSlug}`] : []),
        ...(oldSlug ? [`post:${oldSlug}`] : []),
      ],
    });
  } else if (payload.event === 'category.updated') {
    armWebhookCacheBust({ scopes: ['homepage', 'catalog', 'posts', 'rankmath'] });
  } else if (payload.event === 'author.updated') {
    armWebhookCacheBust({ scopes: ['catalog', 'authors', 'homepage', 'posts', 'rankmath'] });
  } else if (payload.event === 'page.updated') {
    armWebhookCacheBust({ scopes: ['catalog', 'pages', 'rankmath'] });
  } else if (payload.event === 'homepage.updated') {
    armWebhookCacheBust({ scopes: ['homepage', 'catalog', 'rankmath'] });
  }
  for (const tag of tagsToRevalidate) {
    // Immediate server cache expiration so the very next request renders fresh WordPress data.
    revalidateTag(tag, { expire: 0 });
  }

  return NextResponse.json(
    {
      ok: true,
      event: payload.event,
      objectId: payload.objectId,
      revalidatedTags: tagsToRevalidate,
    },
    { status: 200 },
  );
}
