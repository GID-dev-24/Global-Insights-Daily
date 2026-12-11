import { escapeXml, isBlockedHostname, MAX_RESPONSE_BYTES, MAX_REQUEST_TIMEOUT_MS } from '@/lib/tools/sitemap-security';

const SITEMAP_INDEX_PATH = '/sitemap_index.xml';

const FRONTEND_BASE = 'https://globalinsightsdaily.com';

export function getFrontendBase(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? FRONTEND_BASE).replace(/\/+$/, '');
}

export function getCmsHost(cmsBase: string): string {
  try {
    return new URL(cmsBase).hostname;
  } catch {
    return '';
  }
}

export function rewriteLocUrls(xml: string, cmsBase: string): string {
  const cmsHost = getCmsHost(cmsBase);
  if (!cmsHost) return xml;

  const frontendBase = getFrontendBase();
  const escapedHost = cmsHost.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const locRegex = new RegExp(
    `<loc>(https?:\\/\\/${escapedHost}[^<]*)<\\/loc>`,
    'gi',
  );

  return xml.replace(locRegex, (_match, url: string) => {
    let path = url;
    try {
      const parsed = new URL(url);
      path = parsed.pathname + parsed.search;
    } catch {
      return _match;
    }
    const normalizedPath = path.replace(/\/+$/, '') || '/';
    return `<loc>${escapeXml(frontendBase + normalizedPath)}</loc>`;
  });
}

export async function fetchCmsSitemapIndex(cmsBase: string): Promise<string> {
  const cmsHost = getCmsHost(cmsBase);
  if (!cmsHost) {
    throw new Error('CMS base URL is not configured.');
  }

  if (isBlockedHostname(cmsHost)) {
    throw new Error('CMS host is blocked by SSRF policy.');
  }

  const targetUrl = `${cmsBase}${SITEMAP_INDEX_PATH}`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), MAX_REQUEST_TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(targetUrl, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'GlobalInsightsDaily-SitemapProxy/1.0',
        Accept: 'application/xml, text/xml, */*',
      },
      redirect: 'follow',
    } as RequestInit);
  } catch (err) {
    clearTimeout(timeoutId);
    if (err instanceof Error && (err.name === 'TimeoutError' || err.name === 'AbortError')) {
      throw new Error(`CMS sitemap request timed out after ${MAX_REQUEST_TIMEOUT_MS}ms.`);
    }
    throw new Error('Failed to fetch CMS sitemap index.');
  } finally {
    clearTimeout(timeoutId);
  }

  if (!response.ok) {
    const body = await response.text().catch(() => '');
    throw new Error(`CMS sitemap returned HTTP ${response.status}${body ? `: ${body.slice(0, 200)}` : ''}.`);
  }

  const contentLength = response.headers.get('content-length');
  if (contentLength) {
    const size = Number.parseInt(contentLength, 10);
    if (Number.isFinite(size) && size > MAX_RESPONSE_BYTES) {
      throw new Error('CMS sitemap response exceeds maximum allowed size.');
    }
  }

  const text = await response.text();
  if (text.length > MAX_RESPONSE_BYTES) {
    throw new Error('CMS sitemap response exceeds maximum allowed size.');
  }

  return text;
}
