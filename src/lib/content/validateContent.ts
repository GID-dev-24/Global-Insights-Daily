import fs from 'node:fs';
import path from 'node:path';
import { RESERVED_APP_SLUGS } from '../../config/site';
import { loadCmsCatalog, resolveWebRoot } from './cms';

const REQUIRED_STATIC_PAGE_SLUGS = [
  'about-us',
  'contact-us',
  'editorial-policy',
  'corrections-policy',
  'disclaimer',
  'privacy-policy',
  'cookie-policy',
  'terms',
];

export interface ContentValidationResult {
  valid: boolean;
  errors: string[];
  stats: {
    parentCategories: number;
    subcategories: number;
    authors: number;
    totalArticles: number;
    publishedArticles: number;
    draftOrReviewArticles: number;
    staticPages: number;
  };
}

function assertLocalImageExists(
  webRoot: string,
  url: string,
  contextLabel: string,
  errors: string[],
) {
  if (!url.startsWith('/')) return;
  const diskPath = path.join(webRoot, 'public', url.replace(/^\/+/, ''));
  if (!fs.existsSync(diskPath)) {
    errors.push(`${contextLabel} references missing public image: ${url}`);
  }
}

export function validateContentCatalog(): ContentValidationResult {
  const errors: string[] = [];
  const webRoot = resolveWebRoot();
  const catalog = loadCmsCatalog();
  const {
    categories,
    subcategories,
    authors,
    articles,
    staticPages,
    writeForUsContent,
    homepageSettings,
    siteSettings,
  } = catalog;

  if (categories.length === 0) {
    errors.push('At least 1 parent category is required in content/categories.');
  }
  if (authors.length === 0) {
    errors.push('At least 1 author is required in content/authors.');
  }

  const categoryById = new Map<string, (typeof categories)[number]>();
  const categorySlugSet = new Set<string>();
  for (const cat of categories) {
    if (!cat.id || !cat.slug || !cat.name) {
      errors.push(`Category ${cat.id || cat.slug || '(unknown)'} is missing id, slug, or name.`);
    }
    if (categoryById.has(cat.id)) {
      errors.push(`Duplicate category id: ${cat.id}`);
    }
    if (categorySlugSet.has(cat.slug)) {
      errors.push(`Duplicate category slug: ${cat.slug}`);
    }
    categoryById.set(cat.id, cat);
    categorySlugSet.add(cat.slug);
  }

  const subcategoryById = new Map<string, (typeof subcategories)[number]>();
  const scopedSubSlugSet = new Set<string>();
  for (const sub of subcategories) {
    if (!sub.id || !sub.slug || !sub.name) {
      errors.push(`Subcategory ${sub.id || '(unknown)'} is missing id, slug, or name.`);
    }
    if (!categoryById.has(sub.parentCategoryId)) {
      errors.push(
        `Subcategory ${sub.id} references missing parent category ${sub.parentCategoryId}.`,
      );
    }
    if (subcategoryById.has(sub.id)) {
      errors.push(`Duplicate subcategory id: ${sub.id}`);
    }
    const scopedKey = `${sub.parentCategoryId}::${sub.slug}`;
    if (scopedSubSlugSet.has(scopedKey)) {
      errors.push(`Duplicate subcategory slug under ${sub.parentCategoryId}: ${sub.slug}`);
    }
    subcategoryById.set(sub.id, sub);
    scopedSubSlugSet.add(scopedKey);
  }

  const authorById = new Map<string, (typeof authors)[number]>();
  const authorSlugSet = new Set<string>();
  const authorNameSet = new Set<string>();
  const authorAvatarSet = new Set<string>();

  for (const author of authors) {
    if (!author.id || !author.slug || !author.name) {
      errors.push(`Author ${author.id || '(unknown)'} is missing id, slug, or name.`);
    }
    if (authorById.has(author.id)) {
      errors.push(`Duplicate author id: ${author.id}`);
    }
    if (authorSlugSet.has(author.slug)) {
      errors.push(`Duplicate author slug: ${author.slug}`);
    }
    if (authorNameSet.has(author.name.toLowerCase())) {
      errors.push(`Duplicate author name: ${author.name}`);
    }
    if (authorAvatarSet.has(author.profileImage.url)) {
      errors.push(
        `Author profile image ${author.profileImage.url} is reused across authors (${author.id}).`,
      );
    }
    if (!categoryById.has(author.categoryId)) {
      errors.push(
        `Author ${author.id} references invalid parent categoryId: ${author.categoryId}`,
      );
    }
    assertLocalImageExists(
      webRoot,
      author.profileImage.url,
      `Author ${author.id}`,
      errors,
    );
    authorById.set(author.id, author);
    authorSlugSet.add(author.slug);
    authorNameSet.add(author.name.toLowerCase());
    authorAvatarSet.add(author.profileImage.url);
  }

  const articleIdSet = new Set<string>();
  const articleSlugSet = new Set<string>();
  const authorAssignedCategories = new Map<string, Set<string>>();

  for (const article of articles) {
    if (articleIdSet.has(article.id)) {
      errors.push(`Duplicate article id: ${article.id}`);
    }
    if (articleSlugSet.has(article.slug)) {
      errors.push(`Duplicate article slug: ${article.slug}`);
    }
    if (RESERVED_APP_SLUGS.has(article.slug)) {
      errors.push(`Article slug collides with reserved route: ${article.slug}`);
    }
    articleIdSet.add(article.id);
    articleSlugSet.add(article.slug);

    const category = categoryById.get(article.categoryId);
    if (!category) {
      errors.push(`Article ${article.id} references unknown categoryId: ${article.categoryId}`);
    }

    const subcategory = subcategoryById.get(article.subcategoryId);
    if (!subcategory) {
      errors.push(
        `Article ${article.id} references unknown subcategoryId: ${article.subcategoryId}`,
      );
    } else if (subcategory.parentCategoryId !== article.categoryId) {
      errors.push(
        `Article ${article.id} assigns subcategory ${subcategory.id} (parent ${subcategory.parentCategoryId}) under mismatched categoryId ${article.categoryId}.`,
      );
    }

    const author = authorById.get(article.authorId);
    if (!author) {
      errors.push(`Article ${article.id} references unknown authorId: ${article.authorId}`);
    } else {
      if (author.categoryId !== article.categoryId) {
        errors.push(
          `Author isolation violation on ${article.id}: author ${author.id} belongs to ${author.categoryId}, cannot author under ${article.categoryId}.`,
        );
      }
      const seenCats = authorAssignedCategories.get(author.id) ?? new Set<string>();
      seenCats.add(article.categoryId);
      authorAssignedCategories.set(author.id, seenCats);
    }

    if (!article.coverImage.alt || article.coverImage.alt.trim().length < 4) {
      errors.push(`Article ${article.id} is missing meaningful coverImage.alt text.`);
    }
    assertLocalImageExists(
      webRoot,
      article.coverImage.url,
      `Article ${article.id}`,
      errors,
    );

    if (Number.isNaN(new Date(article.publishedAt).getTime())) {
      errors.push(`Article ${article.id} has invalid publishedAt date: ${article.publishedAt}`);
    }
    if (article.updatedAt && Number.isNaN(new Date(article.updatedAt).getTime())) {
      errors.push(`Article ${article.id} has invalid updatedAt date: ${article.updatedAt}`);
    }

    if (article.content.length === 0) {
      errors.push(`Article ${article.id} has empty content blocks.`);
    }

    const rawText = [
      article.title,
      article.excerpt,
      ...article.content.map((b) => ('text' in b ? b.text : '')),
    ]
      .join(' ')
      .toLowerCase();
    if (rawText.includes('lorem ipsum')) {
      errors.push(`Article ${article.id} contains Lorem Ipsum placeholder text.`);
    }
  }

  for (const [authorId, seenCats] of authorAssignedCategories.entries()) {
    if (seenCats.size > 1) {
      errors.push(
        `Author ${authorId} is assigned to multiple parent categories: ${Array.from(seenCats).join(', ')}`,
      );
    }
  }

  for (const requiredSlug of REQUIRED_STATIC_PAGE_SLUGS) {
    if (!staticPages.some((p) => p.slug === requiredSlug)) {
      errors.push(`Missing CMS static page: content/static-pages/${requiredSlug}.md`);
    }
  }

  if (!writeForUsContent.title || writeForUsContent.guidelines.length < 1) {
    errors.push('Invalid CMS Write for Us page content.');
  }
  if (!siteSettings.name || !homepageSettings.row1Main?.length) {
    errors.push('Invalid CMS site settings or homepage settings JSON.');
  }

  const publishedArticles = articles.filter((a) => a.editorialStatus === 'published').length;

  return {
    valid: errors.length === 0,
    errors,
    stats: {
      parentCategories: categories.length,
      subcategories: subcategories.length,
      authors: authors.length,
      totalArticles: articles.length,
      publishedArticles,
      draftOrReviewArticles: articles.length - publishedArticles,
      staticPages: staticPages.length,
    },
  };
}
