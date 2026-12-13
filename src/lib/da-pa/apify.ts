import 'server-only';
import { normalizeDaPaDomain } from '@/lib/da-pa/domains';
import type { DaPaMetricItem } from '@/types/tools';

const APIFY_BASE_URL = 'https://api.apify.com/v2/acts';
const DEFAULT_ACTOR_ID = 'omkar-cloud/moz-domain-authority-checker';
const APIFY_TIMEOUT_MS = 45_000;

export class DaPaProviderError extends Error {
  status: number;

  constructor(message: string, status = 502) {
    super(message);
    this.name = 'DaPaProviderError';
    this.status = status;
  }
}

function toNullableNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value.trim());
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function toNullableUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(/^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

export function emptyDaPaMetric(domain: string): DaPaMetricItem {
  return {
    domain,
    domain_authority: null,
    home_page_authority: null,
    linking_root_domains: null,
    ranking_keywords: null,
    spam_score: null,
    link: null,
  };
}

export function normalizeApifyDaPaItem(
  raw: Record<string, unknown>,
  fallbackDomain?: string,
): DaPaMetricItem | null {
  const rawDomain =
    (typeof raw.domain === 'string' && raw.domain) ||
    (typeof raw.url === 'string' && raw.url) ||
    (typeof raw.link === 'string' && raw.link) ||
    fallbackDomain ||
    '';

  const domain = normalizeDaPaDomain(rawDomain);
  if (!domain) return null;

  return {
    domain,
    domain_authority: toNullableNumber(raw.domain_authority ?? raw.domainAuthority ?? raw.da),
    home_page_authority: toNullableNumber(
      raw.home_page_authority ?? raw.homePageAuthority ?? raw.page_authority ?? raw.pageAuthority ?? raw.pa,
    ),
    linking_root_domains: toNullableNumber(
      raw.linking_root_domains ?? raw.linkingRootDomains ?? raw.referring_domains ?? raw.referringDomains,
    ),
    ranking_keywords: toNullableNumber(raw.ranking_keywords ?? raw.rankingKeywords),
    spam_score: toNullableNumber(raw.spam_score ?? raw.spamScore),
    link: toNullableUrl(raw.link ?? raw.url),
  };
}

export function formatApifyActorId(actorId: string): string {
  return actorId.trim().replace(/\//g, '~');
}

export async function fetchDaPaMetricsFromApify(domains: string[]): Promise<DaPaMetricItem[]> {
  if (domains.length === 0) return [];

  const token = process.env.APIFY_API_TOKEN?.trim();
  if (!token) {
    throw new DaPaProviderError('APIFY_API_TOKEN is not configured.', 500);
  }

  const actorId = process.env.APIFY_DA_PA_ACTOR_ID?.trim() || DEFAULT_ACTOR_ID;
  const apiActorId = formatApifyActorId(actorId);
  const endpoint = `${APIFY_BASE_URL}/${apiActorId}/run-sync-get-dataset-items`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), APIFY_TIMEOUT_MS);

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ domains }),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new DaPaProviderError(`Apify returned HTTP ${response.status}.`, 502);
    }

    const payload = (await response.json()) as unknown;
    if (!Array.isArray(payload)) {
      throw new DaPaProviderError('Unexpected response format from Apify.', 502);
    }

    const byDomain = new Map<string, DaPaMetricItem>();
    for (let i = 0; i < payload.length; i += 1) {
      const entry = payload[i];
      if (!entry || typeof entry !== 'object') continue;
      const normalized = normalizeApifyDaPaItem(
        entry as Record<string, unknown>,
        domains[i],
      );
      if (normalized && !byDomain.has(normalized.domain)) {
        byDomain.set(normalized.domain, normalized);
      }
    }

    return domains.map((domain) => byDomain.get(domain) ?? emptyDaPaMetric(domain));
  } catch (err) {
    if (err instanceof DaPaProviderError) throw err;
    if (err instanceof Error && err.name === 'AbortError') {
      throw new DaPaProviderError('DA/PA provider request timed out.', 504);
    }
    throw new DaPaProviderError('Failed to fetch DA/PA metrics.', 502);
  } finally {
    clearTimeout(timeout);
  }
}
