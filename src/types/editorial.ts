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

export interface CategoryWithCount extends Category {
  articleCount: number;
}

export interface Author {
  id: string;
  slug: string;
  name: string;
  role: string;
  bio: string;
  avatar: MediaAsset;
  expertise: string[];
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

export interface Article {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  categorySlug: string;
  tagSlugs: string[];
  authorSlug: string;
  publishedAt: string;
  updatedAt?: string;
  coverImage: MediaAsset;
  content: ContentBlock[];
  flags: ArticleFlags;
}

export interface ArticleSummary {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  category: Category;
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
  editorialEmail: string;
  demoNotice: string;
  siteUrl: string | null;
  copyrightYear: number;
}

export interface WriteForUsGuidelineItem {
  id: string;
  title: string;
  description: string;
}

export interface WriteForUsBenefitItem {
  id: string;
  title: string;
  description: string;
}

export interface WriteForUsProcessStep {
  stepNumber: number;
  title: string;
  description: string;
}

export interface WriteForUsPageContent {
  seoTitle: string;
  seoDescription: string;
  hero: {
    eyebrow: string;
    title: string;
    subtitle: string;
    ctaLabel: string;
    image: MediaAsset;
  };
  intro: {
    heading: string;
    paragraphs: string[];
  };
  topicsSection: {
    heading: string;
    description: string;
  };
  guidelinesSection: {
    heading: string;
    recommendedWordCount: string;
    items: WriteForUsGuidelineItem[];
  };
  benefitsSection: {
    heading: string;
    items: WriteForUsBenefitItem[];
  };
  processSection: {
    heading: string;
    steps: WriteForUsProcessStep[];
  };
  formSection: {
    heading: string;
    description: string;
    demoNotice: string;
    attachmentNote: string;
    agreementLabel: string;
  };
}
