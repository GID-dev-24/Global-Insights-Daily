import type { ArticleSummary } from '@/types/editorial';

export const DEFAULT_HOMEPAGE_TEASER_LIMIT = 30;
const FALLBACK_EDITORIAL_IMAGE_PATH = '/images/fallback-editorial.svg';

export interface HomepageTeaserItem {
  article: ArticleSummary;
  categoryKey: string;
  categoryName: string;
  categoryHrefSlug: string;
  matchedLevel: 'category' | 'subcategory';
}

export interface HomepageTeaserSelectionStats {
  totalSelected: number;
  targetMax: number;
  parentCategoriesUsed: number;
  subcategoriesUsed: number;
  skippedDuplicateImages: number;
  skippedCategoriesWithoutUniqueImage: number;
  ineligibleFilteredOut: number;
  reasonIfBelowTarget: string | null;
}

export interface HomepageTeaserSelectionResult {
  items: HomepageTeaserItem[];
  stats: HomepageTeaserSelectionStats;
}

type ArticleWithOptionalStatus = ArticleSummary & {
  editorialStatus?: string;
  status?: string;
  hasPassword?: boolean;
  isPasswordProtected?: boolean;
  post_password?: string;
};

export function isEligiblePublishedPublicArticle(article: ArticleSummary): boolean {
  if (!article || !article.id || !article.slug) {
    return false;
  }
  const extended = article as ArticleWithOptionalStatus;
  if (extended.editorialStatus && extended.editorialStatus !== 'published') {
    return false;
  }
  if (extended.status && extended.status !== 'publish') {
    return false;
  }
  if (
    extended.hasPassword === true ||
    extended.isPasswordProtected === true ||
    (typeof extended.post_password === 'string' && extended.post_password.trim().length > 0)
  ) {
    return false;
  }
  return true;
}

export function normalizeTeaserImageUrl(rawUrl: string | undefined | null): string | null {
  if (!rawUrl || typeof rawUrl !== 'string') {
    return null;
  }
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return null;
  }
  if (trimmed === FALLBACK_EDITORIAL_IMAGE_PATH) {
    return FALLBACK_EDITORIAL_IMAGE_PATH;
  }

  try {
    const parsed = new URL(trimmed, 'https://globalinsightsdaily.com');
    const cleanPath = parsed.pathname.replace(/\/+$/, '').toLowerCase();
    // Strip WP size suffixes (-300x200, -1024x683, -card) only for host-relative media dedupe
    // if matching the exact same base file, while preserving full normalized path comparison.
    return `${parsed.origin.toLowerCase()}${cleanPath}`;
  } catch {
    return trimmed.toLowerCase();
  }
}

function getNormalizedImageSignature(article: ArticleSummary): {
  attachmentId: string | null;
  normalizedUrls: string[];
} {
  const cover = article.coverImage;
  const urls = new Set<string>();
  const primary = normalizeTeaserImageUrl(cover?.url);
  if (primary) {
    urls.add(primary);
  }
  if (cover?.variants) {
    for (const variantUrl of Object.values(cover.variants)) {
      const normalized = normalizeTeaserImageUrl(variantUrl);
      if (normalized) {
        urls.add(normalized);
      }
    }
  }

  // Detect WP media attachment IDs (format: `wp-media-<id>`) and real local cover IDs (ignore synthetic `wp-cover-<postId>`)
  let attachmentId: string | null = null;
  const rawId = cover?.id?.trim();
  if (rawId && !rawId.startsWith('wp-cover-')) {
    if (rawId.startsWith('wp-media-')) {
      const wpNum = rawId.slice('wp-media-'.length).trim();
      if (wpNum && !wpNum.startsWith('wp-cover-')) {
        attachmentId = `wp-media:${wpNum.toLowerCase()}`;
      }
    } else {
      attachmentId = `media:${rawId.toLowerCase()}`;
    }
  }

  return {
    attachmentId,
    normalizedUrls: Array.from(urls),
  };
}

function toTimestampMs(iso: string | undefined): number {
  if (!iso) return 0;
  const ts = Date.parse(iso);
  return Number.isFinite(ts) ? ts : 0;
}

function compareNewestFirst(a: ArticleSummary, b: ArticleSummary): number {
  const diff = toTimestampMs(b.publishedAt) - toTimestampMs(a.publishedAt);
  if (diff !== 0) return diff;
  return a.slug.localeCompare(b.slug);
}

/**
 * Select up to `maxCards` (default 30) latest published public article teaser cards across
 * distinct categories/subcategories such that:
 * - At most 1 article per distinct category/subcategory bucket is shown
 * - No article appears more than once
 * - No category badge/route repeats
 * - Every card uses a unique image (checked by both media attachment ID and normalized image URL)
 * - Unpublished / password-protected articles are excluded
 */
