import { NextRequest, NextResponse } from 'next/server';
import { DaPaProviderError, fetchDaPaMetricsFromApify } from '@/lib/da-pa/apify';
import { getCachedDaPaMetric, setCachedDaPaMetric } from '@/lib/da-pa/cache';
import { MAX_DA_PA_DOMAINS, normalizeDaPaDomain } from '@/lib/da-pa/domains';
import { checkDaPaRateLimit } from '@/lib/da-pa/rateLimit';
import { verifyRecaptcha } from '@/lib/index-checker/recaptcha';
import {
  checkToolUsageLimit,
  createToolCooldownResponse,
  extractToolClientIp,
  recordToolUsage,
} from '@/lib/tools/usageLimit';
import type { DaPaMetricItem } from '@/types/tools';

function hasAnyMetric(item: DaPaMetricItem): boolean {
  return (
    item.domain_authority !== null ||
    item.home_page_authority !== null ||
    item.linking_root_domains !== null ||
    item.ranking_keywords !== null ||
    item.spam_score !== null
  );
}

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
    return NextResponse.json(
      { error: 'No valid domains were provided.' },
      { status: 400 },
    );
  }

  if (uniqueDomains.length > MAX_DA_PA_DOMAINS) {
    return NextResponse.json(
      { error: `Maximum ${MAX_DA_PA_DOMAINS} unique domains allowed per request.` },
      { status: 400 },
    );
  }

  const clientIp = extractToolClientIp(req);
  const rate = checkDaPaRateLimit(clientIp);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Too many requests. Please wait a moment before checking again.' },
      {
        status: 429,
        headers: { 'Retry-After': String(rate.retryAfterSec) },
      },
    );
  }

  const cooldown = checkToolUsageLimit(req, 'da-pa-checker');
  if (!cooldown.allowed) {
    return createToolCooldownResponse('da-pa-checker', cooldown);
  }

  const secret = process.env.RECAPTCHA_SECRET_KEY ?? '';
  if (!secret) {
    return NextResponse.json(
      { error: 'reCAPTCHA secret key is not configured.' },
      { status: 500 },
    );
  }

  const captchaOk = await verifyRecaptcha(secret, captchaToken, clientIp === 'unknown' ? undefined : clientIp);
  if (!captchaOk) {
    return NextResponse.json({ error: 'reCAPTCHA verification failed.' }, { status: 403 });
  }

  const cachedByDomain = new Map<string, DaPaMetricItem>();
  const missingDomains: string[] = [];

  for (const domain of uniqueDomains) {
    const cached = getCachedDaPaMetric(domain);
    if (cached) {
      cachedByDomain.set(domain, cached);
    } else {
      missingDomains.push(domain);
    }
  }

  try {
    if (missingDomains.length > 0) {
      const freshItems = await fetchDaPaMetricsFromApify(missingDomains);
      for (const item of freshItems) {
        cachedByDomain.set(item.domain, item);
        if (hasAnyMetric(item)) {
          setCachedDaPaMetric(item);
        }
      }
    }

    const results = uniqueDomains.map((domain) => cachedByDomain.get(domain)!);
    const res = NextResponse.json({
      results,
      cachedCount: uniqueDomains.length - missingDomains.length,
    });
    const recorded = recordToolUsage(req, res, 'da-pa-checker');
    return NextResponse.json(
      {
        results,
        cachedCount: uniqueDomains.length - missingDomains.length,
        nextAvailableAt: recorded.nextAvailableAt,
      },
      { headers: res.headers },
    );
  } catch (err) {
    if (err instanceof DaPaProviderError) {
      console.error('da-pa-check: provider error', err.status, err.message);
      return NextResponse.json(
        {
          error:
            err.status === 500
              ? 'DA/PA service is not configured on the server.'
              : err.status === 504
                ? 'DA/PA check timed out. Please try fewer domains or retry.'
                : 'Unable to fetch DA/PA metrics right now. Please try again.',
        },
        { status: err.status },
      );
    }
    console.error('da-pa-check: unexpected failure', err);
    return NextResponse.json(
      { error: 'Unable to fetch DA/PA metrics right now. Please try again.' },
      { status: 502 },
    );
  }
}
