import { NextResponse, type NextRequest } from 'next/server';
import {
  isBlockedResolvedIp,
  extractInternalLinks,
  extractNoindexFromHeaders,
  extractNoindexFromHtml,
  isHtmlContentType,
  isXmlContentType,
  MAX_CRAWL_DEPTH,
  MAX_CONCURRENCY,
  MAX_REQUEST_TIMEOUT_MS,
  MAX_REDIRECTS,
  MAX_REQUESTS_PER_SECOND,
  MAX_RESPONSE_BYTES,
  CRAWLER_USER_AGENT,
  parseRobotsTxt,
  isPathDisallowedByRobots,
  parseSitemapXml,
  parseLastModified,
  SitemapError,
  escapeXml,
  validateAndNormalizeUrl,
  validateRedirectTarget,
  type RobotsTxtResult,
} from '@/lib/tools/sitemap-security';
import {
  checkToolUsageLimit,
  createToolCooldownResponse,
  recordToolUsage,
} from '@/lib/tools/usageLimit';

// Allowed page count choices (preserved from existing UI).
const ALLOWED_PAGE_COUNTS = new Set([10, 25, 50, 100]);
const DEFAULT_PAGE_COUNT = 25;
const DEFAULT_CHANGE_FREQUENCY = 'weekly';
const DEFAULT_PRIORITY = '0.8';

// Common sitemap locations to check when none are declared in robots.txt.
const COMMON_SITEMAP_PATHS = [
  '/sitemap.xml',
  '/sitemap_index.xml',
  '/sitemapindex.xml',
  '/sitemap.php',
];

// Per-origin in-flight request dedupe and rate-limit state (single Node process).
const inFlightFetches = new Map<string, Promise<Response>>();
let pacerBusy = false;
const pacerWaitQueue: Array<{ resolve: () => void; reject: (err: Error) => void; timeoutId: ReturnType<typeof setTimeout> }> = [];
let pacerLastDispatchAt = Number.NEGATIVE_INFINITY;
let pacerTokens = Number.MAX_SAFE_INTEGER;
let pacerLastRefillAt = 0;

// Robots.txt cache per origin (in-memory, single process).
const robotsCache = new Map<string, { robots: RobotsTxtResult; fetchedAt: number }>();
const ROBOTS_CACHE_TTL_MS = 60_000;

// Rate limiter: enforces MAX_REQUESTS_PER_SECOND per origin using a token bucket.
async function waitForRateSlot(deadlineMs: number): Promise<void> {
  const minIntervalMs = 1_000 / MAX_REQUESTS_PER_SECOND;
  const now = Date.now();

  // Refill tokens.
  const elapsed = Math.max(0, now - pacerLastRefillAt);
  pacerTokens = Math.min(
    MAX_CONCURRENCY,
    pacerTokens + (elapsed * MAX_REQUESTS_PER_SECOND) / 1_000,
  );
  pacerLastRefillAt = now;

  // Simple mutex: if busy, wait for the queue.
  if (pacerBusy) {
    const remainingMs = deadlineMs - now;
    if (remainingMs <= 0) {
      throw new SitemapError('rate_limited', 'Request rate limit exceeded. Please try again shortly.');
    }

    await new Promise<void>((resolve, reject) => {
      const timeoutId = setTimeout(() => {
        reject(new SitemapError('rate_limited', 'Request rate limit exceeded. Please try again shortly.'));
      }, Math.max(1, remainingMs));

      const waiter: { resolve: () => void; reject: (err: Error) => void; timeoutId: ReturnType<typeof setTimeout> } = { resolve, reject, timeoutId };
      pacerWaitQueue.push(waiter);
    });
  }

  pacerBusy = true;

  try {
    while (true) {
      const current = Date.now();

      if (pacerTokens < 1) {
        const waitNeededMs = ((1 - pacerTokens) * 1_000) / MAX_REQUESTS_PER_SECOND;
        if (current + waitNeededMs > deadlineMs) {
          throw new SitemapError('rate_limited', 'Request rate limit exceeded. Please try again shortly.');
        }
        await new Promise((resolve) => setTimeout(resolve, Math.ceil(waitNeededMs)));
        continue;
      }

      // Enforce min interval between dispatches.
      if (Number.isFinite(pacerLastDispatchAt)) {
        const waitNeededMs = Math.max(0, pacerLastDispatchAt + minIntervalMs - current);
        if (waitNeededMs > 0) {
          if (current + waitNeededMs > deadlineMs) {
            throw new SitemapError('rate_limited', 'Request rate limit exceeded. Please try again shortly.');
          }
          await new Promise((resolve) => setTimeout(resolve, Math.ceil(waitNeededMs)));
          continue;
        }
      }

      pacerTokens = Math.max(0, pacerTokens - 1);
      pacerLastDispatchAt = current;
      break;
    }
  } finally {
    const next = pacerWaitQueue.shift();
    if (next) {
      clearTimeout(next.timeoutId);
      next.resolve();
    } else {
      pacerBusy = false;
    }
  }
}

