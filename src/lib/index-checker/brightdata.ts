import "server-only";
import type { BrightDataCheckResult, BrightDataResultItem } from '@/types/tools';

const BRIGHTDATA_REQUEST_URL = 'https://api.brightdata.com/request';
const BRIGHTDATA_TIMEOUT_MS = 30_000;
const MAX_MAPPED_RESULTS = 10;

function mapResultLink(rawLink: unknown, fallbackHost: string): { link: string | null; displayUrl: string } {
  if (typeof rawLink === 'string') {
    const trimmed = rawLink.trim();
    if (/^https?:\/\//i.test(trimmed)) {
      try {
        const parsed = new URL(trimmed);
        if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
          return { link: parsed.toString(), displayUrl: parsed.toString() };
        }
      } catch {
        // Fall through to fallback display
      }
    }
  }
  return {
    link: null,
    displayUrl: fallbackHost ? `${fallbackHost} (indexed page)` : 'Indexed page',
  };
}

export async function checkUrlAgainstBrightData(url: string): Promise<BrightDataCheckResult> {
  const apiKey = process.env.BRIGHTDATA_API_KEY;
  if (!apiKey) {
    throw new Error('BRIGHTDATA_API_KEY is not configured');
  }

  const zone = process.env.BRIGHTDATA_ZONE ?? 'index_checker';
  const query = `site:${url}`;

  let fallbackHost = '';
  try {
    fallbackHost = new URL(url).hostname.replace(/^www\./i, '');
  } catch {
    fallbackHost = '';
  }

  // Bright Data returns structured JSON when the target URL carries
  // `brd_json=1` (the `format: "raw"` request option is overridden this way).
  const targetUrl = `https://www.google.com/search?q=${encodeURIComponent(query)}&brd_json=1`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), BRIGHTDATA_TIMEOUT_MS);

  try {
    const response = await fetch(BRIGHTDATA_REQUEST_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        zone,
        url: targetUrl,
        format: 'raw',
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`Bright Data returned HTTP ${response.status}`);
    }

    const data = (await response.json()) as {
      general?: { query?: string };
      organic?: Array<{
        title?: string;
        link?: string;
        description?: string;
        global_rank?: number;
      }>;
    };

    const organic = Array.isArray(data?.organic) ? data.organic : [];
    const results: BrightDataResultItem[] = organic
      .slice(0, MAX_MAPPED_RESULTS)
      .map((item, idx) => {
        const { link, displayUrl } = mapResultLink(item?.link, fallbackHost);
        const rawTitle = typeof item?.title === 'string' ? item.title.trim() : '';
        const rawDesc = typeof item?.description === 'string' ? item.description.trim() : '';
        const rank =
          typeof item?.global_rank === 'number' && Number.isFinite(item.global_rank)
            ? item.global_rank
            : idx + 1;

        return {
          rank,
          title: rawTitle || '(Untitled page)',
          link,
          displayUrl,
          description: rawDesc,
        };
      });

    return {
      checkedUrl: url,
      query: typeof data?.general?.query === 'string' && data.general.query ? data.general.query : query,
      indexed: organic.length > 0,
      count: organic.length,
      results,
    };
  } finally {
    clearTimeout(timeout);
  }
}
