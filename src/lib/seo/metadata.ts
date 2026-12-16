import type { Metadata } from 'next';
import {
  isStagingOrLocalUrl,
  resolveAllowIndexing,
  resolveDeploymentUrl,
  siteSettings as defaultSiteSettings,
} from '@/config/site';
import type {
  ArticleDetail,
  ArticleSeoMetadata,
  Author,
  Category,
  CategoryWithCount,
  SiteSettings,
  SubcategoryWithCount,
  Tag,
} from '@/types/editorial';
import type { ToolDefinition } from '@/types/tools';

function resolveEffectiveCanonical(
  pathname: string,
  settings: SiteSettings,
  seo?: ArticleSeoMetadata | null,
): string | undefined {
  const siteCanonical = buildCanonical(pathname, settings);
  if (!seo?.canonical) return siteCanonical;

  try {
    const parsed = new URL(seo.canonical);
    const candidateHost = parsed.hostname.toLowerCase();
    const wpRaw = process.env.WP_BASE_URL?.trim();
    const wpHost = wpRaw ? new URL(wpRaw).hostname.toLowerCase() : null;
    if (
      (wpHost && candidateHost === wpHost) ||
      candidateHost.startsWith('cms.') ||
      isStagingOrLocalUrl(seo.canonical)
    ) {
      const normalizedCandidatePath = parsed.pathname.replace(/\/+$/, '') || '/';
      const normalizedRoutePath =
        (pathname.startsWith('/') ? pathname : `/${pathname}`).replace(/\/+$/, '') || '/';
      if (
        normalizedRoutePath.startsWith('/author/') &&
        normalizedCandidatePath === `/authors/${normalizedRoutePath.slice('/author/'.length)}`
      ) {
        return siteCanonical;
      }
      if (normalizedCandidatePath !== normalizedRoutePath) {
        return buildCanonical(normalizedCandidatePath, settings);
      }
      return siteCanonical;
    }
    return seo.canonical;
  } catch {
    return siteCanonical;
  }
}

function resolveEffectiveRobots(
  settings: SiteSettings,
  seo?: ArticleSeoMetadata | null,
  defaultRobots?: Metadata['robots'],
): Metadata['robots'] | undefined {
  if (!isIndexingEnabled(settings)) {
    return { index: false, follow: false };
  }
  if (seo?.robots) {
    return {
      index: seo.robots.index ?? true,
      follow: seo.robots.follow ?? true,
      ...(seo.robots.noarchive !== undefined ? { noarchive: seo.robots.noarchive } : {}),
      ...(seo.robots.nosnippet !== undefined ? { nosnippet: seo.robots.nosnippet } : {}),
      ...(seo.robots.noimageindex !== undefined ? { noimageindex: seo.robots.noimageindex } : {}),
    };
  }
  return defaultRobots;
}

function resolveRankMathMetadataFields(options: {
  pathname: string;
  settings: SiteSettings;
  seo?: ArticleSeoMetadata | null;
  fallbackTitle?: Metadata['title'];
  fallbackDescription?: string;
  fallbackOgTitle?: string;
  fallbackOgDescription?: string;
  ogType?: 'website' | 'article';
  ogImages?: NonNullable<Metadata['openGraph']>['images'];
  ogExtras?: Partial<NonNullable<Metadata['openGraph']>>;
  defaultRobots?: Metadata['robots'];
}): Metadata {
  const {
    pathname,
    settings,
    seo,
    fallbackTitle,
    fallbackDescription,
    fallbackOgTitle,
    fallbackOgDescription,
    ogType = 'website',
    ogImages,
    ogExtras,
    defaultRobots,
  } = options;

  const canonical = resolveEffectiveCanonical(pathname, settings, seo);
  const robots = resolveEffectiveRobots(settings, seo, defaultRobots);
  const fromRankMath = Boolean(seo?.fromRankMath);

  const title: Metadata['title'] | undefined = seo?.metaTitle
    ? { absolute: seo.metaTitle }
    : fallbackTitle;

  const description: string | null | undefined = fromRankMath
    ? (seo?.metaDescription ?? null)
    : (seo?.metaDescription ?? fallbackDescription);

  const ogTitle = fromRankMath
    ? (seo?.ogTitle || seo?.metaTitle)
    : (seo?.ogTitle || seo?.metaTitle || fallbackOgTitle);

  const ogDescription = fromRankMath
    ? seo?.ogDescription
    : (seo?.ogDescription ?? fallbackOgDescription);

  const effectiveOgImages = seo?.ogImage?.url
    ? [
        {
          url: seo.ogImage.url,
          ...(seo.ogImage.width ? { width: seo.ogImage.width } : {}),
          ...(seo.ogImage.height ? { height: seo.ogImage.height } : {}),
          ...(seo.ogImage.alt ? { alt: seo.ogImage.alt } : {}),
        },
      ]
    : ogImages;

  const twitterImages = seo?.twitterImage
    ? [seo.twitterImage]
    : seo?.ogImage?.url
      ? [seo.ogImage.url]
      : undefined;

  const hasTwitterMeta = Boolean(
    seo?.twitterTitle || seo?.twitterDescription || seo?.twitterImage || seo?.twitterCard,
  );

  return {
    ...(title !== undefined ? { title } : {}),
    ...(description !== undefined ? { description } : {}),
    alternates: canonical ? { canonical } : undefined,
    robots,
    openGraph: {
      type: ogType,
      siteName: settings.name,
      locale: 'en_US',
      ...(canonical ? { url: canonical } : {}),
      ...(ogTitle ? { title: ogTitle } : {}),
      ...(ogDescription ? { description: ogDescription } : {}),
      ...(effectiveOgImages ? { images: effectiveOgImages } : {}),
      ...ogExtras,
    },
    ...(hasTwitterMeta
      ? {
          twitter: {
            card: seo?.twitterCard ?? 'summary_large_image',
            ...(seo?.twitterTitle ? { title: seo.twitterTitle } : {}),
            ...(seo?.twitterDescription ? { description: seo.twitterDescription } : {}),
            ...(twitterImages ? { images: twitterImages } : {}),
          },
        }
      : {}),
  };
}

