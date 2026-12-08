export interface PaginationMeta {
  page: number;
  perPage: number;
  total: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
  previousPage: number | null;
  nextPage: number | null;
}

export interface PaginatedResult<T> {
  items: T[];
  pagination: PaginationMeta;
}

export interface WpRenderedField {
  rendered: string;
}

export interface WpMediaVariants {
  thumbnail?: string;
  medium?: string;
  mediumLarge?: string;
  large?: string;
  card?: string;
  body?: string;
  featured?: string;
}

export interface WpMediaSummary {
  id: number;
  url: string;
  alt: string;
  width: number;
  height: number;
  variants?: WpMediaVariants | null;
}

export interface WpMediaSizeEntry {
  source_url?: string;
  width?: number;
  height?: number;
}

export interface WpMediaDto {
  id: number;
  slug?: string;
  source_url?: string;
  alt_text?: string;
  caption?: WpRenderedField;
  media_details?: {
    width?: number;
    height?: number;
    sizes?: {
      thumbnail?: WpMediaSizeEntry;
      medium?: WpMediaSizeEntry;
      medium_large?: WpMediaSizeEntry;
      large?: WpMediaSizeEntry;
      'gid-card'?: WpMediaSizeEntry;
      'gid-body'?: WpMediaSizeEntry;
      'gid-featured'?: WpMediaSizeEntry;
    };
  };
}

export interface WpCategoryDto {
  id: number;
  name: string;
  slug: string;
  description?: string;
  parent: number;
  count: number;
  taxonomy?: string;
}

export interface WpTagDto {
  id: number;
  name: string;
  slug: string;
  count: number;
  taxonomy?: string;
}

export interface WpAuthorAcf {
  author_role?: string;
  primary_category?: number | null;
  author_categories?: number[];
}

export interface WpAuthorDto {
  id: number;
  slug: string;
  status?: string;
  title: WpRenderedField;
  content?: WpRenderedField;
  featured_media?: number;
  featured_media_data?: WpMediaSummary | null;
  published_article_count?: number;
  acf?: WpAuthorAcf;
  _embedded?: {
    'wp:featuredmedia'?: WpMediaDto[];
  };
}

export interface WpCatalogBootstrapResponse {
  categories: WpCategoryDto[];
  authors: WpAuthorDto[];
  tags: WpTagDto[];
  contactPage: WpPageDto | null;
  breaking?: WpAuthorArticleDto[];
  trending?: WpAuthorArticleDto[];
  latest?: WpAuthorArticleDto[];
  slugs?: string[];
}

export interface WpHomepageBootstrapResponse {
  featured: WpAuthorArticleDto[];
  breaking: WpAuthorArticleDto[];
  trending: WpAuthorArticleDto[];
  editorsPick?: WpAuthorArticleDto[];
  latest: WpAuthorArticleDto[];
  byCategory: Record<string, WpAuthorArticleDto[]>;
  bySubcategory?: Record<string, WpAuthorArticleDto[]>;
  categoryTotals?: Record<string, number>;
  perCategory?: number;
  generatedAt?: string;
}

export interface WpPublicPostAcf {
  author_profile?: number | null;
  is_featured?: boolean;
  is_breaking?: boolean;
  is_trending?: boolean;
  is_editors_pick?: boolean;
}

export interface WpPostDto {
  id: number;
  slug: string;
  status?: string;
  link?: string;
  date: string;
  date_gmt?: string;
  modified?: string;
  modified_gmt?: string;
  title: WpRenderedField;
  excerpt?: WpRenderedField;
  content?: WpRenderedField;
  featured_media?: number;
  categories?: number[];
  tags?: number[];
  acf?: WpPublicPostAcf;
  _embedded?: {
    'wp:featuredmedia'?: WpMediaDto[];
    'wp:term'?: Array<Array<WpCategoryDto | WpTagDto>>;
    'acf:post'?: WpAuthorDto[];
  };
}

export interface WpAuthorArticleDto {
  id: number;
  slug: string;
  date: string;
  date_gmt?: string;
  modified?: string;
  modified_gmt?: string;
  title: WpRenderedField;
  excerpt?: WpRenderedField;
  categories: number[];
  tags: number[];
  featured_media: number;
  featured_media_data?: WpMediaSummary | null;
  acf?: WpPublicPostAcf;
}

export interface WpContactFieldGroup {
  label?: string;
  placeholder?: string;
  validation_message?: string;
}

