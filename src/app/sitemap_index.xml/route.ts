import { getWordPressBaseUrl } from '@/lib/wordpress/client';
import { fetchCmsSitemapIndex, rewriteLocUrls } from '@/lib/sitemap-proxy';

export async function GET() {
  let cmsBase: string | null;
  try {
    cmsBase = getWordPressBaseUrl();
  } catch {
    cmsBase = null;
  }

  if (!cmsBase) {
    return new Response('', {
      status: 503,
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Sitemap-Error': 'cms_not_configured',
      },
    });
  }

  let xml: string;
  try {
    xml = await fetchCmsSitemapIndex(cmsBase);
  } catch (err) {
    return new Response('', {
      status: 502,
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Sitemap-Error': err instanceof Error ? err.message : 'cms_fetch_failed',
      },
    });
  }

  const rewrittenXml = rewriteLocUrls(xml, cmsBase);

  return new Response(rewrittenXml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
}
