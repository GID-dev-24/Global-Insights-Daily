import 'server-only';
import { MAX_DA_PA_DOMAINS, normalizeDaPaDomain } from '@/lib/da-pa/domains';
import type {
  TrafficAiOverview,
  TrafficAiSource,
  TrafficChannelsPercent,
  TrafficCheckItem,
  TrafficCountryRank,
  TrafficMonthlyPoint,
  TrafficTopCountryShare,
  TrafficTopKeyword,
} from '@/types/tools';

const APIFY_BASE_URL = 'https://api.apify.com/v2/acts';
const DEFAULT_TRAFFIC_ACTOR_ID = 'meka.im/similarweb-scraper';
const APIFY_TIMEOUT_MS = 60_000;

export class TrafficProviderError extends Error {
  status: number;

  constructor(message: string, status = 502) {
    super(message);
    this.name = 'TrafficProviderError';
    this.status = status;
  }
}

function toNullableString(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

function toNullableNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '') {
    const cleaned = value.trim().replace(/,/g, '');
    const parsed = Number(cleaned);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function toProportionPercent(value: unknown): number | null {
  const num = toNullableNumber(value);
  if (num === null) return null;
  // Meka returns decimal proportions (0..1) for bounceRate and trafficSources.
  const pct = num <= 1 ? num * 100 : num;
  return Math.round(pct * 10) / 10;
}

function emptyChannels(): TrafficChannelsPercent {
  return {
    organicSearch: null,
    paidSearch: null,
    direct: null,
    referral: null,
    social: null,
    email: null,
    aiReferrals: null,
  };
}

export function emptyTrafficItem(domain: string): TrafficCheckItem {
  return {
    domain,
    title: null,
    description: null,
    category: null,
    globalRank: null,
    countryRank: null,
    categoryRank: null,
    visits: null,
    bounceRatePercent: null,
    pagesPerVisit: null,
    timeOnSiteSeconds: null,
    estimatedMonthlyVisits: [],
    trafficSources: emptyChannels(),
    topCountryShares: [],
    topKeywords: [],
    keywordVolumes: {},
    aiTraffic: null,
    snapshotDate: null,
    dataAvailable: false,
    isDataFromGA: false,
  };
}

function normalizeCountryRank(raw: unknown): TrafficCountryRank | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const Country = toNullableString(obj.Country ?? obj.country);
  const CountryCode = toNullableString(obj.CountryCode ?? obj.countryCode);
  const Rank = toNullableNumber(obj.Rank ?? obj.rank);
  if (Country === null && CountryCode === null && Rank === null) return null;
  return { Country, CountryCode, Rank };
}

function normalizeCategoryRank(raw: unknown): number | null {
  if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    return toNullableNumber(obj.Rank ?? obj.rank);
  }
  return toNullableNumber(raw);
}

function normalizeMonthlyVisits(raw: unknown): TrafficMonthlyPoint[] {
  if (!raw || typeof raw !== 'object') return [];
  const entries: TrafficMonthlyPoint[] = [];

  if (Array.isArray(raw)) {
    for (const item of raw) {
      if (!item || typeof item !== 'object') continue;
      const obj = item as Record<string, unknown>;
      const date = toNullableString(obj.date ?? obj.month);
      const visits = toNullableNumber(obj.visits ?? obj.value);
      if (date && visits !== null) entries.push({ date, visits });
    }
  } else {
    for (const [date, val] of Object.entries(raw as Record<string, unknown>)) {
      const visits = toNullableNumber(val);
      if (date && visits !== null) entries.push({ date, visits });
    }
  }

  return entries
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-3);
}

