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

export const primaryNavItems: NavItem[] = [
  { id: 'home', label: 'Home', href: '/' },
  {
    id: 'business',
    label: 'Business',
    href: '/category/business',
    children: [
      { label: 'Business Overview', href: '/category/business' },
      { label: 'Real Estate', href: '/category/real-estate' },
      { label: 'Crypto & Digital Finance', href: '/category/crypto' },
    ],
  },
  {
    id: 'crypto',
    label: 'Crypto',
    href: '/category/crypto',
  },
  {
    id: 'entertainment',
    label: 'Entertainment',
    href: '/category/entertainment',
    children: [
      { label: 'Entertainment', href: '/category/entertainment' },
      { label: 'Celebrity', href: '/category/celebrity' },
      { label: 'Gaming', href: '/category/gaming' },
    ],
  },
  {
    id: 'tech',
    label: 'Tech',
    href: '/category/tech',
    children: [
      { label: 'Technology', href: '/category/tech' },
      { label: 'Artificial Intelligence', href: '/category/artificial-intelligence' },
      { label: 'Gaming & Hardware', href: '/category/gaming' },
    ],
  },
  {
    id: 'fashion',
    label: 'Fashion',
    href: '/category/fashion',
    children: [
      { label: 'Fashion', href: '/category/fashion' },
      { label: 'Lifestyle', href: '/category/lifestyle' },
    ],
  },
  {
    id: 'news',
    label: 'News',
    href: '/category/news',
    children: [
      { label: 'World & Public Affairs', href: '/category/news' },
      { label: 'Education', href: '/category/education' },
      { label: 'Health', href: '/category/health' },
    ],
  },
  {
    id: 'travel',
    label: 'Travel',
    href: '/category/travel',
  },
  {
    id: 'tools',
    label: 'Tools',
    href: '/tools',
    children: [
      { label: 'All SEO Tools', href: '/tools' },
      { label: 'Free DA PA Checker', href: '/tools/da-pa-checker' },
      { label: 'Google Index Checker', href: '/tools/google-index-checker' },
      { label: 'Website Traffic Checker', href: '/tools/website-traffic-checker' },
      { label: 'XML Sitemap Generator', href: '/tools/xml-sitemap-generator' },
    ],
  },
  {
    id: 'more',
    label: 'More',
    href: '/sitemap',
    children: [
      { label: 'Artificial Intelligence', href: '/category/artificial-intelligence' },
      { label: 'Sports', href: '/category/sports' },
      { label: 'Health', href: '/category/health' },
      { label: 'Lifestyle', href: '/category/lifestyle' },
      { label: 'Biography', href: '/category/biography' },
      { label: 'Education', href: '/category/education' },
      { label: 'Real Estate', href: '/category/real-estate' },
      { label: 'Celebrity', href: '/category/celebrity' },
      { label: 'Gaming', href: '/category/gaming' },
      { label: 'Blog', href: '/category/blog' },
    ],
  },
  { id: 'contact', label: 'Contact Us', href: '/contact-us' },
];

export const utilityLinks = [
  { label: 'Write for Us', href: '/write-for-us' },
  { label: 'About Us', href: '/about-us' },
  { label: 'Sitemap', href: '/sitemap' },
  { label: 'Contact', href: '/contact-us' },
];

export const footerLegalLinks = [
  { label: 'Home', href: '/' },
  { label: 'SEO Tools', href: '/tools' },
  { label: 'Write for Us', href: '/write-for-us' },
  { label: 'About Us', href: '/about-us' },
  { label: 'Privacy Policy', href: '/privacy-policy' },
  { label: 'Terms', href: '/terms' },
  { label: 'Sitemap', href: '/sitemap' },
  { label: 'Contact Us', href: '/contact-us' },
];

export const toolNavLinks = [
  { label: 'Free DA PA Checker', href: '/tools/da-pa-checker' },
  { label: 'Google Index Checker', href: '/tools/google-index-checker' },
  { label: 'Website Traffic Checker', href: '/tools/website-traffic-checker' },
  { label: 'XML Sitemap Generator', href: '/tools/xml-sitemap-generator' },
];
