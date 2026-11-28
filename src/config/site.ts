import type { SiteSettings } from '@/types/editorial';

export const siteSettings: SiteSettings = {
  name: 'Global Insight Daily',
  tagline: 'Independent Analysis Across Business, Technology, Culture & World Affairs',
  description:
    'Global Insight Daily is a modern digital editorial magazine covering global business, artificial intelligence, technology, culture, lifestyle, health, and public affairs.',
  editorialEmail: 'editorial@globalinsightdaily.example',
  demoNotice:
    'Editorial demonstration edition featuring original sample journalism and local mock datasets.',
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL?.trim() || null,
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
  'sitemap',
  'sitemap.xml',
  'robots.txt',
  'api',
  '_next',
]);