function normalizeTrafficSources(raw: unknown, aiShareFallback: number | null): TrafficChannelsPercent {
  if (!raw || typeof raw !== 'object') {
    return {
      ...emptyChannels(),
      aiReferrals: aiShareFallback,
    };
  }
  const obj = raw as Record<string, unknown>;
  return {
    organicSearch: toProportionPercent(obj.organicSearch ?? obj.OrganicSearch ?? obj['Organic Search'] ?? obj.Search),
    paidSearch: toProportionPercent(obj.paidSearch ?? obj.PaidSearch ?? obj['Paid Search'] ?? obj['Paid Referrals']),
    direct: toProportionPercent(obj.direct ?? obj.Direct),
    referral: toProportionPercent(obj.referral ?? obj.Referral ?? obj.Referrals),
    social: toProportionPercent(obj.social ?? obj.Social),
    email: toProportionPercent(obj.email ?? obj.Email ?? obj.Mail),
    aiReferrals:
      toProportionPercent(obj.aiReferrals ?? obj.ai ?? obj.AI ?? obj['AI Referrals']) ?? aiShareFallback,
  };
}

function normalizeTopCountries(raw: unknown): TrafficTopCountryShare[] {
  if (!Array.isArray(raw)) return [];
  const list: TrafficTopCountryShare[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') continue;
    const obj = entry as Record<string, unknown>;
    const country =
      toNullableString(obj.country ?? obj.Country ?? obj.name) ??
      toNullableString(obj.countryCode ?? obj.CountryCode) ??
      'Unknown';
    const countryCode = toNullableString(obj.countryCode ?? obj.CountryCode);
    const sharePercent = toProportionPercent(obj.value ?? obj.Value ?? obj.share ?? obj.Share);
    if (sharePercent !== null) {
      list.push({ country, countryCode, sharePercent });
    }
  }
  return list.slice(0, 10);
}

function normalizeKeywordVolumes(raw: unknown): Record<string, number> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const num = toNullableNumber(v);
    if (k.trim() && num !== null) {
      out[k.trim()] = num;
    }
  }
  return out;
}

function normalizeTopKeywords(raw: unknown, volumes: Record<string, number>): TrafficTopKeyword[] {
  if (!Array.isArray(raw)) return [];
  const out: TrafficTopKeyword[] = [];
  for (const entry of raw) {
    if (typeof entry === 'string') {
      const kw = entry.trim();
      if (kw) {
        out.push({
          keyword: kw,
          volume: volumes[kw] ?? null,
          cpc: null,
          estimatedValue: null,
        });
      }
      continue;
    }
    if (!entry || typeof entry !== 'object') continue;
    const obj = entry as Record<string, unknown>;
    const kw = toNullableString(obj.keyword ?? obj.name ?? obj.Name ?? obj.term);
    if (!kw) continue;
    out.push({
      keyword: kw,
      volume: toNullableNumber(obj.volume ?? obj.Volume) ?? volumes[kw] ?? null,
      cpc: toNullableNumber(obj.cpc ?? obj.Cpc),
      estimatedValue: toNullableNumber(obj.estimatedValue ?? obj.EstimatedValue),
    });
  }
  return out.slice(0, 10);
}

function normalizeAiTraffic(raw: unknown): TrafficAiOverview | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const available = obj.available === true;
  const visits = toNullableNumber(obj.visits);
  const sharePercent = toProportionPercent(obj.share);

  const sources: TrafficAiSource[] = [];
  if (Array.isArray(obj.sources)) {
    for (const s of obj.sources) {
      if (!s || typeof s !== 'object') continue;
      const item = s as Record<string, unknown>;
      const name = toNullableString(item.name ?? item.source ?? item.domain);
      if (!name) continue;
      sources.push({
        name,
        visits: toNullableNumber(item.visits),
        sharePercent: toProportionPercent(item.share),
      });
    }
  }

  const prompts: string[] = [];
  if (Array.isArray(obj.prompts)) {
    for (const p of obj.prompts) {
      const text =
        typeof p === 'string'
          ? toNullableString(p)
          : p && typeof p === 'object'
            ? toNullableString((p as Record<string, unknown>).prompt ?? (p as Record<string, unknown>).text)
            : null;
      if (text) prompts.push(text);
    }
  }

  return {
    available,
    visits,
    sharePercent,
    sources,
    prompts,
  };
}

