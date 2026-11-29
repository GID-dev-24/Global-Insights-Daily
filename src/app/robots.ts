import type { MetadataRoute } from 'next';
import { getSiteSettings } from '@/lib/content/repository';

export default async function robots(): Promise<MetadataRoute.Robots> {
  const settings = await getSiteSettings();
  if (!settings.siteUrl) {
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
