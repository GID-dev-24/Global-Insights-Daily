import { getPageSitemapEntries } from '@/lib/content/repository';

const FRONTEND_BASE = 'https://globalinsightsdaily.com';

export async function GET() {
  let entries: Array<{
    slug: string;
    modifiedAt?: string;
    title: string;
    canonical?: string;
  }> = [];

  try {
    entries = await getPageSitemapEntries();
  } catch {
    entries = [];
  }

  const base = (process.env.NEXT_PUBLIC_SITE_URL ?? FRONTEND_BASE).replace(
    /\/+$/,
    '',
  );

  const urlXml = entries
    .map((e) => {
      const loc = e.slug === '' || e.slug === 'home' ? `${base}/` : `${base}/${e.slug}/`;
      const lastmod = e.modifiedAt ? `    <lastmod>${escapeXml(e.modifiedAt)}</lastmod>\n` : '';
      return `  <url>\n    <loc>${escapeXml(loc)}</loc>\n${lastmod}    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`;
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
