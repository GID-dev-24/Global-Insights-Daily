import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { parseMarkdownToBlocks, sanitizeImageUrl } from '@/lib/content/markdown';
import type {
  Article,
  Author,
  Category,
  EditorialStatus,
  HomepageSectionsConfig,
  MediaAsset,
  SiteSettings,
  StaticPage,
  Subcategory,
  Tag,
  WriteForUsEditorialContent,
} from '@/types/editorial';

const DEFAULT_FALLBACK_IMAGE = '/images/fallback-editorial.svg';

export interface CmsCatalog {
  categories: Category[];
  subcategories: Subcategory[];
  authors: Author[];
  tags: Tag[];
  articles: Article[];
  homepageSettings: HomepageSectionsConfig;
  siteSettings: SiteSettings;
  writeForUsContent: WriteForUsEditorialContent;
  staticPages: StaticPage[];
}

export function resolveWebRoot(): string {
  const cwd = process.cwd();
  if (fs.existsSync(path.join(cwd, 'content'))) {
    return cwd;
  }
  const nested = path.join(cwd, 'web');
  if (fs.existsSync(path.join(nested, 'content'))) {
    return nested;
  }
  return cwd;
}

function cleanOptionalString(val: unknown): string | undefined {
  if (typeof val !== 'string') return undefined;
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function cleanNullableString(val: unknown): string | null {
  return cleanOptionalString(val) ?? null;
}

export function parseSafeIsoDate(val: unknown): string | undefined {
  if (val instanceof Date && !Number.isNaN(val.getTime())) {
    return val.toISOString();
  }
  if (typeof val !== 'string') return undefined;
  const trimmed = val.trim();
  if (!trimmed) return undefined;

  // Normalize zone-less CMS date/datetime strings (e.g. "2026-11-30 14:30" or "2026-11-30T14:30") deterministically as UTC
  if (/^\d{4}-\d{2}-\d{2}[\sT]\d{2}:\d{2}(:\d{2})?$/.test(trimmed)) {
    const normalized = new Date(`${trimmed.replace(/\s+/, 'T')}Z`);
    if (!Number.isNaN(normalized.getTime())) {
      return normalized.toISOString();
    }
  }

  const direct = new Date(trimmed);
  if (!Number.isNaN(direct.getTime())) {
    return direct.toISOString();
  }

  return undefined;
}

function normalizeIsoDate(val: unknown, fallbackIso: string): string {
  return parseSafeIsoDate(val) ?? fallbackIso;
}

function normalizeStatus(val: unknown): EditorialStatus {
  if (val === 'published' || val === 'draft' || val === 'needs_review') {
    return val;
  }
  return 'draft';
}

function normalizeMediaAsset(
  raw: Record<string, unknown> | undefined,
  defaultId: string,
  defaultAlt: string,
  widthFallback = 1200,
  heightFallback = 800,
): MediaAsset {
  const url = sanitizeImageUrl(cleanOptionalString(raw?.url));
  return {
    id: cleanOptionalString(raw?.id) ?? defaultId,
    url,
    fallbackUrl: DEFAULT_FALLBACK_IMAGE,
    alt: cleanOptionalString(raw?.alt) ?? defaultAlt,
    width: typeof raw?.width === 'number' && raw.width > 0 ? raw.width : widthFallback,
    height: typeof raw?.height === 'number' && raw.height > 0 ? raw.height : heightFallback,
    ...(cleanOptionalString(raw?.caption) ? { caption: cleanOptionalString(raw?.caption) } : {}),
    ...(cleanOptionalString(raw?.credit) ? { credit: cleanOptionalString(raw?.credit) } : {}),
  };
}

function readJsonDir<T>(dirPath: string): Array<{ file: string; data: T }> {
  if (!fs.existsSync(dirPath)) return [];
  return fs
    .readdirSync(dirPath)
    .filter((file) => file.endsWith('.json'))
    .sort()
    .map((file) => {
      const raw = fs.readFileSync(path.join(dirPath, file), 'utf8');
      return { file, data: JSON.parse(raw) as T };
    });
}

function readJsonFile<T>(filePath: string): T {
  const raw = fs.readFileSync(filePath, 'utf8');
  return JSON.parse(raw) as T;
}

function resolveRefId(
  rawRef: unknown,
  byId: Map<string, string>,
  bySlug: Map<string, string>,
): string {
  if (typeof rawRef !== 'string') return '';
  const trimmed = rawRef.trim();
  if (byId.has(trimmed)) return trimmed;
  if (bySlug.has(trimmed)) return bySlug.get(trimmed) ?? trimmed;
  const baseName = path.basename(trimmed, path.extname(trimmed));
  if (byId.has(baseName)) return baseName;
  if (bySlug.has(baseName)) return bySlug.get(baseName) ?? baseName;
  return trimmed;
}

export function loadCmsCatalog(): CmsCatalog {
  const webRoot = resolveWebRoot();
  const contentDir = path.join(webRoot, 'content');

  // 1. Categories
  const rawCategories = readJsonDir<Category & { order?: number }>(
    path.join(contentDir, 'categories'),
  );
  rawCategories.sort((a, b) => (a.data.order ?? 999) - (b.data.order ?? 999));
  const categories: Category[] = rawCategories.map(({ data }) => ({
    id: data.id,
    slug: data.slug,
    name: data.name,
    description: data.description,
  }));
  const categoryIdsById = new Map(categories.map((c) => [c.id, c.id]));
  const categoryIdsBySlug = new Map(categories.map((c) => [c.slug, c.id]));

  // 2. Subcategories
  const rawSubcategories = readJsonDir<Subcategory>(path.join(contentDir, 'subcategories'));
  const subcategories: Subcategory[] = rawSubcategories.map(({ data }) => ({
    id: data.id,
    parentCategoryId: resolveRefId(
      data.parentCategoryId,
      categoryIdsById,
      categoryIdsBySlug,
    ),
    slug: data.slug,
    name: data.name,
    description: data.description,
  }));
  const subcategoryIdsById = new Map(subcategories.map((s) => [s.id, s.id]));
  const subcategoryIdsBySlug = new Map(subcategories.map((s) => [s.slug, s.id]));

  // 3. Authors
  const rawAuthors = readJsonDir<
    Author & { profileImage?: Record<string, unknown> }
  >(path.join(contentDir, 'authors'));
  const authors: Author[] = rawAuthors.map(({ data }) => ({
    id: data.id,
    slug: data.slug,
    name: data.name,
    categoryId: resolveRefId(data.categoryId, categoryIdsById, categoryIdsBySlug),
    role: data.role,
    biography: data.biography,
    profileImage: normalizeMediaAsset(
      data.profileImage as Record<string, unknown> | undefined,
      `av-${data.slug}`,
      `${data.name} editorial profile image`,
      400,
      400,
    ),
    socialLinks: data.socialLinks,
  }));
  const authorIdsById = new Map(authors.map((a) => [a.id, a.id]));
  const authorIdsBySlug = new Map(authors.map((a) => [a.slug, a.id]));

  // 4. Tags
  const tagsJson = readJsonFile<{ tags: Tag[] }>(path.join(contentDir, 'tags.json'));
  const tags: Tag[] = Array.isArray(tagsJson.tags) ? tagsJson.tags : [];

  // 5. Articles (Markdown + YAML frontmatter)
  const articlesDir = path.join(contentDir, 'articles');
  const articleFiles = fs.existsSync(articlesDir)
    ? fs
        .readdirSync(articlesDir)
        .filter((f) => f.endsWith('.md') || f.endsWith('.mdx'))
        .sort()
    : [];

  const articles: Article[] = articleFiles.map((file) => {
    const fullPath = path.join(articlesDir, file);
    const raw = fs.readFileSync(fullPath, 'utf8');
    const parsed = matter(raw);
    const data = parsed.data as Record<string, unknown>;
    const fileSlug = path.basename(file, path.extname(file));
    const slug = cleanOptionalString(data.slug) ?? fileSlug;
    const categoryId = resolveRefId(
      data.category ?? data.categoryId,
      categoryIdsById,
      categoryIdsBySlug,
    );
    const subcategoryId = resolveRefId(
      data.subcategory ?? data.subcategoryId,
      subcategoryIdsById,
      subcategoryIdsBySlug,
    );
    const authorId = resolveRefId(
      data.author ?? data.authorId,
      authorIdsById,
      authorIdsBySlug,
    );

    const rawTags = data.tags ?? data.tagSlugs;
    const tagSlugs = Array.isArray(rawTags)
      ? rawTags.map((t) => String(t).trim()).filter(Boolean)
      : [];

    const rawCover = (data.coverImage ?? {}) as Record<string, unknown>;
    const rawFlags = (data.flags ?? {}) as Record<string, unknown>;
    const rawSeo = (data.seo ?? {}) as Record<string, unknown>;
    const fileStatMtime = fs.statSync(fullPath).mtime.toISOString();
    const safeUpdatedAt = parseSafeIsoDate(data.updatedAt);

    return {
      id: cleanOptionalString(data.id) ?? `art-${slug}`,
      slug,
      title: cleanOptionalString(data.title) ?? slug,
      excerpt: cleanOptionalString(data.excerpt) ?? '',
      categoryId,
      subcategoryId,
      authorId,
      tagSlugs,
      publishedAt: normalizeIsoDate(data.publishedAt, fileStatMtime),
      ...(safeUpdatedAt ? { updatedAt: safeUpdatedAt } : {}),
      coverImage: normalizeMediaAsset(
        rawCover,
        `img-${slug}`,
        cleanOptionalString(data.title) ?? slug,
      ),
      content: parseMarkdownToBlocks(parsed.content),
      flags: {
        isFeatured: Boolean(rawFlags.isFeatured),
        isBreaking: Boolean(rawFlags.isBreaking),
        isTrending: Boolean(rawFlags.isTrending),
        isEditorsPick: Boolean(rawFlags.isEditorsPick),
      },
      editorialStatus: normalizeStatus(data.editorialStatus),
      ...(cleanOptionalString(data.reviewNote)
        ? { reviewNote: cleanOptionalString(data.reviewNote) }
        : {}),
      ...(cleanOptionalString(rawSeo.metaTitle) || cleanOptionalString(rawSeo.metaDescription)
        ? {
            seo: {
              ...(cleanOptionalString(rawSeo.metaTitle)
                ? { metaTitle: cleanOptionalString(rawSeo.metaTitle) }
                : {}),
              ...(cleanOptionalString(rawSeo.metaDescription)
                ? { metaDescription: cleanOptionalString(rawSeo.metaDescription) }
                : {}),
            },
          }
        : {}),
    };
  });

  // 6. Homepage Settings
  const homepageSettings = readJsonFile<HomepageSectionsConfig>(
    path.join(contentDir, 'settings', 'homepage.json'),
  );

  // 7. Website Settings (CMS defaults + NEXT_PUBLIC_* environment precedence)
  const cmsSite = readJsonFile<Record<string, unknown>>(
    path.join(contentDir, 'settings', 'site.json'),
  );
  const envEmail = cleanNullableString(process.env.NEXT_PUBLIC_EDITORIAL_EMAIL);
  const vercelProdUrl = cleanNullableString(process.env.VERCEL_PROJECT_PRODUCTION_URL);
  const vercelPreviewUrl = cleanNullableString(process.env.VERCEL_URL);
  const vercelSiteUrl = vercelProdUrl
    ? `https://${vercelProdUrl.replace(/^https?:\/\//, '')}`
    : vercelPreviewUrl
      ? `https://${vercelPreviewUrl.replace(/^https?:\/\//, '')}`
      : null;
  const envSiteUrl = cleanNullableString(process.env.NEXT_PUBLIC_SITE_URL);
  const envAdsenseId = cleanNullableString(process.env.NEXT_PUBLIC_ADSENSE_PUBLISHER_ID);
  const envGoogleVerification = cleanNullableString(
    process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION,
  );
  const envConsentReady =
    process.env.NEXT_PUBLIC_ADSENSE_CONSENT_READY !== undefined
      ? process.env.NEXT_PUBLIC_ADSENSE_CONSENT_READY === 'true'
      : undefined;

  const siteSettings: SiteSettings = {
    name: cleanOptionalString(cmsSite.name) ?? 'Global Insights Daily',
    tagline:
      cleanOptionalString(cmsSite.tagline) ??
      'Independent Analysis Across Technology, Business, Culture & Everyday Life',
    description: cleanOptionalString(cmsSite.description) ?? '',
    copyrightYear:
      typeof cmsSite.copyrightYear === 'number' ? cmsSite.copyrightYear : 2026,
    editorialEmail:
      envEmail ??
      cleanNullableString(cmsSite.editorialEmail) ??
      'insightsdailyglobal@gmail.com',
    siteUrl: envSiteUrl ?? cleanNullableString(cmsSite.siteUrl) ?? vercelSiteUrl,
    adsensePublisherId: envAdsenseId ?? cleanNullableString(cmsSite.adsensePublisherId),
    googleSiteVerification:
      envGoogleVerification ?? cleanNullableString(cmsSite.googleSiteVerification),
    adsenseConsentReady:
      envConsentReady ?? Boolean(cmsSite.adsenseConsentReady),
    quickTopicSlugs: Array.isArray(cmsSite.quickTopicSlugs)
      ? cmsSite.quickTopicSlugs.map(String)
      : undefined,
    topBarCategorySlugs: Array.isArray(cmsSite.topBarCategorySlugs)
      ? cmsSite.topBarCategorySlugs.map(String)
      : undefined,
  };

  // 8. Write for Us page
  const wfRaw = fs.readFileSync(path.join(contentDir, 'pages', 'write-for-us.md'), 'utf8');
  const wfParsed = matter(wfRaw);
  const wfRawData = wfParsed.data as Record<string, unknown>;
  const wfData = wfParsed.data as Omit<WriteForUsEditorialContent, 'bodyBlocks' | 'coverImage'>;
  const wfCoverRaw =
    wfRawData.coverImage && typeof wfRawData.coverImage === 'object'
      ? (wfRawData.coverImage as Record<string, unknown>)
      : undefined;
  const wfCoverImage = wfCoverRaw
    ? normalizeMediaAsset(
        wfCoverRaw,
        'write-for-us-cover',
        wfData.title || 'Write for Global Insights Daily',
      )
    : undefined;
  const bodyBlocks = parseMarkdownToBlocks(wfParsed.content);
  const writeForUsContent: WriteForUsEditorialContent = {
    ...wfData,
    ...(wfCoverImage ? { coverImage: wfCoverImage } : {}),
    ...(bodyBlocks.length > 0 ? { bodyBlocks } : {}),
  };

  // 9. Static Pages
  const staticPagesDir = path.join(contentDir, 'static-pages');
  const staticFiles = fs.existsSync(staticPagesDir)
    ? fs
        .readdirSync(staticPagesDir)
        .filter((f) => f.endsWith('.md') || f.endsWith('.mdx'))
        .sort()
    : [];

  const staticPages: StaticPage[] = staticFiles.map((file) => {
    const raw = fs.readFileSync(path.join(staticPagesDir, file), 'utf8');
    const parsed = matter(raw);
    const data = parsed.data as Record<string, unknown>;
    const slug =
      cleanOptionalString(data.slug) ?? path.basename(file, path.extname(file));
    return {
      slug,
      title: cleanOptionalString(data.title) ?? slug,
      seoTitle: cleanOptionalString(data.seoTitle) ?? cleanOptionalString(data.title) ?? slug,
      seoDescription: cleanOptionalString(data.seoDescription) ?? '',
      ...(cleanOptionalString(data.lastUpdated)
        ? { lastUpdated: cleanOptionalString(data.lastUpdated) }
        : {}),
      content: parseMarkdownToBlocks(parsed.content),
    };
  });

  return {
    categories,
    subcategories,
    authors,
    tags,
    articles,
    homepageSettings,
    siteSettings,
    writeForUsContent,
    staticPages,
  };
}
