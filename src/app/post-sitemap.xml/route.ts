import { getCategoryGroupedPostSitemapEntries } from '@/lib/content/repository';
import {
  buildPostUrlSetXml,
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
    entries = await getCategoryGroupedPostSitemapEntries();
  } catch {
    return sitemapErrorResponse('wp_unavailable', 503);
  }

  const base = getFrontendBase();
  const xml = buildPostUrlSetXml(entries, base);
  return sitemapXmlResponse(xml);
}
