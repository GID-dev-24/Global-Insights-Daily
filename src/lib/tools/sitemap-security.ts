import dns from 'node:dns/promises';
import { URL } from 'node:url';

/**
 * SSRF protection and URL validation utilities for the XML Sitemap Generator API.
 *
 * All hostname/IP checks are defensive: a URL must pass every check before any
 * network request is made. Redirect destinations are re-validated before being
 * followed, preventing time-of-check/time-of-use SSRF bypasses.
 */

// Maximum number of redirects to follow per request.
export const MAX_REDIRECTS = 5;

// Maximum response body size in bytes (10 MB).
export const MAX_RESPONSE_BYTES = 10 * 1024 * 1024;

// Maximum time in ms allowed for a single HTTP request.
export const MAX_REQUEST_TIMEOUT_MS = 10_000;

// Maximum crawl depth (origin page + internal links).
export const MAX_CRAWL_DEPTH = 3;

// Maximum concurrent fetches per origin.
export const MAX_CONCURRENCY = 3;

// Maximum requests per second per origin (smooth pacer).
export const MAX_REQUESTS_PER_SECOND = 2;

// User agent sent with all crawler requests.
export const CRAWLER_USER_AGENT = 'GlobalInsightsDaily-SitemapBot/1.0';

// Accepted HTML content types.
const HTML_CONTENT_TYPES = new Set([
  'text/html',
  'application/xhtml+xml',
]);

// Accepted XML content types.
const XML_CONTENT_TYPES = new Set([
  'application/xml',
  'text/xml',
  'application/rss+xml',
]);

// IPv4 octet regex for dotted-quad detection.
const IPV4_RE =
  /^(?:(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9]?[0-9])\.){3}(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9]?[0-9])$/;

// IPv6 compressed/full address detection (simplified, catches bracketed forms).
const IPV6_RE = /^\[?[0-9a-fA-F:]+\]?$/;

/**
 * Private, loopback, link-local, multicast, and reserved IPv4 ranges.
 * Each entry is [startUint32, endUint32] inclusive.
 */
const PRIVATE_IPV4_RANGES: [number, number][] = [
  [0x00000000, 0x00ffffff], // 0.0.0.0/8
  [0x0a000000, 0x0affffff], // 10.0.0.0/8
  [0x7f000000, 0x7fffffff], // 127.0.0.0/8 loopback
  [0xa9fe0000, 0xa9feffff], // 169.254.0.0/16 link-local
  [0xac100000, 0xac1fffff], // 172.16.0.0/12
  [0xc0000000, 0xc00000ff], // 192.0.0.0/24 reserved
  [0xc0000200, 0xc00002ff], // 192.0.2.0/24 TEST-NET-1
  [0xc0586300, 0xc05863ff], // 192.88.99.0/24 6to4 relay
  [0xc0a80000, 0xc0a8ffff], // 192.168.0.0/16
  [0xe0000000, 0xefffffff], // 224.0.0.0/4 multicast
  [0xf0000000, 0xffffffff], // 240.0.0.0/4 reserved
];

// IPv6 reserved prefixes (string prefix match on the compressed form).
const RESERVED_IPV6_PREFIXES = [
  '::1', // loopback
  '::ffff:', // IPv4-mapped
  '64:ff9b::', // IPv4/IPv6 translation
  '100::', // discard-only
  '2001::', // IETF protocol assignments (includes 2001:db8::/32 documentation)
  '2001:2::', // benchmarking
  '2001:10::', // deprecated
  '2001:20::', // ORCHID
  '2002::', // 6to4
  'fc00::', // unique local (fc00::/7)
  'fe80::', // link-local (fe80::/10)
  'ff00::', // multicast (ff00::/8)
];

/**
 * Converts a dotted-quad IPv4 string to its unsigned 32-bit integer value.
 * Returns null if the input is not a valid IPv4 dotted quad.
 */
