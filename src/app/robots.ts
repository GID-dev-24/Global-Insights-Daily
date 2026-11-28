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

  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
      },
    ],
    sitemap: `${siteSettings.siteUrl.replace(/\/$/, '')}/sitemap.xml`,
  };
}
