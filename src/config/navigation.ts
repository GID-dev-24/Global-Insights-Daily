import type { CategoryWithCount } from '@/types/editorial';

export interface NavDropdownItem {
  label: string;
  href: string;
  description?: string;
}

export interface NavItem {
  id: string;
  label: string;
  href: string;
  children?: NavDropdownItem[];
}

const DEFAULT_TOP_BAR_CATEGORY_SLUGS = [
  'tech',
  'business',
  'fashion',
  'health',
  'digital-marketing',
  'lifestyle',
  'travel',
];

export const toolNavLinks = [
  { label: 'DA PA Checker', href: '/tools/da-pa-checker' },
  { label: 'Google Index Checker', href: '/tools/google-index-checker' },
  { label: 'Website Traffic Checker', href: '/tools/website-traffic-checker' },
  { label: 'XML Sitemap Generator', href: '/tools/xml-sitemap-generator' },
];

export function buildPrimaryNavItems(
  categories: CategoryWithCount[],
  topBarCategorySlugs?: string[],
): NavItem[] {
  const topSlugs = new Set(
    topBarCategorySlugs && topBarCategorySlugs.length > 0
      ? topBarCategorySlugs
      : DEFAULT_TOP_BAR_CATEGORY_SLUGS,
  );

  const topBarCategoryItems: NavItem[] = categories
    .filter((cat) => topSlugs.has(cat.slug))
    .map((cat) => ({
      id: cat.slug,
      label: cat.slug === 'digital-marketing' ? 'Marketing' : cat.name,
      href: `/category/${cat.slug}`,
      children: [
        { label: `All ${cat.name}`, href: `/category/${cat.slug}` },
        ...cat.subcategories.map((sub) => ({
          label: sub.name,
          href: `/category/${cat.slug}/${sub.slug}`,
        })),
      ],
    }));

  const moreCategoryItems: NavDropdownItem[] = categories
    .filter((cat) => !topSlugs.has(cat.slug))
    .map((cat) => ({
      label: cat.name,
      href: `/category/${cat.slug}`,
    }));

  return [
    { id: 'home', label: 'Home', href: '/' },
    ...topBarCategoryItems,
    {
      id: 'tools',
      label: 'Tools',
      href: '/tools',
      children: [
        { label: 'All SEO Tools', href: '/tools' },
        ...toolNavLinks,
      ],
    },
    {
      id: 'more',
      label: 'More',
      href: '/sitemap.xml',
      children: moreCategoryItems,
    },
    { id: 'contact', label: 'Contact Us', href: '/contact-us' },
  ];
}

export const utilityLinks = [
  { label: 'Write for Us', href: '/write-for-us' },
  { label: 'About Us', href: '/about-us' },
  { label: 'Editorial Policy', href: '/editorial-policy' },
  { label: 'Sitemap', href: '/sitemap.xml' },
  { label: 'Contact', href: '/contact-us' },
];

export const footerLegalLinks = [
  { label: 'Home', href: '/' },
  { label: 'About Us', href: '/about-us' },
  { label: 'Contact Us', href: '/contact-us' },
  { label: 'Write for Us', href: '/write-for-us' },
  { label: 'Editorial Policy', href: '/editorial-policy' },
  { label: 'Corrections Policy', href: '/corrections-policy' },
  { label: 'Disclaimer', href: '/disclaimer' },
  { label: 'Privacy Policy', href: '/privacy-policy' },
  { label: 'Cookie Policy', href: '/cookie-policy' },
  { label: 'Terms', href: '/terms' },
  { label: 'SEO Tools', href: '/tools' },
  { label: 'Sitemap', href: '/sitemap.xml' },
];

export const socialLinks = [
  {
    id: 'linkedin',
    label: 'LinkedIn',
    href: 'https://www.linkedin.com/company/global-insights-daily',
  },
  {
    id: 'x',
    label: 'X',
    href: 'https://x.com/GlobalInsibl',
  },
  {
    id: 'instagram',
    label: 'Instagram',
    href: 'https://www.instagram.com/insightsdailyglobal/',
  },
  {
    id: 'facebook',
    label: 'Facebook',
    href: 'https://www.facebook.com/people/Global-Insights-Daily/61597071221329/',
  },
] as const;
