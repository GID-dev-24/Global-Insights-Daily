import { getBaseSiteSettings } from '@/lib/content/repository';

const FRONTEND_BASE = 'https://globalinsightsdaily.com';

export async function GET() {
  let baseUrl = FRONTEND_BASE;
  try {
    const settings = getBaseSiteSettings();
    if (settings?.siteUrl) {
      baseUrl = settings.siteUrl.replace(/\/$/, '');
    }
  } catch {
    // Use fallback frontend domain.
  }

  const children = [
    { loc: `${baseUrl}/post-sitemap.xml` },
    { loc: `${baseUrl}/page-sitemap.xml` },
    { loc: `${baseUrl}/category-sitemap.xml` },
    { loc: `${baseUrl}/author-sitemap.xml` },
  ];

  const locXml = children
    .map(
      (c) => `  <sitemap>\n    <loc>${escapeXml(c.loc)}</loc>\n  </sitemap>`,
    )
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${locXml}
</sitemapindex>`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
}

function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}