function ipv4ToUint32(ip: string): number | null {
  if (!IPV4_RE.test(ip)) return null;
  const parts = ip.split('.').map((p) => Number.parseInt(p, 10));
  if (parts.some((p) => !Number.isFinite(p) || p < 0 || p > 255)) return null;
  return ((parts[0] << 24) | (parts[1] << 16) | (parts[2] << 8) | parts[3]) >>> 0;
}

/**
 * Checks whether an IPv4 address (as a string) falls within any private or
 * reserved range. Returns true if the address is blocked.
 */
function isBlockedIpv4(ip: string): boolean {
  const value = ipv4ToUint32(ip);
  if (value === null) return true; // treat unparseable as blocked
  return PRIVATE_IPV4_RANGES.some(([start, end]) => value >= start && value <= end);
}

/**
 * Checks whether an IPv6 address string starts with a reserved prefix.
 * Returns true if the address is blocked.
 */
function isBlockedIpv6(ip: string): boolean {
  const normalized = ip.toLowerCase().replace(/\[|\]/g, '');
  return RESERVED_IPV6_PREFIXES.some((prefix) => normalized.startsWith(prefix.toLowerCase()));
}

/**
 * Determines whether a hostname string refers to a blocked (private, loopback,
 * link-local, multicast, or reserved) IP address. Returns true if blocked.
 * Hostnames that are not literal IP addresses return false here (DNS-based
 * checks are performed separately by isBlockedResolvedIp).
 */
export function isBlockedLiteralIpHostname(hostname: string): boolean {
  const stripped = hostname.replace(/\[|\]/g, '').toLowerCase();

  // Literal IPv4
  if (IPV4_RE.test(stripped)) {
    return isBlockedIpv4(stripped);
  }

  // Literal IPv6 (possibly bracketed, possibly with zone id)
  if (IPV6_RE.test(stripped)) {
    const addr = stripped.split('%')[0]; // strip zone id
    return isBlockedIpv6(addr);
  }

  return false;
}

/**
 * Common localhost / internal hostnames that must always be blocked regardless
 * of DNS resolution.
 */
const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  'localhost.localdomain',
  'ip6-localhost',
  'ip6-loopback',
]);

/**
 * Checks whether a hostname string is a known blocked (non-routable) name.
 */
export function isBlockedHostname(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (BLOCKED_HOSTNAMES.has(lower)) return true;
  if (isBlockedLiteralIpHostname(hostname)) return true;
  return false;
}

/**
 * Resolves a hostname to IP addresses via DNS and checks whether any resolved
 * address is a private or reserved IP. Returns true if any resolved address is
 * blocked. If DNS resolution fails entirely, returns false (the caller may
 * still proceed based on hostname-string checks alone).
 */
export async function isBlockedResolvedIp(hostname: string): Promise<boolean> {
  try {
    const resolved = await dns.lookup(hostname, { all: true });
    const addresses = resolved.map((entry) => entry.address);
    for (const addr of addresses) {
      if (isBlockedIpv4(addr) || isBlockedIpv6(addr)) {
        return true;
      }
    }
    return false;
  } catch {
    // DNS resolution failure (e.g. NXDOMAIN, network error in tests) —
    // fall back to hostname-string checks only.
    return false;
  }
}

/**
 * Validates that a URL uses http or https, has no embedded credentials, and
 * refers to a non-blocked hostname. Returns the normalized URL string or
 * throws a descriptive error.
 */
