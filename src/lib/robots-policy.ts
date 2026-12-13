import { getFrontendBase } from '@/lib/sitemap-xml';

export function isNonIndexableHost(hostname: string): boolean {
  const rawPublic = process.env.NEXT_PUBLIC_ALLOW_INDEXING?.trim().toLowerCase();
  const rawServer = process.env.ALLOW_INDEXING?.trim().toLowerCase();
  const explicitFlag = rawPublic ?? rawServer;
  if (explicitFlag === 'false' || explicitFlag === '0' || explicitFlag === 'no') {
    return true;
  }

  if (!hostname) return true;

  return (
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname === '::1' ||
    hostname.endsWith('.hostingersite.com') ||
    hostname.endsWith('.vercel.app') ||
    hostname.startsWith('cms.')
  );
}

export function buildRobotsTxtForHost(hostname: string): { body: string; indexable: boolean } {
  if (isNonIndexableHost(hostname)) {
    return {
      indexable: false,
      body: ['User-agent: *', 'Disallow: /', ''].join('\n'),
    };
  }

  const base = getFrontendBase();
  return {
    indexable: true,
    body: [
      'User-agent: *',
      'Allow: /',
      'Disallow: /api/',
      'Disallow: /search',
      '',
      `Sitemap: ${base}/sitemap_index.xml`,
      '',
    ].join('\n'),
  };
}
