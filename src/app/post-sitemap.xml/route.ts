import { getPostSitemapEntries } from '@/lib/content/repository';

const FRONTEND_BASE = 'https://globalinsightsdaily.com';

export async function GET() {
  let entries: Array<{
    slug: string;
    publishedAt: string;
    updatedAt?: string;
    featuredImageUrl?: string;
    featuredImageAlt?: string;
    featuredImageWidth?: number;
    featuredImageHeight?: number;
  }> = [];

  try {
    entries = await getPostSitemapEntries();
  } catch {
    entries = [];
  }

  const base = (process.env.NEXT_PUBLIC_SITE_URL ?? FRONTEND_BASE).replace(
    /\/+$/,
    '',
  );

  const urlXml = entries
    .map((e) => {
      const lastmod = e.updatedAt ?? e.publishedAt;
      const loc = `${base}/${e.slug}/`;
      const imageBlock = e.featuredImageUrl
        ? `    <image:image>\n      <image:loc>${escapeXml(
            e.featuredImageUrl,
          )}</image:loc>\n${
            e.featuredImageAlt
              ? `      <image:title>${escapeXml(e.featuredImageAlt)}</image:title>\n`
              : ''
          }    </image:image>`
        : '';
      return `  <url>\n    <loc>${escapeXml(loc)}</loc>\n    <lastmod>${escapeXml(
        lastmod,
      )}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.7</priority>\n${imageBlock}\n  </url>`;
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urlXml}
</urlset>`;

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
