import type { SiteSettings } from '@/types/editorial';

function cleanEnv(value: string | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : null;
}

export function resolveDeploymentUrl(): string | null {
  const explicit = cleanEnv(process.env.NEXT_PUBLIC_SITE_URL);
  if (explicit) return explicit.replace(/\/+$/, '');
  const vercelProd = cleanEnv(process.env.VERCEL_PROJECT_PRODUCTION_URL);
  if (vercelProd) return `https://${vercelProd.replace(/^https?:\/\//, '').replace(/\/+$/, '')}`;
  const vercelPreview = cleanEnv(process.env.VERCEL_URL);
  if (vercelPreview) return `https://${vercelPreview.replace(/^https?:\/\//, '').replace(/\/+$/, '')}`;
  return null;
}

export function isStagingOrLocalUrl(rawUrl: string | null | undefined): boolean {
  if (!rawUrl) return true;
  try {
    const hostname = new URL(rawUrl).hostname.toLowerCase();
    return (
      hostname === 'localhost' ||
      hostname === '127.0.0.1' ||
      hostname === '0.0.0.0' ||
      hostname === 'extra-lightyellow-snail-46.hostingersite.com' ||
      hostname.endsWith('.hostingersite.com') ||
      hostname.endsWith('.vercel.app')
    );
  } catch {
    return true;
  }
}

export function resolveAllowIndexing(siteUrl: string | null | undefined): boolean {
  const rawPublic = cleanEnv(process.env.NEXT_PUBLIC_ALLOW_INDEXING)?.toLowerCase();
  const rawServer = cleanEnv(process.env.ALLOW_INDEXING)?.toLowerCase();
  const explicitFlag = rawPublic ?? rawServer;

  // Explicit opt-out always blocks indexing regardless of hostname.
  if (explicitFlag === 'false' || explicitFlag === '0' || explicitFlag === 'no') {
    return false;
  }

  // Staging/preview/local hosts remain noindex by default unless an explicit non-staging domain is active.
  if (!siteUrl || isStagingOrLocalUrl(siteUrl)) {
    return false;
  }

  if (explicitFlag !== undefined) {
    return explicitFlag === 'true' || explicitFlag === '1' || explicitFlag === 'yes';
  }

  return true;
}

const initialSiteUrl = resolveDeploymentUrl();

export const siteSettings: SiteSettings = {
  name: 'Global Insights Daily',
  tagline: 'Independent Analysis Across Technology, Business, Culture & Everyday Life',
  description:
    'Global Insights Daily is an editorial digital publication covering technology, business, digital marketing, health, fashion, lifestyle, travel, education, real estate, food, and sports.',
  editorialEmail: cleanEnv(process.env.NEXT_PUBLIC_EDITORIAL_EMAIL) ?? 'insightsdailyglobal@gmail.com',
  siteUrl: initialSiteUrl,
  allowIndexing: resolveAllowIndexing(initialSiteUrl),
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
