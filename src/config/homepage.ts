import type { HomepageSectionConfig } from '@/types/editorial';

export const homepageSections: {
  row1Main: HomepageSectionConfig[];
  row1Sidebar: HomepageSectionConfig[];
  aiBand: HomepageSectionConfig;
  row2Main: HomepageSectionConfig[];
  row2Sidebar: HomepageSectionConfig[];
  additionalCoverageCategories: string[];
} = {
  row1Main: [
    {
      id: 'business-section',
      title: 'Business',
      categorySlug: 'business',
      variant: 'split-feature-list',
      limit: 6,
      viewAllHref: '/category/business',
    },
    {
      id: 'celebrity-section',
      title: 'Celebrity',
      categorySlug: 'celebrity',
      variant: 'feature-plus-grid',
      limit: 5,
      viewAllHref: '/category/celebrity',
    },
  ],
  row1Sidebar: [
    {
      id: 'trending-now',
      title: 'Trending Now',
      variant: 'sidebar-trending',
      limit: 5,
    },
    {
      id: 'sports-carousel',
      title: 'Sports',
      categorySlug: 'sports',
      variant: 'sidebar-carousel',
      limit: 4,
      viewAllHref: '/category/sports',
    },
  ],
  aiBand: {
    id: 'ai-band',
    title: 'Artificial Intelligence',
    categorySlug: 'artificial-intelligence',
    variant: 'overlay-pair',
    limit: 2,
    viewAllHref: '/category/artificial-intelligence',
  },
  row2Main: [
    {
      id: 'entertainment-section',
      title: 'Entertainment',
      categorySlug: 'entertainment',
      variant: 'split-feature-list',
      limit: 5,
      viewAllHref: '/category/entertainment',
    },
    {
      id: 'tech-section',
      title: 'Tech',
      categorySlug: 'tech',
      variant: 'wide-plus-three',
      limit: 4,
      viewAllHref: '/category/tech',
    },
  ],
  row2Sidebar: [
    {
      id: 'fashion-sidebar',
      title: 'Fashion',
      categorySlug: 'fashion',
      variant: 'sidebar-list',
      limit: 5,
      viewAllHref: '/category/fashion',
    },
  ],
  additionalCoverageCategories: [
    'crypto',
    'gaming',
    'education',
    'health',
    'biography',
    'travel',
    'real-estate',
    'blog',
  ],
};
