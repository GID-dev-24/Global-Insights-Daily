import type { HomepageSectionConfig } from '@/types/editorial';

export const homepageSections: {
  row1Main: HomepageSectionConfig[];
  row1Sidebar: HomepageSectionConfig[];
  techBand: HomepageSectionConfig;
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
      id: 'digital-marketing-section',
      title: 'Digital Marketing',
      categorySlug: 'digital-marketing',
      variant: 'feature-plus-grid',
      limit: 5,
      viewAllHref: '/category/digital-marketing',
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
  techBand: {
    id: 'tech-band',
    title: 'Tech',
    categorySlug: 'tech',
    variant: 'overlay-pair',
    limit: 2,
    viewAllHref: '/category/tech',
  },
  row2Main: [
    {
      id: 'real-estate-section',
      title: 'Real Estate',
      categorySlug: 'real-estate',
      variant: 'split-feature-list',
      limit: 5,
      viewAllHref: '/category/real-estate',
    },
    {
      id: 'food-recipe-section',
      title: 'Food & Recipe',
      categorySlug: 'food-recipe',
      variant: 'wide-plus-three',
      limit: 4,
      viewAllHref: '/category/food-recipe',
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
    'lifestyle',
    'health',
    'travel',
    'education',
  ],
};
