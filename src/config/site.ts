import type { SiteSettings } from '@/types/editorial';

function cleanEnv(value: string | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : null;
}

function resolveDeploymentUrl(): string | null {
  const explicit = cleanEnv(process.env.NEXT_PUBLIC_SITE_URL);
  if (explicit) return explicit;
  const vercelProd = cleanEnv(process.env.VERCEL_PROJECT_PRODUCTION_URL);
  if (vercelProd) return `https://${vercelProd.replace(/^https?:\/\//, '')}`;
  const vercelPreview = cleanEnv(process.env.VERCEL_URL);
  if (vercelPreview) return `https://${vercelPreview.replace(/^https?:\/\//, '')}`;
  return null;
}

export const siteSettings: SiteSettings = {
  name: 'Global Insights Daily',
  tagline: 'Independent Analysis Across Technology, Business, Culture & Everyday Life',
  description:
    'Global Insights Daily is an editorial digital publication covering technology, business, digital marketing, health, fashion, lifestyle, travel, education, real estate, food, and sports.',
  editorialEmail: cleanEnv(process.env.NEXT_PUBLIC_EDITORIAL_EMAIL) ?? 'insightsdailyglobal@gmail.com',
  siteUrl: resolveDeploymentUrl(),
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
