import { type NextRequest } from 'next/server';
import { buildRobotsTxtForHost } from '@/lib/robots-policy';

function extractRequestHostname(request: NextRequest): string {
  const forwardedHost = request.headers.get('x-forwarded-host');
  const hostHeader = request.headers.get('host');
  const raw = (forwardedHost || hostHeader || request.nextUrl.hostname || '').split(',')[0].trim();
  return raw.replace(/:\d+$/, '').toLowerCase();
}

export async function GET(request: NextRequest) {
  const hostname = extractRequestHostname(request);
  const { body, indexable } = buildRobotsTxtForHost(hostname);

  return new Response(body, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': indexable
        ? 'public, s-maxage=3600, stale-while-revalidate=86400'
        : 'no-store',
    },
  });
}