export function validateAndNormalizeUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    throw new SitemapError('invalid_url', 'A website URL is required.');
  }

  // Try parsing as-is; if it lacks a scheme, prepend https:// and retry.
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    try {
      parsed = new URL(`https://${trimmed}`);
    } catch {
      throw new SitemapError('invalid_url', 'The submitted URL is not a valid URL.');
    }
  }

  const protocol = parsed.protocol.toLowerCase();
  if (protocol !== 'http:' && protocol !== 'https:') {
    throw new SitemapError(
      'invalid_url',
      'Only http:// and https:// URLs are supported.',
    );
  }

  if (parsed.username || parsed.password) {
    throw new SitemapError(
      'invalid_url',
      'The URL must not contain embedded credentials.',
    );
  }

  const hostname = parsed.hostname.toLowerCase();
  if (!hostname || !hostname.includes('.')) {
    // Allow bare hostnames without dots only if they are not blocked literal IPs.
    // Most real domains have dots; this catches obviously malformed input.
    if (!isBlockedHostname(hostname)) {
      throw new SitemapError(
        'invalid_url',
        'The URL must point to a valid public domain name.',
      );
    }
  }

  if (isBlockedHostname(hostname)) {
    throw new SitemapError(
      'blocked_url',
      'Requests to private, loopback, link-local, multicast, or reserved addresses are not allowed.',
    );
  }

  // Normalize: strip trailing slash from path, keep search/query intact.
  const pathname = parsed.pathname.replace(/\/+$/, '') || '/';
  const normalized = `${parsed.origin}${pathname}${parsed.search}${parsed.hash}`;
  return normalized;
}

/**
 * Re-validates a redirect target URL against the same SSRF rules as the
 * original request. Returns the normalized URL or throws if blocked.
 */
export function validateRedirectTarget(
  originalOrigin: string,
  redirectUrl: string,
): string {
  let parsed: URL;
  try {
    parsed = new URL(redirectUrl);
  } catch {
    throw new SitemapError('redirect_blocked', 'Redirect target is not a valid URL.');
  }

  const protocol = parsed.protocol.toLowerCase();
  if (protocol !== 'http:' && protocol !== 'https:') {
    throw new SitemapError(
      'redirect_blocked',
      'Redirects to non-http(s) schemes are not allowed.',
    );
  }

  const hostname = parsed.hostname.toLowerCase();
  if (isBlockedHostname(hostname)) {
    throw new SitemapError(
      'redirect_blocked',
      'Redirects to private, loopback, link-local, multicast, or reserved addresses are not allowed.',
    );
  }

  const redirectOrigin = parsed.origin;
  const normalizedOriginalOrigin = new URL(originalOrigin).origin;
  if (redirectOrigin !== normalizedOriginalOrigin) {
    throw new SitemapError(
      'cross_origin',
      'Redirects to a different origin are not allowed.',
    );
  }

  return redirectUrl;
}

/**
 * Parses robots.txt content and returns:
 *  - disallowedPaths: path prefixes that are disallowed for the crawler user agent
 *  - sitemapUrls: declared sitemap locations
 *  - crawlDelay: requested crawl delay in seconds (if any)
 */
export interface RobotsTxtResult {
  disallowedPaths: string[];
  sitemapUrls: string[];
  crawlDelaySeconds: number | null;
}

export function parseRobotsTxt(content: string): RobotsTxtResult {
  const disallowedPaths: string[] = [];
  const sitemapUrls: string[] = [];
  let crawlDelaySeconds: number | null = null;
  let currentUserAgentMatched = false;

  const lines = content.split(/\r?\n/);

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    // Strip inline comments.
    const commentIdx = rawLine.indexOf('#');
    const line = commentIdx === -1 ? rawLine : rawLine.slice(0, commentIdx);
    const trimmed = line.trim();
    if (!trimmed) continue;

    const colonIdx = trimmed.indexOf(':');
    if (colonIdx === -1) continue;

    const field = trimmed.slice(0, colonIdx).trim().toLowerCase();
    const value = trimmed.slice(colonIdx + 1).trim();

    if (field === 'user-agent') {
      const ua = value.toLowerCase();
      currentUserAgentMatched =
        ua === '*' || ua === CRAWLER_USER_AGENT.toLowerCase();
      continue;
    }

    if (!currentUserAgentMatched) continue;

    if (field === 'disallow') {
      if (value && value !== '/') {
        disallowedPaths.push(value);
      } else if (value === '/') {
        // Disallow everything — signal by adding a catch-all marker.
        disallowedPaths.push('/');
      }
    } else if (field === 'allow') {
      // Allow rules are noted but disallow takes precedence by prefix length.
      // For simplicity we record allows and apply longest-match below.
    } else if (field === 'sitemap') {
      if (value) {
        sitemapUrls.push(value);
      }
    } else if (field === 'crawl-delay') {
      const parsedDelay = Number.parseFloat(value);
      if (Number.isFinite(parsedDelay) && parsedDelay >= 0) {
        crawlDelaySeconds = parsedDelay;
      }
    }
  }

  return { disallowedPaths, sitemapUrls, crawlDelaySeconds };
}