export function isIndexingEnabled(settings: SiteSettings = defaultSiteSettings): boolean {
  if (typeof settings.allowIndexing === 'boolean') {
    return settings.allowIndexing;
  }
  return resolveAllowIndexing(settings.siteUrl);
}

function getRobotsPolicy(
  settings: SiteSettings = defaultSiteSettings,
): Metadata['robots'] | undefined {
  return isIndexingEnabled(settings) ? undefined : { index: false, follow: false };
}

export function buildCanonical(
  pathname: string,
  settings: SiteSettings = defaultSiteSettings,
): string | undefined {
  if (!settings.siteUrl) return undefined;
  const base = settings.siteUrl.replace(/\/$/, '');
  const cleanPath = pathname.startsWith('/') ? pathname : `/${pathname}`;
  return `${base}${cleanPath}`;
}

export function buildSiteMetadata(
  settings: SiteSettings = defaultSiteSettings,
): Metadata {
  const otherMeta: Record<string, string> = {};
  if (settings.adsensePublisherId) {
    otherMeta['google-adsense-account'] = settings.adsensePublisherId;
  }

  return {
    metadataBase: new URL(settings.siteUrl ?? 'http://localhost:3000'),
    title: {
      default: `${settings.name} — ${settings.tagline}`,
      template: `%s | ${settings.name}`,
    },
    description: settings.description,
    robots: isIndexingEnabled(settings)
      ? { index: true, follow: true }
      : { index: false, follow: false },
    verification: settings.googleSiteVerification
      ? { google: settings.googleSiteVerification }
      : undefined,
    other: Object.keys(otherMeta).length > 0 ? otherMeta : undefined,
    openGraph: {
      type: 'website',
      siteName: settings.name,
      title: settings.name,
      description: settings.description,
      locale: 'en_US',
    },
  };
}

export function buildHomepageMetadata(
  settings: SiteSettings = defaultSiteSettings,
  seo?: ArticleSeoMetadata | null,
): Metadata {
  if (!seo) {
    const canonical = buildCanonical('/', settings);
    return {
      alternates: canonical ? { canonical } : undefined,
      robots: getRobotsPolicy(settings),
    };
  }

  // Never let CMS-level homepage noindex (e.g. cms.* headless setting) leak to an indexable public homepage.
  const effectiveSeo: ArticleSeoMetadata =
    isIndexingEnabled(settings) && seo.robots?.index === false
      ? {
          ...seo,
          robots: {
            ...seo.robots,
            index: true,
            follow: seo.robots.follow ?? true,
          },
        }
      : seo;

  return resolveRankMathMetadataFields({
    pathname: '/',
    settings,
    seo: effectiveSeo,
    fallbackTitle: `${settings.name} — ${settings.tagline}`,
    fallbackDescription: settings.description,
    fallbackOgTitle: settings.name,
    fallbackOgDescription: settings.description,
    ogType: 'website',
  });
}

export function buildArticleMetadata(
  article: ArticleDetail,
  settings: SiteSettings = defaultSiteSettings,
): Metadata {
  const baseMeta = resolveRankMathMetadataFields({
    pathname: `/${article.slug}`,
    settings,
    seo: article.seo,
    fallbackTitle: article.title,
    fallbackDescription: article.excerpt,
    fallbackOgTitle: article.title,
    fallbackOgDescription: article.excerpt,
    ogType: 'article',
    ogImages: [
      {
        url: article.coverImage.url,
        width: article.coverImage.width,
        height: article.coverImage.height,
        alt: article.coverImage.alt,
      },
    ],
    ogExtras: {
      publishedTime: article.publishedAt,
      modifiedTime: article.updatedAt ?? article.publishedAt,
      section: article.category.name,
      tags: article.tags.map((t) => t.name),
    },
  });

  return {
    ...baseMeta,
    authors: [{ name: article.author.name }],
  };
}