export interface WpContactPageAcf {
  contact_email?: string;
  form_heading?: string;
  form_description?: string;
  name_field?: WpContactFieldGroup;
  email_field?: WpContactFieldGroup;
  subject_field?: WpContactFieldGroup;
  message_field?: WpContactFieldGroup;
  submit_button_text?: string;
  success_heading?: string;
  success_message?: string;
  error_message?: string;
}

export interface WpToolPageAcf {
  short_name?: string;
  badge_label?: string;
  cta_label?: string;
}

export interface WpPageDto {
  id: number;
  slug: string;
  link?: string;
  parent?: number;
  modified?: string;
  modified_gmt?: string;
  title: WpRenderedField;
  content?: WpRenderedField;
  featured_media?: number;
  acf?: WpContactPageAcf | WpToolPageAcf | Record<string, unknown>;
  _embedded?: {
    'wp:featuredmedia'?: WpMediaDto[];
  };
}

export interface WpRankMathHeadResponse {
  success: boolean;
  head?: string;
}

export type RevalidateEventName =
  | 'post.created'
  | 'post.updated'
  | 'post.unpublished'
  | 'post.deleted'
  | 'category.updated'
  | 'author.updated'
  | 'page.updated'
  | 'homepage.updated';

export interface RevalidateWebhookPayload {
  event: RevalidateEventName;
  objectType?: 'post' | 'authors' | 'page' | 'category' | 'settings';
  objectId: number;
  slug?: string;
  previousSlug?: string;
  categorySlugs?: string[];
  previousCategorySlugs?: string[];
  subcategorySlugs?: string[];
  previousSubcategorySlugs?: string[];
  tagSlugs?: string[];
  previousTagSlugs?: string[];
  authorSlug?: string;
  previousAuthorSlug?: string;
  timestamp?: number;
  delivery?: string;
}

export class WordPressConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'WordPressConfigError';
  }
}

export class WordPressTimeoutError extends Error {
  readonly endpoint: string;

  constructor(endpoint: string, message: string) {
    super(message);
    this.name = 'WordPressTimeoutError';
    this.endpoint = endpoint;
  }
}

export class WordPressHttpError extends Error {
  readonly status: number;
  readonly code: string | null;
  readonly endpoint: string;

  constructor(status: number, code: string | null, endpoint: string, message: string) {
    super(message);
    this.name = 'WordPressHttpError';
    this.status = status;
    this.code = code;
    this.endpoint = endpoint;
  }
}

export class RateLimitedError extends WordPressHttpError {
  readonly retryAfterMs: number;
  readonly cooldownUntil: number;
  readonly retryAfterHeader: string | null;
  readonly fromCooldown: boolean;

  constructor(options: {
    endpoint: string;
    message: string;
    retryAfterMs: number;
    cooldownUntil: number;
    retryAfterHeader?: string | null;
    fromCooldown?: boolean;
  }) {
    super(429, 'rate_limited', options.endpoint, options.message);
    this.name = 'RateLimitedError';
    this.retryAfterMs = options.retryAfterMs;
    this.cooldownUntil = options.cooldownUntil;
    this.retryAfterHeader = options.retryAfterHeader ?? null;
    this.fromCooldown = Boolean(options.fromCooldown);
  }
}

export class WordPressQueueTimeoutError extends WordPressHttpError {
  readonly waitedMs: number;

  constructor(endpoint: string, waitedMs: number, message: string) {
    super(503, 'queue_timeout', endpoint, message);
    this.name = 'WordPressQueueTimeoutError';
    this.waitedMs = waitedMs;
  }
}

export class WordPressCircuitOpenError extends WordPressHttpError {
  readonly retryAfterMs: number;
  readonly openUntil: number;

  constructor(endpoint: string, retryAfterMs: number, openUntil: number, message: string) {
    super(503, 'circuit_open', endpoint, message);
    this.name = 'WordPressCircuitOpenError';
    this.retryAfterMs = retryAfterMs;
    this.openUntil = openUntil;
  }
}

export class WordPressServiceUnavailableError extends WordPressHttpError {
  readonly retryAfterSeconds: number;
  readonly causeError?: unknown;

  constructor(
    endpoint: string,
    retryAfterSeconds: number,
    message: string,
    causeError?: unknown,
  ) {
    super(503, 'service_unavailable', endpoint, message);
    this.name = 'WordPressServiceUnavailableError';
    this.retryAfterSeconds = Math.max(1, Math.ceil(retryAfterSeconds));
    this.causeError = causeError;
  }
}
