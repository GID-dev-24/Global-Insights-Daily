import {
  MAX_RESPONSE_BYTES,
  MAX_REQUEST_TIMEOUT_MS,
  isBlockedResolvedIp,
  isHtmlContentType,
  validateAndNormalizeUrl,
} from '@/lib/tools/sitemap-security';
import type { GoogleIndexReport, GoogleIndexResultRow, GoogleIndexStatus } from '@/types/tools';

// Delay between sequential Google search checks (requirement: small delay between checks).
const CHECK_DELAY_MS = 500;

// Markers that indicate Google served a block/consent/error page rather than a
// normal search results page.
const GOOGLE_BLOCK_MARKERS = [
  'unusual traffic',
  "sorry, you've turned off javascript",
  'before you continue to google',
  'enablejs',
  'httpservice',
];

// Markers that indicate a normal Google search results page.
const GOOGLE_RESULTS_PAGE_MARKERS = [
  ' - google search',
  'did not match any documents',
  'class="g"',
  'class="rc"',
  'class="s"',
];

const GOOGLE_SEARCH_URL = 'https://www.google.com/search';

const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36';

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function normalizeForComparison(url: string): string | null {
  try {
    const parsed = new URL(url);
    return `${parsed.origin}${parsed.pathname.replace(/\/+$/, '') || '/'}${parsed.search}`;
  } catch {
    return null;
  }
}

function isSameUrl(a: string, b: string): boolean {
  const na = normalizeForComparison(a);
  const nb = normalizeForComparison(b);
  if (!na || !nb) return false;
  return na === nb;
}

function looksLikeNormalGoogleResultsPage(html: string): boolean {
  const lower = html.toLowerCase();
  for (const marker of GOOGLE_BLOCK_MARKERS) {
    if (lower.includes(marker)) return false;
  }
  for (const marker of GOOGLE_RESULTS_PAGE_MARKERS) {
    if (lower.includes(marker)) return true;
  }
  return false;
}

function extractGoogleResultUrls(html: string): string[] {
  const urls: string[] = [];
  const seen = new Set<string>();
  const urlRegex = /href="\/url\?q=([^"&]+)"/g;
  let match: RegExpExecArray | null;
  while ((match = urlRegex.exec(html)) !== null) {
    try {
      const decoded = decodeURIComponent(match[1].replace(/\+/g, ' '));
      if (decoded && !seen.has(decoded)) {
        seen.add(decoded);
        urls.push(decoded);
      }
    } catch {
      // ignore malformed href values
    }
  }
  return urls;
}

async function fetchGoogleSearchHtml(targetUrl: string): Promise<string> {
  const searchUrl = `${GOOGLE_SEARCH_URL}?q=${encodeURIComponent(targetUrl)}`;

  let response: Response;
  try {
    response = await fetch(searchUrl, {
      signal: AbortSignal.timeout(MAX_REQUEST_TIMEOUT_MS),
      headers: {
        'User-Agent': USER_AGENT,
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
      },
      redirect: 'follow',
    });
  } catch {
    throw new Error('Google search request failed');
  }

  if (!response.ok) {
    throw new Error(`Google search returned HTTP ${response.status}`);
  }

  if (!isHtmlContentType(response.headers.get('content-type'))) {
    throw new Error('Google search response is not HTML');
  }

  const contentLength = response.headers.get('content-length');
  if (contentLength) {
    const size = Number.parseInt(contentLength, 10);
    if (Number.isFinite(size) && size > MAX_RESPONSE_BYTES) {
      throw new Error('Google search response exceeds maximum allowed size');
    }
  }

  const text = await response.text();
  if (text.length > MAX_RESPONSE_BYTES) {
    throw new Error('Google search response exceeds maximum allowed size');
  }

  return text;
}

async function assertSafeTargetUrl(rawUrl: string): Promise<string> {
  // Throws on invalid or blocked URLs (SSRF protection).
  const normalized = validateAndNormalizeUrl(rawUrl);

  const parsed = new URL(normalized);
  if (await isBlockedResolvedIp(parsed.hostname)) {
    throw new Error('Blocked target hostname');
  }

  return normalized;
}

export async function checkSingleUrlInGoogle(rawUrl: string): Promise<GoogleIndexStatus> {
  try {
    const targetUrl = await assertSafeTargetUrl(rawUrl);

    const html = await fetchGoogleSearchHtml(targetUrl);

    if (!looksLikeNormalGoogleResultsPage(html)) {
      return 'Unable to Verify';
    }

    const resultUrls = extractGoogleResultUrls(html);
    const found = resultUrls.some((resultUrl) => isSameUrl(resultUrl, targetUrl));
    return found ? 'Found in Google' : 'Not Found in Search Results';
  } catch {
    return 'Unable to Verify';
  }
}

export interface GoogleIndexCheckItem {
  url: string;
  domain: string;
}

export async function runGoogleIndexCheck(
  items: GoogleIndexCheckItem[],
): Promise<GoogleIndexReport> {
  const rows: GoogleIndexResultRow[] = [];

  for (let i = 0; i < items.length; i++) {
    if (i > 0) {
      await sleep(CHECK_DELAY_MS);
    }
    let status: GoogleIndexStatus;
    try {
      status = await checkSingleUrlInGoogle(items[i].url);
    } catch {
      status = 'Unable to Verify';
    }
    rows.push({
      id: `idx-${i}`,
      url: items[i].url,
      domain: items[i].domain,
      status,
    });
  }

  const summary = {
    total: rows.length,
    found: rows.filter((r) => r.status === 'Found in Google').length,
    notFound: rows.filter((r) => r.status === 'Not Found in Search Results').length,
    unableVerify: rows.filter((r) => r.status === 'Unable to Verify').length,
  };

  return { rows, summary };
}
