import { getSubcategorySitemapEntries } from '@/lib/content/repository';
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
    entries = await getSubcategorySitemapEntries();
  } catch {
    return sitemapErrorResponse('wp_unavailable', 503);
  }

  const base = getFrontendBase();
  const seen = new Set<string>();
  const urlXml = entries
    .filter((e) => Boolean(e.parentSlug))
    .filter((e) => {
      const key = `${e.parentSlug}/${e.slug}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .map((e) => {
      const loc = `${base}/category/${e.parentSlug}/${e.slug}/`;
      const lastmod = e.lastmod ? `\n    <lastmod>${escapeXml(e.lastmod)}</lastmod>` : '';
      return `  <url>\n    <loc>${escapeXml(loc)}</loc>${lastmod}\n    <changefreq>weekly</changefreq>\n    <priority>0.6</priority>\n  </url>`;
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlXml}\n</urlset>`;
  return sitemapXmlResponse(xml);
}