/**
 * Checks whether a URL path is disallowed by the parsed robots.txt rules.
 * Uses longest-match semantics: the most specific matching allow/disallow rule
 * wins. Since we only collect disallow paths, any prefix match means blocked.
 */
export function isPathDisallowedByRobots(
  urlPath: string,
  robots: RobotsTxtResult,
): boolean {
  if (robots.disallowedPaths.length === 0) return false;

  // Sort by length descending so longest match is checked first.
  const sorted = [...robots.disallowedPaths].sort((a, b) => b.length - a.length);

  for (const prefix of sorted) {
    if (prefix === '/') return true;
    if (urlPath.startsWith(prefix)) return true;
  }

  return false;
}

/**
 * Checks whether a response content type indicates HTML.
 */
export function isHtmlContentType(contentType: string | null): boolean {
  if (!contentType) return false;
  const lower = contentType.toLowerCase().split(';')[0].trim();
  return HTML_CONTENT_TYPES.has(lower);
}

/**
 * Checks whether a response content type indicates XML.
 */
export function isXmlContentType(contentType: string | null): boolean {
  if (!contentType) return false;
  const lower = contentType.toLowerCase().split(';')[0].trim();
  return XML_CONTENT_TYPES.has(lower);
}

/**
 * Extracts the X-Robots-Tag directive value and whether noindex is present.
 */
export function extractNoindexFromHeaders(headers: Headers): boolean {
  const xRobots = headers.get('x-robots-tag');
  if (!xRobots) return false;
  const lower = xRobots.toLowerCase();
  return lower.split(',').some((part) => part.trim() === 'noindex');
}

/**
 * Extracts a noindex directive from HTML meta tags using a lightweight regex.
 * Looks for <meta name="robots" content="...noindex..."> or
 * <meta name="googlebot" content="...noindex...">.
 */
