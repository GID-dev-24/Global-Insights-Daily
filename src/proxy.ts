import { NextResponse, type NextRequest } from 'next/server';
import { RESERVED_APP_SLUGS } from '@/config/site';
import { getWpOriginAvailability } from '@/lib/wordpress/client';
import { resolveArticleSlugForProxy } from '@/lib/wordpress/slug-index';
import { hasStaleFallbackForPath } from '@/lib/wordpress/stale-store';

const SINGLE_SEGMENT_SLUG_RE = /^\/([a-z0-9-]+)\/?$/i;

function buildServiceUnavailableResponse(retryAfterSeconds: number): NextResponse {
  const safeRetryAfter = Math.max(1, Math.round(retryAfterSeconds));
  return new NextResponse(
    'Service temporarily unavailable while refreshing editorial content. Please retry shortly.',
    {
      status: 503,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Retry-After': String(safeRetryAfter),
        'Cache-Control': 'no-store',
      },
    }
  );
}

export async function proxy(request: NextRequest) {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return NextResponse.next();
  }

  const rawHost = (
    request.headers.get('x-forwarded-host') ||
    request.headers.get('host') ||
    request.nextUrl.hostname ||
    ''
  )
    .split(',')[0]
    .trim()
    .replace(/:\d+$/, '')
    .toLowerCase();

  if (rawHost === 'www.globalinsightsdaily.com') {
    const target = new URL(
      `${request.nextUrl.pathname}${request.nextUrl.search}`,
      'https://globalinsightsdaily.com',
    );
    return NextResponse.redirect(target, 301);
  }

  const pathname = request.nextUrl.pathname;
  const match = SINGLE_SEGMENT_SLUG_RE.exec(pathname);

  if (match) {
    const slug = match[1].toLowerCase();
    if (!RESERVED_APP_SLUGS.has(slug)) {
      const resolution = await resolveArticleSlugForProxy(slug);
      if (resolution.status === 'not_found') {
        // Rewrite to a non-matching route before Suspense shell flush so Next.js emits true HTTP 404.
        return NextResponse.rewrite(new URL('/_not-found/article', request.url), {
          status: 404,
        });
      }
      if (resolution.status === 'unavailable' && !hasStaleFallbackForPath(pathname)) {
        return buildServiceUnavailableResponse(resolution.retryAfterSeconds);
      }
      return NextResponse.next();
    }
  }

  const availability = getWpOriginAvailability();
  if (availability.isDegraded && !hasStaleFallbackForPath(pathname)) {
    return buildServiceUnavailableResponse(availability.retryAfterSeconds);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!api|_next|favicon\\.ico|robots\\.txt|sitemap\\.xml|ads\\.txt|.*\\..*).*)'],
};
