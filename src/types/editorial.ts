export interface MediaVariants {
  thumbnail?: string;
  medium?: string;
  mediumLarge?: string;
  large?: string;
  card?: string;
  body?: string;
  featured?: string;
}

export interface MediaAsset {
  id: string;
  url: string;
  fallbackUrl: string;
  alt: string;
  width: number;
  height: number;
  caption?: string;
  credit?: string;
  variants?: MediaVariants;
}

export interface Category {
  id: string;
  slug: string;
  name: string;
  description: string;
}

export interface Subcategory {
  id: string;
  parentCategoryId: string;
  slug: string;
  name: string;
  description: string;
}

export interface SubcategoryWithCount extends Subcategory {
  parentCategorySlug: string;
  parentCategoryName: string;
  articleCount: number;
  seo?: ArticleSeoMetadata;
}

export interface CategoryWithCount extends Category {
  articleCount: number;
  subcategories: SubcategoryWithCount[];
  seo?: ArticleSeoMetadata;
}

export interface AuthorSocialLinks {
  website?: string;
  linkedin?: string;
  x?: string;
}

export interface Author {
  id: string;
  slug: string;
  name: string;
  categoryId: string;
  role: string;
  biography: string;
  profileImage: MediaAsset;
  socialLinks?: AuthorSocialLinks;
  seo?: ArticleSeoMetadata;
}

export interface Tag {
  id: string;
  slug: string;
  name: string;
  seo?: ArticleSeoMetadata;
}

export type ContentBlock =
    | {
        type: 'heading';
        id: string;
        level: 1 | 2 | 3 | 4 | 5 | 6;
        text: string;
      }
  | {
      type: 'paragraph';
      text: string;
    }
  | {
      type: 'quote';
      text: string;
      attribution?: string;
    }
  | {
      type: 'image';
      asset: MediaAsset;
      align?: 'left' | 'center' | 'right' | 'wide' | 'full';
      linkUrl?: string;
    }
  | {
      type: 'list';
      ordered?: boolean;
      items: string[];
    }
  | {
      type: 'table';
      headers: string[];
      rows: string[][];
    }
  | {
      type: 'cardGrid';
      layout: 'grid' | 'list';
      items: Array<{
        title: string;
        description: string;
        image?: MediaAsset;
        link?: { label: string; href: string };
      }>;
    };

export interface ArticleFlags {
  isFeatured?: boolean;
  isBreaking?: boolean;
  isTrending?: boolean;
  isEditorsPick?: boolean;
}

export type EditorialStatus = 'published' | 'draft' | 'needs_review';

export interface SeoRobotsDirectives {
  index?: boolean;
  follow?: boolean;
  noarchive?: boolean;
  nosnippet?: boolean;
  noimageindex?: boolean;
}

export interface ArticleSeoMetadata {
  metaTitle?: string;
  metaDescription?: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: {
    url: string;
    width?: number;
    height?: number;
    alt?: string;
  };
  twitterTitle?: string;
  twitterDescription?: string;
  twitterImage?: string;
  twitterCard?: 'summary' | 'summary_large_image';
  robots?: SeoRobotsDirectives;
  canonical?: string;
  schemaJsonLd?: Record<string, unknown>[];
  /** True when metadata was parsed from WordPress Rank Math getHead output. */
  fromRankMath?: boolean;
}

export interface Article {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  categoryId: string;
  subcategoryId: string;
  authorId: string;
  tagSlugs: string[];
  publishedAt: string;
  updatedAt?: string;
  coverImage: MediaAsset;
  content: ContentBlock[];
  flags: ArticleFlags;
  editorialStatus: EditorialStatus;
  reviewNote?: string;
  seo?: ArticleSeoMetadata;
}

export interface ArticleSummary {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  category: Category;
  subcategory: Subcategory;
  tags: Tag[];
  author: Author;
  publishedAt: string;
  updatedAt?: string;
  coverImage: MediaAsset;
  flags: ArticleFlags;
  readingTimeMinutes: number;
}

export interface ArticleDetail extends ArticleSummary {
  content: ContentBlock[];
  wordCount: number;
  headings: Array<{ id: string; level: 2 | 3; text: string }>;
  seo?: ArticleSeoMetadata;
}

export type HomepageSectionVariant =
  | 'featured-grid'
  | 'split-feature-list'
  | 'feature-plus-grid'
  | 'dual-compact'
  | 'overlay-pair'
  | 'wide-plus-three'
  | 'latest-grid'
  | 'sidebar-trending'
  | 'sidebar-carousel'
  | 'sidebar-list'
  | 'category-digest';

export interface HomepageSectionConfig {
  id: string;
  title: string;
  categorySlug?: string;
  variant: HomepageSectionVariant;
  limit: number;
  viewAllHref?: string;
}

export interface SiteSettings {
  name: string;
  tagline: string;
  description: string;
  editorialEmail: string | null;
  siteUrl: string | null;
  allowIndexing?: boolean;
  adsensePublisherId: string | null;
  googleSiteVerification: string | null;
  adsenseConsentReady: boolean;
  copyrightYear: number;
  quickTopicSlugs?: string[];
  topBarCategorySlugs?: string[];
}

export interface HomepageSectionsConfig {
  row1Main: HomepageSectionConfig[];
  row1Sidebar: HomepageSectionConfig[];
  techBand: HomepageSectionConfig;
  row2Main: HomepageSectionConfig[];
  row2Sidebar: HomepageSectionConfig[];
  additionalCoverageCategories: string[];
}

export interface StaticPage {
  slug: string;
  title: string;
  seoTitle: string;
  seoDescription: string;
  lastUpdated?: string;
  content: ContentBlock[];
  seo?: ArticleSeoMetadata;
}

export interface WriteForUsEditorialContent {
  seoTitle: string;
  seoDescription: string;
  seo?: ArticleSeoMetadata;
  title: string;
  coverImage?: MediaAsset;
  introParagraphs: string[];
  invitationHeading: string;
  invitationParagraphs: string[];
  acceptedTopicsHeading: string;
  acceptedTopicsIntro: string;
  guidelinesHeading: string;
  guidelines: string[];
  linksHeading: string;
  linksRequirements: string[];
  benefitsHeading: string;
  benefits: string[];
  notAcceptedHeading: string;
  notAccepted: string[];
  howToSubmitHeading: string;
  howToSubmitSteps: string[];
  ctaHeading: string;
  ctaDescription: string;
  ctaUnavailableNotice: string;
  bodyBlocks?: ContentBlock[];
}
