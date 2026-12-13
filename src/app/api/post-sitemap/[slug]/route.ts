import { type NextRequest } from 'next/server';
import { getCategoryGroupedPostSitemapEntries } from '@/lib/content/repository';
import {
  buildPostUrlSetXml,
  getFrontendBase,
  groupPostsByCategoryAndChunk,
  sitemapErrorResponse,
  sitemapXmlResponse,
} from '@/lib/sitemap-xml';
import { isWordPressConfigured } from '@/lib/wordpress/client';

const SLUG_PATTERN = /^([a-z0-9-]+)-(\d+)$/i;

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  const match = SLUG_PATTERN.exec(slug);
  if (!match) {
    return sitemapErrorResponse('invalid_sitemap_slug', 404);
  }

  if (!isWordPressConfigured()) {
    return sitemapErrorResponse('cms_not_configured', 503);
  }

  const categorySlug = match[1].toLowerCase();
  const pageNum = Number.parseInt(match[2], 10);
  if (!Number.isFinite(pageNum) || pageNum < 1) {
    return sitemapErrorResponse('invalid_sitemap_page', 404);
  }

  let posts;
  try {
    posts = await getCategoryGroupedPostSitemapEntries();
  } catch {
    return sitemapErrorResponse('wp_unavailable', 503);
  }

  const chunks = groupPostsByCategoryAndChunk(posts);
  const target = chunks.find(
    (c) => c.categorySlug === categorySlug && c.page === pageNum,
  );
  if (!target) {
    return sitemapErrorResponse('sitemap_not_found', 404);
  }

  const base = getFrontendBase();
  const xml = buildPostUrlSetXml(target.entries, base);
  return sitemapXmlResponse(xml);
}
