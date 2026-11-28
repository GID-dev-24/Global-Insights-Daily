export interface MediaAsset {
  id: string;
  url: string;
  fallbackUrl: string;
  alt: string;
  width: number;
  height: number;
  caption?: string;
  credit?: string;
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
}

export interface CategoryWithCount extends Category {
  articleCount: number;
  subcategories: SubcategoryWithCount[];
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
  isDemoProfile: boolean;
}

export interface Tag {
  id: string;
  slug: string;
  name: string;
}

export type ContentBlock =
  | {
      type: 'heading';
      id: string;
      level: 2 | 3;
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
    }
  | {
      type: 'list';
      ordered?: boolean;
      items: string[];
    };

export interface ArticleFlags {
  isFeatured?: boolean;
  isBreaking?: boolean;
  isTrending?: boolean;
  isEditorsPick?: boolean;
}

export type EditorialStatus = 'published' | 'needs_review';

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
  demoNotice: string;
  siteUrl: string | null;
  adsensePublisherId: string | null;
  googleSiteVerification: string | null;
  adsenseConsentReady: boolean;
  copyrightYear: number;
}
