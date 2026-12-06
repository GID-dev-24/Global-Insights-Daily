import { NextResponse, type NextRequest } from 'next/server';
import { RESERVED_APP_SLUGS } from '@/config/site';
import { isKnownPublishedArticleSlug } from '@/lib/wordpress/slug-index';

const SINGLE_SEGMENT_SLUG_RE = /^\/([a-z0-9-]+)\/?$/i;

export async function proxy(request: NextRequest) {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return NextResponse.next();
  }

  const match = SINGLE_SEGMENT_SLUG_RE.exec(request.nextUrl.pathname);
  if (!match) {
    return NextResponse.next();
  }

  const slug = match[1].toLowerCase();
  if (RESERVED_APP_SLUGS.has(slug)) {
    return NextResponse.next();
  }

  const exists = await isKnownPublishedArticleSlug(slug);
  if (exists === false) {
    // Rewrite to a non-matching route before Suspense shell flush so Next.js emits true HTTP 404.
    return NextResponse.rewrite(new URL('/_not-found/article', request.url), {
      status: 404,
    });
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!api|_next|favicon\\.ico|robots\\.txt|sitemap\\.xml|ads\\.txt|.*\\..*).*)'],
};