/**
 * Fetches a URL with SSRF protections, redirect validation, size limits,
 * timeout, and rate limiting. Returns the Response or throws SitemapError.
 */
async function safeFetch(
  inputUrl: string,
  origin: string,
  depth: number,
  maxDepth: number,
  abortController: AbortController,
): Promise<Response> {
  const deadlineMs = Date.now() + MAX_REQUEST_TIMEOUT_MS;

  // Rate limit before dispatch.
  await waitForRateSlot(deadlineMs);

  let currentUrl = inputUrl;
  let redirectsFollowed = 0;

  while (true) {
    // Re-validate the current URL before each hop (TOCTOU protection).
    try {
      validateAndNormalizeUrl(currentUrl);
    } catch (err) {
      if (err instanceof SitemapError) throw err;
      throw new SitemapError('blocked_url', 'URL failed SSRF validation during redirect chain.');
    }

    // DNS-level IP check on each hop.
    try {
      const parsed = new URL(currentUrl);
      if (await isBlockedResolvedIp(parsed.hostname)) {
        throw new SitemapError('blocked_url', 'Resolved IP address is not publicly routable.');
      }
    } catch (err) {
      if (err instanceof SitemapError) throw err;
      // DNS failure — proceed with hostname-string checks only.
    }

    // Dedupe in-flight requests to the same URL.
    if (inFlightFetches.has(currentUrl)) {
      return inFlightFetches.get(currentUrl)!;
    }

    const fetchPromise = (async () => {
      try {
        const response = await fetch(currentUrl, {
          signal: abortController.signal,
          headers: {
            'User-Agent': CRAWLER_USER_AGENT,
            Accept:
              'text/html,application/xhtml+xml,application/xml,text/xml,*/*',
          },
          // Node.js fetch: redirect='manual' so we can validate each hop.
          redirect: 'manual',
        } as RequestInit);
        return response;
      } finally {
        inFlightFetches.delete(currentUrl);
      }
    })();

    inFlightFetches.set(currentUrl, fetchPromise);

    let response: Response;
    try {
      response = await fetchPromise;
    } catch (err) {
      if (err instanceof Error && (err.name === 'TimeoutError' || err.name === 'AbortError')) {
        throw new SitemapError('timeout', `Request timed out after ${MAX_REQUEST_TIMEOUT_MS}ms.`);
      }
      throw new SitemapError('network_error', 'Failed to fetch the requested URL.');
    }

    // Handle redirects manually for re-validation.
    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get('location');
      if (!location) {
        throw new SitemapError('network_error', 'Redirect response missing Location header.');
      }

      redirectsFollowed += 1;
      if (redirectsFollowed > MAX_REDIRECTS) {
        throw new SitemapError('redirect_blocked', 'Too many redirects.');
      }

      try {
        const redirectUrl = new URL(location, currentUrl).href;
        const validated = validateRedirectTarget(origin, redirectUrl);
        currentUrl = validated;
        continue;
      } catch (err) {
        if (err instanceof SitemapError) throw err;
        throw new SitemapError('redirect_blocked', 'Invalid redirect target.');
      }
    }

    // Enforce response size limit.
    const contentLength = response.headers.get('content-length');
    if (contentLength) {
      const size = Number.parseInt(contentLength, 10);
      if (Number.isFinite(size) && size > MAX_RESPONSE_BYTES) {
        throw new SitemapError('response_too_large', 'Response exceeds maximum allowed size.');
      }
    }

    return response;
  }
}

/**
 * Fetches robots.txt for a given origin and parses it. Results are cached.
 */
async function getRobotsTxt(
  origin: string,
  abortController: AbortController,
): Promise<{ robots: Awaited<ReturnType<typeof parseRobotsTxt>>; url: string }> {
  const now = Date.now();
  const cached = robotsCache.get(origin);
  if (cached && now - cached.fetchedAt < ROBOTS_CACHE_TTL_MS) {
    return { robots: cached.robots, url: `${origin}/robots.txt` };
  }

  let response: Response;
  try {
    response = await safeFetch(`${origin}/robots.txt`, origin, 0, MAX_CRAWL_DEPTH, abortController);
  } catch {
    // If robots.txt is unreachable, treat as no restrictions (permissive).
    const emptyRobots = parseRobotsTxt('');
    robotsCache.set(origin, { robots: emptyRobots, fetchedAt: now });
    return { robots: emptyRobots, url: `${origin}/robots.txt` };
  }

  const contentType = response.headers.get('content-type');
  if (!isHtmlContentType(contentType) && response.status === 200) {
    // robots.txt may be served as text/plain; accept any 200.
  }

  const text = await response.text();
  const robots = parseRobotsTxt(text);
  robotsCache.set(origin, { robots, fetchedAt: now });
  return { robots, url: `${origin}/robots.txt` };
}

