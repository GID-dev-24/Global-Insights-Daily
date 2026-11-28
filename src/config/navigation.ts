import { categories, subcategories } from '@/content/categories';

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

const TOP_BAR_CATEGORY_SLUGS = new Set([
  'tech',
  'business',
  'fashion',
  'health',
  'digital-marketing',
  'lifestyle',
  'travel',
]);

function getCategoryDropdownItems(categoryId: string, categorySlug: string, categoryName: string): NavDropdownItem[] {
  const subs = subcategories
    .filter((sub) => sub.parentCategoryId === categoryId)
    .map((sub) => ({
      label: sub.name,
      href: `/category/${categorySlug}/${sub.slug}`,
    }));

  return [{ label: `All ${categoryName}`, href: `/category/${categorySlug}` }, ...subs];
}

const topBarCategoryItems: NavItem[] = categories
  .filter((cat) => TOP_BAR_CATEGORY_SLUGS.has(cat.slug))
  .map((cat) => ({
    id: cat.slug,
    label: cat.slug === 'digital-marketing' ? 'Marketing' : cat.name,
    href: `/category/${cat.slug}`,
    children: getCategoryDropdownItems(cat.id, cat.slug, cat.name),
  }));

const moreCategoryItems: NavDropdownItem[] = categories
  .filter((cat) => !TOP_BAR_CATEGORY_SLUGS.has(cat.slug))
  .map((cat) => ({
    label: cat.name,
    href: `/category/${cat.slug}`,
  }));

export const toolNavLinks = [
  { label: 'Free DA PA Checker', href: '/tools/da-pa-checker' },
  { label: 'Google Index Checker', href: '/tools/google-index-checker' },
  { label: 'Website Traffic Checker', href: '/tools/website-traffic-checker' },
  { label: 'XML Sitemap Generator', href: '/tools/xml-sitemap-generator' },
];

export const primaryNavItems: NavItem[] = [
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
