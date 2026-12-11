import type { MetadataRoute } from 'next';
import { getBaseSiteSettings } from '@/lib/content/repository';

const PRODUCTION_SITE_URL = 'https://globalinsightsdaily.com';

function isExplicitlyDisallowedDeployment(siteUrl: string | null | undefined): boolean {
  const rawPublic = process.env.NEXT_PUBLIC_ALLOW_INDEXING?.trim().toLowerCase();
  const rawServer = process.env.ALLOW_INDEXING?.trim().toLowerCase();
  const explicitFlag = rawPublic ?? rawServer;
  if (explicitFlag === 'false' || explicitFlag === '0' || explicitFlag === 'no') {
    return true;
  }

  if (!siteUrl) {
    return false;
  }

  try {
    const hostname = new URL(siteUrl).hostname.toLowerCase();
    return (
      hostname === 'extra-lightyellow-snail-46.hostingersite.com' ||
      hostname.endsWith('.hostingersite.com') ||
      hostname.endsWith('.vercel.app')
    );
  } catch {
    return false;
  }
}

export default function robots(): MetadataRoute.Robots {
  const settings = getBaseSiteSettings();
  if (isExplicitlyDisallowedDeployment(settings.siteUrl)) {
    return {
      rules: [
        {
          userAgent: '*',
          disallow: '/',
        },
      ],
    };
  }

  const base = (settings.siteUrl || PRODUCTION_SITE_URL).replace(/\/+$/, '');

  return {
    rules: [
      {
        userAgent: 'Googlebot',
        allow: '/',
        disallow: ['/api/', '/search'],
      },
      {
        userAgent: 'Bingbot',
        allow: '/',
        disallow: ['/api/', '/search'],
      },
      {
        userAgent: 'Mediapartners-Google',
        allow: '/',
        disallow: ['/api/', '/search'],
      },
      {
        userAgent: 'Google-Display-Ads-Bot',
        allow: '/',
        disallow: ['/api/', '/search'],
      },
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/api/', '/search'],
      },
    ],
    sitemap: `${base}/sitemap_index.xml`,
  };
}