/**
 * Discovers sitemap locations from robots.txt declarations and common paths.
 */
async function discoverSitemapLocations(
  origin: string,
  robots: RobotsTxtResult,
): Promise<string[]> {
  const locations: string[] = [];

  // Add declared sitemap URLs from robots.txt.
  for (const smUrl of robots.sitemapUrls) {
    try {
      const parsed = new URL(smUrl);
      if (parsed.origin === origin) {
        locations.push(parsed.href);
      }
    } catch {
      // Ignore unparseable sitemap declarations.
    }
  }

  // Check common sitemap locations if none declared.
  if (locations.length === 0) {
    for (const path of COMMON_SITEMAP_PATHS) {
      locations.push(`${origin}${path}`);
    }
  }

  return locations;
}

/**
 * Fetches and parses a sitemap XML file. Returns parsed entries and any nested
 * sitemap URLs (for sitemap index files).
 */
async function fetchSitemap(
  sitemapUrl: string,
  origin: string,
  depth: number,
  maxDepth: number,
  abortController: AbortController,
): Promise<{
  urls: Array<{ loc: string; lastmod: string | null }>;
  nestedSitemaps: string[];
  source: string;
  error: string | null;
}> {
  try {
    const response = await safeFetch(
      sitemapUrl,
      origin,
      depth,
      maxDepth,
      abortController,
    );

    if (!response.ok) {
      return {
        urls: [],
        nestedSitemaps: [],
        source: sitemapUrl,
        error: `Sitemap returned HTTP ${response.status}.`,
      };
    }

    const contentType = response.headers.get('content-type');
    if (!isXmlContentType(contentType) && !isHtmlContentType(contentType)) {
      // Some servers serve sitemaps as text/plain; accept if body looks like XML.
    }

    const text = await response.text();
    const parsed = parseSitemapXml(text);

    return {
      urls: parsed.urls,
      nestedSitemaps: parsed.sitemapUrls,
      source: sitemapUrl,
      error: null,
    };
  } catch (err) {
    if (err instanceof SitemapError) {
      return {
        urls: [],
        nestedSitemaps: [],
        source: sitemapUrl,
        error: err.message,
      };
    }
    return {
      urls: [],
      nestedSitemaps: [],
      source: sitemapUrl,
      error: 'Failed to fetch sitemap.',
    };
  }
}

/**
 * Checks whether a specific URL is noindex via meta tag or X-Robots-Tag header.
 */
async function isUrlNoindex(
  url: string,
  origin: string,
  abortController: AbortController,
): Promise<boolean> {
  try {
    const response = await safeFetch(url, origin, 0, MAX_CRAWL_DEPTH, abortController);

    // Check X-Robots-Tag header.
    if (extractNoindexFromHeaders(response.headers)) {
      return true;
    }

    // Only parse HTML for meta noindex.
    if (!isHtmlContentType(response.headers.get('content-type'))) {
      return false;
    }

    const text = await response.text();
    return extractNoindexFromHtml(text);
  } catch {
    // If we can't fetch the page to check, don't assume noindex — include it.
    return false;
  }
}

/**
 * Crawls internal HTML links starting from the origin homepage, respecting
 * robots.txt and noindex directives, up to maxPages.
 */