export function selectHomepageCategoryTeasers(
  candidates: readonly ArticleSummary[],
  maxCards = DEFAULT_HOMEPAGE_TEASER_LIMIT,
): HomepageTeaserSelectionResult {
  const boundedMax = Math.max(0, Math.floor(maxCards));
  const eligibleBySlug = new Map<string, ArticleSummary>();
  let ineligibleFilteredOut = 0;

  for (const item of candidates) {
    if (!isEligiblePublishedPublicArticle(item)) {
      ineligibleFilteredOut += 1;
      continue;
    }
    const slugKey = item.slug.trim().toLowerCase();
    if (!eligibleBySlug.has(slugKey)) {
      eligibleBySlug.set(slugKey, item);
    }
  }

  const sortedPool = Array.from(eligibleBySlug.values()).sort(compareNewestFirst);

  const byParentCategory = new Map<
    string,
    { key: string; name: string; hrefSlug: string; articles: ArticleSummary[] }
  >();
  const bySubcategory = new Map<
    string,
    { key: string; name: string; hrefSlug: string; articles: ArticleSummary[] }
  >();

  for (const article of sortedPool) {
    const parentSlug = article.category?.slug?.trim().toLowerCase();
    if (parentSlug) {
      let group = byParentCategory.get(parentSlug);
      if (!group) {
        group = {
          key: `cat:${parentSlug}`,
          name: article.category.name,
          hrefSlug: parentSlug,
          articles: [],
        };
        byParentCategory.set(parentSlug, group);
      }
      group.articles.push(article);
    }

    const subSlug = article.subcategory?.slug?.trim().toLowerCase();
    const subId = article.subcategory?.id ?? '';
    const isSyntheticGeneral =
      !subSlug || subSlug === 'general' || subId.endsWith('-sub-general');
    if (parentSlug && subSlug && !isSyntheticGeneral) {
      const compositeSlug = `${parentSlug}/${subSlug}`;
      let subGroup = bySubcategory.get(compositeSlug);
      if (!subGroup) {
        subGroup = {
          key: `sub:${compositeSlug}`,
          name: article.subcategory.name,
          hrefSlug: compositeSlug,
          articles: [],
        };
        bySubcategory.set(compositeSlug, subGroup);
      }
      subGroup.articles.push(article);
    }
  }

  const usedArticleIds = new Set<string>();
  const usedArticleSlugs = new Set<string>();
  const usedCategoryKeys = new Set<string>();
  const usedCategoryNames = new Set<string>();
  const usedCategoryHrefSlugs = new Set<string>();
  const usedMediaIds = new Set<string>();
  const usedImageUrls = new Set<string>();

  const selected: HomepageTeaserItem[] = [];
  let parentCategoriesUsed = 0;
  let subcategoriesUsed = 0;
  let skippedDuplicateImages = 0;
  let skippedCategoriesWithoutUniqueImage = 0;

  const tryPickFromBucket = (
    bucket: { key: string; name: string; hrefSlug: string; articles: ArticleSummary[] },
    matchedLevel: 'category' | 'subcategory',
  ): boolean => {
    const cleanNameKey = bucket.name.trim().toLowerCase();
    const cleanHrefKey = bucket.hrefSlug.trim().toLowerCase();
    if (
      usedCategoryKeys.has(bucket.key) ||
      usedCategoryNames.has(cleanNameKey) ||
      usedCategoryHrefSlugs.has(cleanHrefKey)
    ) {
      return false;
    }

    let sawDuplicateImageCandidate = false;
    for (const candidate of bucket.articles) {
      const slugKey = candidate.slug.trim().toLowerCase();
      if (usedArticleIds.has(candidate.id) || usedArticleSlugs.has(slugKey)) {
        continue;
      }

      const sig = getNormalizedImageSignature(candidate);
      const imageAlreadyUsed =
        (sig.attachmentId !== null && usedMediaIds.has(sig.attachmentId)) ||
        sig.normalizedUrls.some((u) => usedImageUrls.has(u));

      if (imageAlreadyUsed) {
        skippedDuplicateImages += 1;
        sawDuplicateImageCandidate = true;
        continue;
      }

      usedArticleIds.add(candidate.id);
      usedArticleSlugs.add(slugKey);
      usedCategoryKeys.add(bucket.key);
      usedCategoryNames.add(cleanNameKey);
      usedCategoryHrefSlugs.add(cleanHrefKey);
      if (sig.attachmentId) {
        usedMediaIds.add(sig.attachmentId);
      }
      for (const u of sig.normalizedUrls) {
        usedImageUrls.add(u);
      }

      selected.push({
        article: candidate,
        categoryKey: bucket.key,
        categoryName: bucket.name,
        categoryHrefSlug: bucket.hrefSlug,
        matchedLevel,
      });
      if (matchedLevel === 'category') {
        parentCategoriesUsed += 1;
      } else {
        subcategoriesUsed += 1;
      }
      return true;
    }

    if (sawDuplicateImageCandidate) {
      skippedCategoriesWithoutUniqueImage += 1;
    }
    return false;
  };

  // Pass 1: latest eligible unique-image article per distinct parent category
  const parentGroups = Array.from(byParentCategory.values()).sort((a, b) =>
    compareNewestFirst(a.articles[0], b.articles[0]),
  );
  for (const group of parentGroups) {
    if (selected.length >= boundedMax) break;
    tryPickFromBucket(group, 'category');
  }

  // Pass 2: fill remaining slots up to maxCards across distinct subcategories
  if (selected.length < boundedMax) {
    const subGroups = Array.from(bySubcategory.values()).sort((a, b) =>
      compareNewestFirst(a.articles[0], b.articles[0]),
    );
    for (const group of subGroups) {
      if (selected.length >= boundedMax) break;
      tryPickFromBucket(group, 'subcategory');
    }
  }

  let reasonIfBelowTarget: string | null = null;
  if (selected.length < boundedMax) {
    reasonIfBelowTarget = `Selected ${selected.length} of ${boundedMax} target cards: limited by available distinct categories/subcategories (${byParentCategory.size} parent, ${bySubcategory.size} sub) and unique-image constraints (${skippedDuplicateImages} duplicate-image candidates skipped, ${skippedCategoriesWithoutUniqueImage} categories skipped for lacking unique images).`;
  }

  return {
    items: selected,
    stats: {
      totalSelected: selected.length,
      targetMax: boundedMax,
      parentCategoriesUsed,
      subcategoriesUsed,
      skippedDuplicateImages,
      skippedCategoriesWithoutUniqueImage,
      ineligibleFilteredOut,
      reasonIfBelowTarget,
    },
  };
}
