import { getPageSitemapEntries } from '@/lib/content/repository';
import {
  escapeXml,
  getFrontendBase,
  sitemapErrorResponse,
  sitemapXmlResponse,
} from '@/lib/sitemap-xml';
import { isWordPressConfigured } from '@/lib/wordpress/client';

export async function GET() {
  if (!isWordPressConfigured()) {
    return sitemapErrorResponse('cms_not_configured', 503);
  }

  let entries;
  try {
    entries = await getPageSitemapEntries();
  } catch {
    return sitemapErrorResponse('wp_unavailable', 503);
  }

  const base = getFrontendBase();
  const seen = new Set<string>();
  const urlXml = entries
    .map((e) => {
      const loc = e.slug === '' || e.slug === 'home' ? `${base}/` : `${base}/${e.slug}/`;
      if (seen.has(loc)) return null;
      seen.add(loc);
      const lastmod = e.modifiedAt ? `\n    <lastmod>${escapeXml(e.modifiedAt)}</lastmod>` : '';
      const priority = e.slug === '' || e.slug === 'home' ? '1.0' : '0.6';
      const changefreq = e.slug === '' || e.slug === 'home' ? 'daily' : 'monthly';
      return `  <url>\n    <loc>${escapeXml(loc)}</loc>${lastmod}\n    <changefreq>${changefreq}</changefreq>\n    <priority>${priority}</priority>\n  </url>`;
    })
    .filter((row): row is string => Boolean(row))
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlXml}\n</urlset>`;
  return sitemapXmlResponse(xml);
}