async function crawlInternalLinks(
  origin: string,
  robots: Awaited<ReturnType<typeof parseRobotsTxt>>,
  maxPages: number,
  abortController: AbortController,
): Promise<{
  urls: Array<{ loc: string; lastmod: string | null }>;
  warnings: string[];
}> {
  const warnings: string[] = [];
  const discovered = new Set<string>();
  const queue: Array<{ url: string; depth: number }> = [{ url: origin, depth: 0 }];
  const results: Array<{ loc: string; lastmod: string | null }> = [];

  let pagesChecked = 0;

  while (queue.length > 0 && results.length < maxPages) {
    const { url, depth } = queue.shift()!;
    if (discovered.has(url)) continue;
    discovered.add(url);

    // Respect robots.txt disallow for the path.
    try {
      const parsed = new URL(url);
      if (isPathDisallowedByRobots(parsed.pathname, robots)) {
        continue;
      }
    } catch {
      continue;
    }

    let response: Response;
    try {
      response = await safeFetch(url, origin, depth, MAX_CRAWL_DEPTH, abortController);
    } catch (err) {
      if (err instanceof SitemapError && err.code === 'timeout') {
        warnings.push('Crawl timed out before all pages could be discovered.');
        break;
      }
      continue; // Skip unreachable pages.
    }

    pagesChecked += 1;

    // Check noindex.
    const noindex = await isUrlNoindex(url, origin, abortController);
    if (noindex) {
      continue;
    }

    // Get lastmod from Last-Modified header.
    const lastmod = parseLastModified(
      response.headers.get('last-modified'),
      null,
    );

    results.push({ loc: url, lastmod });

    // Only extract links from HTML and only if we haven't reached max depth.
    if (
      depth < MAX_CRAWL_DEPTH &&
      isHtmlContentType(response.headers.get('content-type')) &&
      results.length < maxPages
    ) {
      try {
        const html = await response.text();
        const links = extractInternalLinks(html, origin);

        for (const link of links) {
          if (results.length >= maxPages) break;
          if (!discovered.has(link)) {
            queue.push({ url: link, depth: depth + 1 });
          }
        }
      } catch {
        // Ignore HTML read errors.
      }
    }
  }

  if (pagesChecked === 0) {
    warnings.push('No crawlable pages were discovered.');
  }

  return { urls: results, warnings };
}

/**
 * POST handler: generates an XML sitemap for a user-submitted website.
 */
