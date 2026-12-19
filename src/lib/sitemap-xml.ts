import { rewriteSitemapImageUrl } from '@/lib/wordpress/media-proxy';

export const PRODUCTION_SITE_URL = 'https://globalinsightsdaily.com';
export const POSTS_PER_SITEMAP = 1000;

export interface PostSitemapItem {
  slug: string;
  primaryCategorySlug: string;
  subcategorySlug?: string;
  authorSlug?: string;
  publishedAt: string;
  updatedAt?: string;
  featuredImageUrl?: string;
  featuredImageAlt?: string;
  featuredImageWidth?: number;
  featuredImageHeight?: number;
}

export interface CategoryPostSitemapChunk {
  categorySlug: string;
  page: number;
  filename: string;
  lastmod?: string;
  entries: PostSitemapItem[];
}

export function getFrontendBase(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || PRODUCTION_SITE_URL).replace(/\/+$/, '');
}

export function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function sitemapXmlResponse(xml: string): Response {
  return new Response(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
}

export function sitemapErrorResponse(reason: string, status = 503): Response {
  return new Response('', {
    status,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Sitemap-Error': reason,
    },
  });
}

export function groupPostsByCategoryAndChunk(
  entries: PostSitemapItem[],
  chunkSize = POSTS_PER_SITEMAP,
): CategoryPostSitemapChunk[] {
  const safeChunkSize = Math.max(1, chunkSize);
  const dedupedBySlug = new Map<string, PostSitemapItem>();
  for (const entry of entries) {
    if (!entry.slug || dedupedBySlug.has(entry.slug)) continue;
    dedupedBySlug.set(entry.slug, entry);
  }

  const byCategory = new Map<string, PostSitemapItem[]>();
  for (const entry of dedupedBySlug.values()) {
    const catSlug = entry.primaryCategorySlug || 'general';
    const list = byCategory.get(catSlug) ?? [];
    list.push(entry);
    byCategory.set(catSlug, list);
  }

  const sortedCategories = Array.from(byCategory.keys()).sort((a, b) => a.localeCompare(b));
  const chunks: CategoryPostSitemapChunk[] = [];

  for (const categorySlug of sortedCategories) {
    const items = (byCategory.get(categorySlug) ?? []).slice().sort((a, b) => {
      const aDate = a.updatedAt ?? a.publishedAt;
      const bDate = b.updatedAt ?? b.publishedAt;
      return bDate.localeCompare(aDate) || a.slug.localeCompare(b.slug);
    });

    const totalPages = Math.max(1, Math.ceil(items.length / safeChunkSize));
    for (let page = 1; page <= totalPages; page++) {
      const slice = items.slice((page - 1) * safeChunkSize, page * safeChunkSize);
      const lastmod = slice.reduce<string | undefined>((latest, item) => {
        const candidate = item.updatedAt ?? item.publishedAt;
        if (!latest || candidate > latest) return candidate;
        return latest;
      }, undefined);

      chunks.push({
        categorySlug,
        page,
        filename: `post-sitemap-${categorySlug}-${page}.xml`,
        ...(lastmod ? { lastmod } : {}),
        entries: slice,
      });
    }
  }

  return chunks;
}

export function buildPostUrlSetXml(entries: PostSitemapItem[], base: string): string {
  const urlXml = entries
    .map((e) => {
      const lastmod = e.updatedAt ?? e.publishedAt;
      const loc = `${base}/${e.slug}/`;
      const resolvedImageUrl = rewriteSitemapImageUrl(e.featuredImageUrl, base);
      const imageBlock = resolvedImageUrl
        ? `    <image:image>\n      <image:loc>${escapeXml(
            resolvedImageUrl,
          )}</image:loc>\n${
            e.featuredImageAlt
              ? `      <image:title>${escapeXml(e.featuredImageAlt)}</image:title>\n`
              : ''
          }    </image:image>`
        : '';
      return `  <url>\n    <loc>${escapeXml(loc)}</loc>\n    <lastmod>${escapeXml(
        lastmod,
      )}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.7</priority>${
        imageBlock ? `\n${imageBlock}` : ''
      }\n  </url>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urlXml}\n</urlset>`;
}

export function buildSitemapIndexXml(
  items: Array<{ loc: string; lastmod?: string }>,
): string {
  const rows = items
    .map((item) => {
      const lastmodLine = item.lastmod
        ? `\n    <lastmod>${escapeXml(item.lastmod)}</lastmod>`
        : '';
      return `  <sitemap>\n    <loc>${escapeXml(item.loc)}</loc>${lastmodLine}\n  </sitemap>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows}\n</sitemapindex>`;
}