export function buildCategoryMetadata(
  category: CategoryWithCount,
  settings: SiteSettings = defaultSiteSettings,
  seo?: ArticleSeoMetadata | null,
): Metadata {
  const defaultRobots: Metadata['robots'] | undefined =
    category.articleCount === 0 ? { index: false, follow: true } : undefined;
  return resolveRankMathMetadataFields({
    pathname: `/category/${category.slug}`,
    settings,
    seo: seo ?? category.seo,
    fallbackTitle: `${category.name} — Articles & Guides`,
    fallbackDescription: category.description,
    fallbackOgTitle: `${category.name} | ${settings.name}`,
    fallbackOgDescription: category.description,
    ogType: 'website',
    defaultRobots,
  });
}

export function buildSubcategoryMetadata(
  category: CategoryWithCount,
  subcategory: SubcategoryWithCount,
  settings: SiteSettings = defaultSiteSettings,
  seo?: ArticleSeoMetadata | null,
): Metadata {
  const defaultRobots: Metadata['robots'] | undefined =
    subcategory.articleCount === 0 ? { index: false, follow: true } : undefined;
  return resolveRankMathMetadataFields({
    pathname: `/category/${category.slug}/${subcategory.slug}`,
    settings,
    seo: seo ?? subcategory.seo,
    fallbackTitle: `${subcategory.name} — ${category.name}`,
    fallbackDescription: subcategory.description,
    fallbackOgTitle: `${subcategory.name} | ${category.name} | ${settings.name}`,
    fallbackOgDescription: subcategory.description,
    ogType: 'website',
    defaultRobots,
  });
}

export function buildAuthorMetadata(
  author: Author & { category: Category },
  settings: SiteSettings = defaultSiteSettings,
  seo?: ArticleSeoMetadata | null,
): Metadata {
  return resolveRankMathMetadataFields({
    pathname: `/author/${author.slug}`,
    settings,
    seo: seo ?? author.seo,
    fallbackTitle: `${author.name} — ${author.category.name} Contributor`,
    fallbackDescription: author.biography,
    fallbackOgTitle: `${author.name} | ${settings.name}`,
    fallbackOgDescription: author.biography,
    ogType: 'website',
  });
}

export function buildTagMetadata(
  tag: Pick<Tag, 'slug' | 'name' | 'seo'>,
  settings: SiteSettings = defaultSiteSettings,
  seo?: ArticleSeoMetadata | null,
): Metadata {
  const defaultDesc = `Articles tagged with ${tag.name} on ${settings.name}.`;
  return resolveRankMathMetadataFields({
    pathname: `/tag/${tag.slug}`,
    settings,
    seo: seo ?? tag.seo,
    fallbackTitle: `#${tag.name} — Topic Archive`,
    fallbackDescription: defaultDesc,
    fallbackOgTitle: `#${tag.name} | ${settings.name}`,
    fallbackOgDescription: defaultDesc,
    ogType: 'website',
  });
}

export function buildStaticPageMetadata(
  page: {
    path: string;
    title: string;
    description: string;
    seo?: ArticleSeoMetadata | null;
    defaultRobots?: Metadata['robots'];
  },
  settings: SiteSettings = defaultSiteSettings,
): Metadata {
  return resolveRankMathMetadataFields({
    pathname: page.path,
    settings,
    seo: page.seo,
    fallbackTitle: page.title,
    fallbackDescription: page.description,
    fallbackOgTitle: page.title,
    fallbackOgDescription: page.description,
    ogType: 'website',
    defaultRobots: page.defaultRobots,
  });
}

export function buildToolMetadata(
  tool: Pick<ToolDefinition, 'href' | 'seoTitle' | 'seoDescription' | 'seo'>,
  settings: SiteSettings = defaultSiteSettings,
  seo?: ArticleSeoMetadata | null,
): Metadata {
  return resolveRankMathMetadataFields({
    pathname: tool.href,
    settings,
    seo: seo ?? tool.seo,
    fallbackTitle: tool.seoTitle,
    fallbackDescription: tool.seoDescription,
    fallbackOgTitle: tool.seoTitle,
    fallbackOgDescription: tool.seoDescription,
    ogType: 'website',
    defaultRobots: { index: true, follow: true },
  });
}

export function buildOrganizationJsonLd(
  settings: SiteSettings = defaultSiteSettings,
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: settings.name,
    description: settings.description,
    ...(settings.siteUrl ? { url: settings.siteUrl } : {}),
    ...(settings.editorialEmail ? { email: settings.editorialEmail } : {}),
  };
}

