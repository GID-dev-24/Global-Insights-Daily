import { NextRequest, NextResponse } from 'next/server';
import { MAX_DA_PA_DOMAINS, normalizeDaPaDomain } from '@/lib/da-pa/domains';
import { verifyRecaptcha } from '@/lib/index-checker/recaptcha';
import {
  getCachedTrafficItem,
  getInFlightTrafficPromise,
  setCachedTrafficItem,
  setInFlightTrafficPromise,
} from '@/lib/traffic/cache';
import { fetchTrafficMetricsFromMeka, TrafficProviderError } from '@/lib/traffic/meka';
import { checkTrafficRateLimit } from '@/lib/traffic/rateLimit';
import {
  checkToolUsageLimit,
  createToolCooldownResponse,
  extractToolClientIp,
  recordToolUsage,
} from '@/lib/tools/usageLimit';
import type { TrafficCheckItem } from '@/types/tools';

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  const { domains: rawDomains, captchaToken } = body as {
    domains?: unknown;
    captchaToken?: unknown;
  };

  if (!Array.isArray(rawDomains) || rawDomains.length === 0) {
    return NextResponse.json(
      { error: 'Please provide at least one valid domain.' },
      { status: 400 },
    );
  }

  if (typeof captchaToken !== 'string' || !captchaToken) {
    return NextResponse.json(
      { error: 'CAPTCHA verification is required.' },
      { status: 400 },
    );
  }

  const uniqueDomains: string[] = [];
  const seen = new Set<string>();
  for (const item of rawDomains) {
    if (typeof item !== 'string') continue;
    const normalized = normalizeDaPaDomain(item);
    if (normalized && !seen.has(normalized)) {
      seen.add(normalized);
      uniqueDomains.push(normalized);
    }
  }

  if (uniqueDomains.length === 0) {
    return NextResponse.json({ error: 'No valid domains were provided.' }, { status: 400 });
  }

  if (uniqueDomains.length > MAX_DA_PA_DOMAINS) {
    return NextResponse.json(
      { error: `Maximum ${MAX_DA_PA_DOMAINS} unique domains allowed per request.` },
      { status: 400 },
    );
  }

  const clientIp = extractToolClientIp(req);
  const rate = checkTrafficRateLimit(clientIp);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Too many requests. Please wait a moment before checking again.' },
      {
        status: 429,
        headers: { 'Retry-After': String(rate.retryAfterSec) },
      },
    );
  }

  const cooldown = checkToolUsageLimit(req, 'website-traffic-checker');
  if (!cooldown.allowed) {
    return createToolCooldownResponse('website-traffic-checker', cooldown);
  }

  const secret = process.env.RECAPTCHA_SECRET_KEY ?? '';
  if (!secret) {
    return NextResponse.json(
      { error: 'reCAPTCHA secret key is not configured.' },
      { status: 500 },
    );
  }

  const captchaOk = await verifyRecaptcha(
    secret,
    captchaToken,
    clientIp === 'unknown' ? undefined : clientIp,
  );
  if (!captchaOk) {
    return NextResponse.json({ error: 'reCAPTCHA verification failed.' }, { status: 403 });
  }

  const resolvedByDomain = new Map<string, TrafficCheckItem>();
  const inFlightPromises = new Map<string, Promise<TrafficCheckItem>>();
  const missingDomains: string[] = [];

  for (const domain of uniqueDomains) {
    const cached = getCachedTrafficItem(domain);
    if (cached) {
      resolvedByDomain.set(domain, cached);
      continue;
    }
    const existingPromise = getInFlightTrafficPromise(domain);
    if (existingPromise) {
      inFlightPromises.set(domain, existingPromise);
    } else {
      missingDomains.push(domain);
    }
  }

  try {
    if (missingDomains.length > 0) {
      const batchPromise = fetchTrafficMetricsFromMeka(missingDomains);
      for (let i = 0; i < missingDomains.length; i += 1) {
        const domain = missingDomains[i];
        const perDomainPromise = batchPromise.then((items) => {
          const matched = items.find((item) => item.domain === domain) ?? items[i];
          if (matched) {
            setCachedTrafficItem(matched);
          }
          return matched;
        });
        setInFlightTrafficPromise(domain, perDomainPromise);
        inFlightPromises.set(domain, perDomainPromise);
      }
    }

    if (inFlightPromises.size > 0) {
      const entries = await Promise.all(
        Array.from(inFlightPromises.entries()).map(async ([domain, promise]) => [
          domain,
          await promise,
        ] as const),
      );
      for (const [domain, item] of entries) {
        resolvedByDomain.set(domain, item);
      }
    }

    const cachedCount = uniqueDomains.length - missingDomains.length;
    console.info(
      `[traffic-check] requested=${uniqueDomains.length} cached=${cachedCount} fetched=${missingDomains.length}`,
    );

    const results = uniqueDomains.map((domain) => resolvedByDomain.get(domain)!);
    const res = NextResponse.json({ results, cachedCount });
    const recorded = recordToolUsage(req, res, 'website-traffic-checker');
    return NextResponse.json(
      { results, cachedCount, nextAvailableAt: recorded.nextAvailableAt },
      { headers: res.headers },
    );
  } catch (err) {
    if (err instanceof TrafficProviderError) {
      console.error('[traffic-check] provider error', err.status, err.message);
      return NextResponse.json(
        {
          error:
            err.status === 500
              ? 'Traffic checker service is not configured on the server.'
              : err.status === 504
                ? 'Traffic check timed out. Please try fewer domains or retry.'
                : 'Unable to fetch traffic metrics right now. Please try again.',
        },
        { status: err.status },
      );
    }
    console.error('[traffic-check] unexpected failure', err);
    return NextResponse.json(
      { error: 'Unable to fetch traffic metrics right now. Please try again.' },
      { status: 502 },
    );
  }
}
