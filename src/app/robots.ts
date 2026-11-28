import type { MetadataRoute } from 'next';
import { siteSettings } from '@/config/site';

export default function robots(): MetadataRoute.Robots {
  if (!siteSettings.siteUrl) {
    return {
      rules: [
        {
          userAgent: '*',
          disallow: '/',
        },
      ],
    };
  }

  const base = siteSettings.siteUrl.replace(/\/$/, '');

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
