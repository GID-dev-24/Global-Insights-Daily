import { getCategorySitemapEntries } from '@/lib/content/repository';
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
    entries = await getCategorySitemapEntries();
  } catch {
    return sitemapErrorResponse('wp_unavailable', 503);
  }

  const base = getFrontendBase();
  const seen = new Set<string>();
  const urlXml = entries
    .filter((e) => !e.parentSlug)
    .filter((e) => {
      if (seen.has(e.slug)) return false;
      seen.add(e.slug);
      return true;
    })
    .map((e) => {
      const loc = `${base}/category/${e.slug}/`;
      const lastmod = e.lastmod ? `\n    <lastmod>${escapeXml(e.lastmod)}</lastmod>` : '';
      return `  <url>\n    <loc>${escapeXml(loc)}</loc>${lastmod}\n    <changefreq>daily</changefreq>\n    <priority>0.8</priority>\n  </url>`;
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlXml}\n</urlset>`;
  return sitemapXmlResponse(xml);
}
