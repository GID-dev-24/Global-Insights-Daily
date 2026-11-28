import type { SiteSettings } from '@/types/editorial';

function cleanEnv(value: string | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : null;
}

export const siteSettings: SiteSettings = {
  name: 'Global Insight Daily',
  tagline: 'Independent Analysis Across Technology, Business, Culture & Everyday Life',
  description:
    'Global Insight Daily is an editorial digital publication covering technology, business, digital marketing, health, fashion, lifestyle, travel, education, real estate, food, and sports.',
  editorialEmail: cleanEnv(process.env.NEXT_PUBLIC_EDITORIAL_EMAIL),
  demoNotice:
    'Editorial demonstration edition featuring sample articles and local mock datasets.',
  siteUrl: cleanEnv(process.env.NEXT_PUBLIC_SITE_URL),
  adsensePublisherId: cleanEnv(process.env.NEXT_PUBLIC_ADSENSE_PUBLISHER_ID),
  googleSiteVerification: cleanEnv(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION),
  adsenseConsentReady: process.env.NEXT_PUBLIC_ADSENSE_CONSENT_READY === 'true',
  copyrightYear: 2026,
};

export const RESERVED_APP_SLUGS = new Set([
  'category',
  'author',
  'tag',
  'search',
  'about-us',
  'contact-us',
  'write-for-us',
  'tools',
  'privacy-policy',
  'terms',
  'cookie-policy',
  'disclaimer',
  'editorial-policy',
  'corrections-policy',
  'ads.txt',
  'sitemap',
  'sitemap.xml',
  'robots.txt',
  'api',
  '_next',
]);