export function buildArticleJsonLd(
  article: ArticleDetail,
  settings: SiteSettings = defaultSiteSettings,
) {
  const description = article.seo?.fromRankMath
    ? article.seo.metaDescription
    : (article.seo?.metaDescription || article.excerpt);

  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: article.seo?.metaTitle || article.title,
    ...(description ? { description } : {}),
    datePublished: article.publishedAt,
    dateModified: article.updatedAt ?? article.publishedAt,
    articleSection: `${article.category.name} > ${article.subcategory.name}`,
    author: {
      '@type': 'Person',
      name: article.author.name,
    },
    publisher: {
      '@type': 'Organization',
      name: settings.name,
    },
    image: [article.coverImage.url],
  };
}

export function buildBreadcrumbJsonLd(
  items: Array<{ name: string; path: string }>,
  settings: SiteSettings = defaultSiteSettings,
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: buildCanonical(item.path, settings) ?? item.path,
    })),
  };
}

export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026');
}

function rewriteCmsUrlForSchema(value: string, frontendOrigin: string): string {
  try {
    const parsed = new URL(value);
    const host = parsed.hostname.toLowerCase();
    const wpRaw = process.env.WP_BASE_URL?.trim();
    const wpHost = wpRaw ? new URL(wpRaw).hostname.toLowerCase() : null;
    if (
      ((wpHost && host === wpHost) || host.startsWith('cms.')) &&
      !parsed.pathname.startsWith('/wp-content/')
    ) {
      const normalizedPath = parsed.pathname.replace(/\/+$/, '') || '';
      return `${frontendOrigin}${normalizedPath}${parsed.search}${parsed.hash}`;
    }
  } catch {
    // Non-URL strings are left unchanged.
  }
  return value;
}

function rewriteSchemaValue(node: unknown, frontendOrigin: string): unknown {
  if (typeof node === 'string') {
    return rewriteCmsUrlForSchema(node, frontendOrigin);
  }
  if (Array.isArray(node)) {
    return node.map((item) => rewriteSchemaValue(item, frontendOrigin));
  }
  if (node && typeof node === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(node)) {
      out[k] = rewriteSchemaValue(v, frontendOrigin);
    }
    return out;
  }
  return node;
}

function nodeMatchesType(node: unknown, stripSet: Set<string>): boolean {
  if (!node || typeof node !== 'object') return false;
  const rawType = (node as Record<string, unknown>)['@type'];
  if (typeof rawType === 'string') return stripSet.has(rawType);
  if (Array.isArray(rawType)) {
    const types = rawType.filter((t): t is string => typeof t === 'string');
    if (types.length === 0) return false;
    // Rank Math models the site publisher as ["Person", "Organization"];
    // do not strip it when only standalone Person (e.g. page author) is stripped.
    if (types.includes('Organization') && !stripSet.has('Organization')) {
      return false;
    }
    return types.some((t) => stripSet.has(t));
  }
  return false;
}

export function sanitizeRankMathJsonLd(
  blocks: Record<string, unknown>[] | undefined,
  settings: SiteSettings = defaultSiteSettings,
  options?: { stripTypes?: string[] },
): Record<string, unknown>[] {
  if (!blocks || blocks.length === 0) return [];
  const frontendOrigin = (
    settings.siteUrl ||
    resolveDeploymentUrl() ||
    'https://globalinsightsdaily.com'
  ).replace(/\/+$/, '');
  const stripSet = new Set(options?.stripTypes ?? []);
  const seenIds = new Set<string>();
  const sanitized: Record<string, unknown>[] = [];

  for (const block of blocks) {
    const rewritten = rewriteSchemaValue(block, frontendOrigin) as Record<string, unknown>;
    if (Array.isArray(rewritten['@graph'])) {
      const filteredGraph = rewritten['@graph'].filter((node) => {
        if (stripSet.size > 0 && nodeMatchesType(node, stripSet)) {
          return false;
        }
        if (node && typeof node === 'object') {
          const id = (node as Record<string, unknown>)['@id'];
          if (typeof id === 'string' && id.length > 0) {
            if (seenIds.has(id)) return false;
            seenIds.add(id);
          }
        }
        return true;
      });
      if (filteredGraph.length === 0) continue;
      sanitized.push({ ...rewritten, '@graph': filteredGraph });
      continue;
    }
    if (stripSet.size > 0 && nodeMatchesType(rewritten, stripSet)) {
      continue;
    }
    const topId = rewritten['@id'];
    if (typeof topId === 'string' && topId.length > 0) {
      if (seenIds.has(topId)) continue;
      seenIds.add(topId);
    }
    sanitized.push(rewritten);
  }

  return sanitized;
}
