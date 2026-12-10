import { getCategorySitemapEntries } from '@/lib/content/repository';

const FRONTEND_BASE = 'https://globalinsightsdaily.com';

export async function GET() {
  let entries: Array<{
    slug: string;
    parentSlug?: string;
    articleCount: number;
  }> = [];

  try {
    entries = await getCategorySitemapEntries();
  } catch {
    entries = [];
  }

  const base = (process.env.NEXT_PUBLIC_SITE_URL ?? FRONTEND_BASE).replace(
    /\/+$/,
    '',
  );

  const seen = new Set<string>();
  const urlXml = entries
    .filter((e) => {
      const key = e.parentSlug
        ? `${e.parentSlug}/${e.slug}`
        : e.slug;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .map((e) => {
      const loc = e.parentSlug
        ? `${base}/category/${e.parentSlug}/${e.slug}/`
        : `${base}/category/${e.slug}/`;
      const changefreq = e.parentSlug ? 'weekly' : 'daily';
      const priority = e.parentSlug ? 0.6 : 0.8;
      return `  <url>\n    <loc>${escapeXml(loc)}</loc>\n    <changefreq>${changefreq}</changefreq>\n    <priority>${priority}</priority>\n  </url>`;
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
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