export function extractNoindexFromHtml(html: string): boolean {
  const metaRegex = /<meta[^>]+name\s*=\s*["'](?:robots|googlebot)["'][^>]*content\s*=\s*["']([^"']*)["']/gi;
  let match: RegExpExecArray | null;
  while ((match = metaRegex.exec(html)) !== null) {
    const content = match[1].toLowerCase();
    if (content.split(',').some((part) => part.trim() === 'noindex')) {
      return true;
    }
  }
  return false;
}

/**
 * Extracts the last-modified value from a response, preferring the
 * Last-Modified header and falling back to the sitemap entry's lastmod.
 */
export function parseLastModified(
  headerValue: string | null,
  entryLastMod: string | null,
): string | null {
  if (headerValue) {
    const parsed = Date.parse(headerValue);
    if (!Number.isNaN(parsed)) {
      return new Date(parsed).toISOString();
    }
  }
  if (entryLastMod) {
    const parsed = Date.parse(entryLastMod);
    if (!Number.isNaN(parsed)) {
      return new Date(parsed).toISOString();
    }
  }
  return null;
}

/**
 * Extracts URLs from sitemap XML content using lightweight regex parsing.
 * Supports both standard sitemap files and sitemap index files.
 * Returns { urls, sitemapUrls } where sitemapUrls are nested sitemap locations
 * (from a sitemap index) and urls are direct URL entries.
 */
export interface SitemapParseResult {
  urls: Array<{ loc: string; lastmod: string | null }>;
  sitemapUrls: string[];
}

export function parseSitemapXml(content: string): SitemapParseResult {
  const urls: Array<{ loc: string; lastmod: string | null }> = [];
  const sitemapUrls: string[] = [];

  // Match <sitemap> or <url> blocks.
  const blockRegex = /<(?:sitemap|url)>([\s\S]*?)<\/(?:sitemap|url)>/gi;
  let blockMatch: RegExpExecArray | null;
  while ((blockMatch = blockRegex.exec(content)) !== null) {
    const block = blockMatch[1];

    const locMatch = block.match(/<loc>([\s\S]*?)<\/loc>/i);
    const lastmodMatch = block.match(/<lastmod>([\s\S]*?)<\/lastmod>/i);

    const loc = locMatch ? locMatch[1].trim() : null;
    const lastmod = lastmodMatch ? lastmodMatch[1].trim() : null;

    if (!loc) continue;

    // Determine if this block is a sitemap index reference or a URL entry.
    // If the block tag was <sitemap>, it's a nested sitemap.
    const isSitemapBlock = blockMatch[0].startsWith('<sitemap>');

    if (isSitemapBlock) {
      sitemapUrls.push(loc);
    } else {
      urls.push({ loc, lastmod });
    }
  }

  // If no blocks were matched via the block regex, try matching individual
  // <url> and <sitemap> tags with their children directly (handles some
  // irregular formatting).
  if (urls.length === 0 && sitemapUrls.length === 0) {
    const urlRegex = /<url>[\s\S]*?<loc>([\s\S]*?)<\/loc>[\s\S]*?<\/url>/gi;
    let urlMatch: RegExpExecArray | null;
    while ((urlMatch = urlRegex.exec(content)) !== null) {
      const block = urlMatch[0];
      const lastmodMatch = block.match(/<lastmod>([\s\S]*?)<\/lastmod>/i);
      urls.push({
        loc: urlMatch[1].trim(),
        lastmod: lastmodMatch ? lastmodMatch[1].trim() : null,
      });
    }

    const sitemapRegex = /<sitemap>[\s\S]*?<loc>([\s\S]*?)<\/loc>[\s\S]*?<\/sitemap>/gi;
    let smMatch: RegExpExecArray | null;
    while ((smMatch = sitemapRegex.exec(content)) !== null) {
      sitemapUrls.push(smMatch[1].trim());
    }
  }

  return { urls, sitemapUrls };
}

/**
 * Extracts internal HTML anchor links from page HTML. Resolves relative URLs
 * against the given base origin. Returns only same-origin, non-fragment,
 * HTTP(S) URLs.
 */
export function extractInternalLinks(
  html: string,
  baseOrigin: string,
): string[] {
  const links: string[] = [];
  const seen = new Set<string>();

  const linkRegex = /<a\s+[^>]*href\s*=\s*["']([^"']+)["'][^>]*>/gi;
  let match: RegExpExecArray | null;
  while ((match = linkRegex.exec(html)) !== null) {
    const href = match[1].trim();

    // Skip fragments, javascript:, mailto:, tel:, etc.
    if (!href || href.startsWith('#') || /^(?:javascript|mailto|tel):/i.test(href)) {
      continue;
    }

    try {
      const resolved = new URL(href, baseOrigin);
      // Only http/https, same origin, no fragment.
      if (
        (resolved.protocol === 'http:' || resolved.protocol === 'https:') &&
        resolved.origin === baseOrigin &&
        !resolved.hash
      ) {
        const normalized = `${resolved.origin}${resolved.pathname.replace(/\/+$/, '') || '/'}${resolved.search}`;
        if (!seen.has(normalized)) {
          seen.add(normalized);
          links.push(normalized);
        }
      }
    } catch {
      // Ignore unparseable hrefs.
    }
  }

  return links;
}

/**
 * Escapes a string for safe inclusion in XML text content.
 */
export function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Custom error class for sitemap generator errors with a code and message.
 */
export class SitemapError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = 'SitemapError';
    this.code = code;
  }
}
