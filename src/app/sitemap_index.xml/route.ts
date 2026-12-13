import {
  getAuthorSitemapEntries,
  getCategoryGroupedPostSitemapEntries,
  getCategorySitemapEntries,
  getPageSitemapEntries,
} from '@/lib/content/repository';
import {
  buildSitemapIndexXml,
  getFrontendBase,
  groupPostsByCategoryAndChunk,
  sitemapErrorResponse,
  sitemapXmlResponse,
} from '@/lib/sitemap-xml';
import { isWordPressConfigured } from '@/lib/wordpress/client';

function latestTimestamp(values: Array<string | undefined>): string | undefined {
  return values.reduce<string | undefined>((latest, val) => {
    if (!val) return latest;
    if (!latest || val > latest) return val;
    return latest;
  }, undefined);
}

export async function GET() {
  if (!isWordPressConfigured()) {
    return sitemapErrorResponse('cms_not_configured', 503);
  }

  let posts;
  let pages;
  let categories;
  let authors;

  try {
    [posts, pages, categories, authors] = await Promise.all([
      getCategoryGroupedPostSitemapEntries(),
      getPageSitemapEntries(),
      getCategorySitemapEntries(),
      getAuthorSitemapEntries(),
    ]);
  } catch {
    return sitemapErrorResponse('wp_unavailable', 503);
  }

  const base = getFrontendBase();
  const postChunks = groupPostsByCategoryAndChunk(posts);
  const indexItems: Array<{ loc: string; lastmod?: string }> = [];

  for (const chunk of postChunks) {
    indexItems.push({
      loc: `${base}/${chunk.filename}`,
      ...(chunk.lastmod ? { lastmod: chunk.lastmod } : {}),
    });
  }

  const parentCategories = categories.filter((c) => !c.parentSlug);
  const subcategories = categories.filter((c) => Boolean(c.parentSlug));

  if (parentCategories.length > 0) {
    const catLastmod = latestTimestamp(parentCategories.map((c) => c.lastmod));
    indexItems.push({
      loc: `${base}/category-sitemap.xml`,
      ...(catLastmod ? { lastmod: catLastmod } : {}),
    });
  }

  if (subcategories.length > 0) {
    const subLastmod = latestTimestamp(subcategories.map((c) => c.lastmod));
    indexItems.push({
      loc: `${base}/subcategory-sitemap.xml`,
      ...(subLastmod ? { lastmod: subLastmod } : {}),
    });
  }

  if (pages.length > 0) {
    const pageLastmod = latestTimestamp(pages.map((p) => p.modifiedAt));
    indexItems.push({
      loc: `${base}/page-sitemap.xml`,
      ...(pageLastmod ? { lastmod: pageLastmod } : {}),
    });
  }

  if (authors.length > 0) {
    const authorLastmod = latestTimestamp(authors.map((a) => a.lastmod));
    indexItems.push({
      loc: `${base}/author-sitemap.xml`,
      ...(authorLastmod ? { lastmod: authorLastmod } : {}),
    });
  }

  const xml = buildSitemapIndexXml(indexItems);
  return sitemapXmlResponse(xml);
}
