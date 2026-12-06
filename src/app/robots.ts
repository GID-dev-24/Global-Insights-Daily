import type { MetadataRoute } from 'next';
import { getBaseSiteSettings } from '@/lib/content/repository';
import { isIndexingEnabled } from '@/lib/seo/metadata';

export default function robots(): MetadataRoute.Robots {
  const settings = getBaseSiteSettings();
  if (!settings.siteUrl || !isIndexingEnabled(settings)) {
    return {
      rules: [
        {
          userAgent: '*',
          disallow: '/',
        },
      ],
    };
  }

  const base = settings.siteUrl.replace(/\/$/, '');

  return {
    rules: [
      {
        userAgent: 'Googlebot',
        allow: '/',
        disallow: ['/search', '/tools', '/api/'],
      },
      {
        userAgent: 'Mediapartners-Google',
        allow: '/',
        disallow: ['/search', '/tools', '/api/'],
      },
      {
        userAgent: 'Google-Display-Ads-Bot',
        allow: '/',
        disallow: ['/search', '/tools', '/api/'],
      },
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/search', '/tools', '/api/'],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}