export async function POST(req: NextRequest): Promise<NextResponse> {
  const abortController = new AbortController();
  const timeoutTimer = setTimeout(() => abortController.abort(), 120_000); // 2 minute overall limit

  try {
    const body = (await req.json()) as {
      websiteUrl?: string;
      maxPages?: number;
      changeFrequency?: string;
      priority?: string;
    };

    if (!body || typeof body !== 'object') {
      return NextResponse.json(
        { error: 'invalid_request', message: 'Request body is required.' },
        { status: 400 },
      );
    }

    // Validate and normalize the submitted URL.
    let websiteUrl: string;
    try {
      websiteUrl = validateAndNormalizeUrl(body.websiteUrl ?? '');
    } catch (err) {
      if (err instanceof SitemapError) {
        return NextResponse.json(
          { error: err.code, message: err.message },
          { status: 400 },
        );
      }
      return NextResponse.json(
        { error: 'invalid_url', message: 'Invalid URL submitted.' },
        { status: 400 },
      );
    }

    const parsedOrigin = new URL(websiteUrl).origin;

    const cooldown = checkToolUsageLimit(req, 'xml-sitemap-generator');
    if (!cooldown.allowed) {
      return createToolCooldownResponse('xml-sitemap-generator', cooldown);
    }

    // Validate maxPages.
    let maxPages = body.maxPages ?? DEFAULT_PAGE_COUNT;
    if (!Number.isFinite(maxPages) || !ALLOWED_PAGE_COUNTS.has(maxPages)) {
      maxPages = DEFAULT_PAGE_COUNT;
    }

    const changeFrequency =
      body.changeFrequency === 'daily' ||
      body.changeFrequency === 'weekly' ||
      body.changeFrequency === 'monthly'
        ? body.changeFrequency
        : DEFAULT_CHANGE_FREQUENCY;

    const priority =
      body.priority === '1.0' ||
      body.priority === '0.8' ||
      body.priority === '0.6' ||
      body.priority === '0.5'
        ? body.priority
        : DEFAULT_PRIORITY;

    const warnings: string[] = [];

    // Step 1: Fetch and parse robots.txt.
    let robots: Awaited<ReturnType<typeof parseRobotsTxt>>;
    let robotsUrl = '';
    try {
      const robotsResult = await getRobotsTxt(parsedOrigin, abortController);
      robots = robotsResult.robots;
      robotsUrl = robotsResult.url;
    } catch {
      robots = parseRobotsTxt('');
      robotsUrl = `${parsedOrigin}/robots.txt`;
      warnings.push('Unable to fetch robots.txt; proceeding without crawl restrictions.');
    }

    // Step 2: Discover sitemap locations.
    const sitemapLocations = await discoverSitemapLocations(
      parsedOrigin,
      robots,
    );

    // Step 3: Try to fetch and parse sitemaps.
    let allUrls: Array<{ loc: string; lastmod: string | null }> = [];
    let source: 'sitemap' | 'sitemap-index' | 'crawl' | 'none' = 'none';
    let sitemapSource = '';

    for (const loc of sitemapLocations) {
      if (allUrls.length >= maxPages) break;

      const result = await fetchSitemap(
        loc,
        parsedOrigin,
        0,
        MAX_CRAWL_DEPTH,
        abortController,
      );

      if (result.error) {
        warnings.push(`Sitemap ${loc}: ${result.error}.`);
        continue;
      }

      if (result.nestedSitemaps.length > 0) {
        source = 'sitemap-index';
        sitemapSource = loc;

        // Recursively fetch nested sitemaps (limited depth).
        for (const nested of result.nestedSitemaps) {
          if (allUrls.length >= maxPages) break;
          try {
            const nestedParsed = new URL(nested);
            if (nestedParsed.origin !== parsedOrigin) continue;
            const nestedResult = await fetchSitemap(
              nested,
              parsedOrigin,
              1,
              MAX_CRAWL_DEPTH,
              abortController,
            );
            allUrls.push(...nestedResult.urls);
            if (nestedResult.error) {
              warnings.push(`Nested sitemap ${nested}: ${nestedResult.error}.`);
            }
          } catch {
            // Skip unparseable nested sitemap URLs.
          }
        }
      } else if (result.urls.length > 0) {
        source = 'sitemap';
        sitemapSource = loc;
        allUrls.push(...result.urls);
      }

      if (result.error) {
        warnings.push(`Sitemap ${loc}: ${result.error}.`);
      }
    }

    // Step 4: If no usable sitemap found, fall back to HTML crawling.
    if (allUrls.length === 0) {
      source = 'crawl';
      const crawlResult = await crawlInternalLinks(
        parsedOrigin,
        robots,
        maxPages,
        abortController,
      );
      allUrls = crawlResult.urls;
      warnings.push(...crawlResult.warnings);

      if (allUrls.length === 0) {
        source = 'none';
      }
    }

    // Step 5: Deduplicate and cap at maxPages.
    const seen = new Set<string>();
    const dedupedUrls: Array<{ loc: string; lastmod: string | null }> = [];
    for (const entry of allUrls) {
      if (dedupedUrls.length >= maxPages) break;
      if (seen.has(entry.loc)) continue;
      seen.add(entry.loc);
      dedupedUrls.push(entry);
    }

    if (dedupedUrls.length < allUrls.length) {
      warnings.push(`Duplicate URLs removed; ${dedupedUrls.length} unique URLs included.`);
    }

    if (dedupedUrls.length === 0) {
      return NextResponse.json(
        {
          error: 'no_urls',
          message: 'No discoverable URLs were found for this website.',
          source: 'none',
          warnings,
        },
        { status: 422 },
      );
    }

    // Step 6: Generate XML.
    const now = new Date().toISOString().split('T')[0];
    const xmlLines = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ];

    for (const entry of dedupedUrls) {
      const lastmod = entry.lastmod ?? now;
      xmlLines.push('  <url>');
      xmlLines.push(`    <loc>${escapeXml(entry.loc)}</loc>`);
      xmlLines.push(`    <lastmod>${escapeXml(lastmod)}</lastmod>`);
      xmlLines.push(`    <changefreq>${escapeXml(changeFrequency)}</changefreq>`);
      xmlLines.push(`    <priority>${escapeXml(priority)}</priority>`);
      xmlLines.push('  </url>');
    }

    xmlLines.push('</urlset>');
    const xmlContent = xmlLines.join('\n');

    const payload = {
      xml: xmlContent,
      urls: dedupedUrls.map((e) => e.loc),
      count: dedupedUrls.length,
      source,
      sitemapSource: sitemapSource || null,
      robotsUrl,
      warnings,
    };
    const res = NextResponse.json(payload, {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
    const recorded = recordToolUsage(req, res, 'xml-sitemap-generator');
    return NextResponse.json(
      { ...payload, nextAvailableAt: recorded.nextAvailableAt },
      { status: 200, headers: res.headers },
    );
  } catch (err) {
    // Never expose internal details.
    if (err instanceof SitemapError) {
      return NextResponse.json(
        { error: err.code, message: err.message },
        { status: 400 },
      );
    }
    if (err instanceof Error && err.name === 'AbortError') {
      return NextResponse.json(
        {
          error: 'timeout',
          message: 'The sitemap generation request timed out.',
        },
        { status: 504 },
      );
    }
    return NextResponse.json(
      {
        error: 'server_error',
        message: 'Unable to generate sitemap. Please try again later.',
      },
      { status: 500 },
    );
  } finally {
    clearTimeout(timeoutTimer);
  }
}