export function normalizeMekaTrafficItem(
  raw: Record<string, unknown>,
  fallbackDomain?: string,
): TrafficCheckItem | null {
  const rawDomain = toNullableString(raw.domain) ?? fallbackDomain ?? '';
  const domain = normalizeDaPaDomain(rawDomain);
  if (!domain) return null;

  // Strictly require dataAvailable === true; missing/null/false => unavailable.
  const dataAvailable = raw.dataAvailable === true;
  const aiTraffic = normalizeAiTraffic(raw.aiTraffic);
  const aiShareFallback =
    aiTraffic && aiTraffic.available ? aiTraffic.sharePercent : null;

  const keywordVolumes = normalizeKeywordVolumes(raw.keywordVolumes);
  const topKeywords = normalizeTopKeywords(raw.topKeywords, keywordVolumes);

  const base: TrafficCheckItem = {
    domain,
    title: toNullableString(raw.title),
    description: toNullableString(raw.description),
    category: toNullableString(raw.category),
    globalRank: dataAvailable ? toNullableNumber(raw.globalRank) : null,
    countryRank: dataAvailable ? normalizeCountryRank(raw.countryRank) : null,
    categoryRank: dataAvailable ? normalizeCategoryRank(raw.categoryRank) : null,
    visits: dataAvailable ? toNullableNumber(raw.visits) : null,
    bounceRatePercent: dataAvailable ? toProportionPercent(raw.bounceRate) : null,
    pagesPerVisit: dataAvailable ? toNullableNumber(raw.pagesPerVisit) : null,
    timeOnSiteSeconds: dataAvailable ? toNullableNumber(raw.timeOnSite) : null,
    estimatedMonthlyVisits: dataAvailable
      ? normalizeMonthlyVisits(raw.estimatedMonthlyVisits)
      : [],
    trafficSources: dataAvailable
      ? normalizeTrafficSources(raw.trafficSources, aiShareFallback)
      : emptyChannels(),
    topCountryShares: dataAvailable ? normalizeTopCountries(raw.topCountryShares) : [],
    topKeywords: dataAvailable ? topKeywords : [],
    keywordVolumes: dataAvailable ? keywordVolumes : {},
    aiTraffic,
    snapshotDate: toNullableString(raw.snapshotDate),
    dataAvailable,
    isDataFromGA: raw.isDataFromGA === true,
  };

  return base;
}

export function formatMekaActorId(actorId: string): string {
  return actorId.trim().replace(/\//g, '~');
}

export async function fetchTrafficMetricsFromMeka(domains: string[]): Promise<TrafficCheckItem[]> {
  if (domains.length === 0) return [];

  const token = process.env.APIFY_API_TOKEN?.trim();
  if (!token) {
    throw new TrafficProviderError('APIFY_API_TOKEN is not configured.', 500);
  }

  const actorId = process.env.APIFY_TRAFFIC_ACTOR_ID?.trim() || DEFAULT_TRAFFIC_ACTOR_ID;
  const apiActorId = formatMekaActorId(actorId);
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
      body: JSON.stringify({
        domains: domains.slice(0, MAX_DA_PA_DOMAINS),
        maxDomains: MAX_DA_PA_DOMAINS,
        maxConcurrency: 2,
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new TrafficProviderError(`Apify returned HTTP ${response.status}.`, 502);
    }

    const payload = (await response.json()) as unknown;
    if (!Array.isArray(payload)) {
      throw new TrafficProviderError('Unexpected response format from Apify.', 502);
    }

    const byDomain = new Map<string, TrafficCheckItem>();
    for (let i = 0; i < payload.length; i += 1) {
      const entry = payload[i];
      if (!entry || typeof entry !== 'object') continue;
      const normalized = normalizeMekaTrafficItem(
        entry as Record<string, unknown>,
        domains[i],
      );
      if (normalized && !byDomain.has(normalized.domain)) {
        byDomain.set(normalized.domain, normalized);
      }
    }

    return domains.map((domain) => byDomain.get(domain) ?? emptyTrafficItem(domain));
  } catch (err) {
    if (err instanceof TrafficProviderError) throw err;
    if (err instanceof Error && err.name === 'AbortError') {
      throw new TrafficProviderError('Traffic provider request timed out.', 504);
    }
    throw new TrafficProviderError('Failed to fetch website traffic metrics.', 502);
  } finally {
    clearTimeout(timeout);
  }
}
