import type { Metadata } from 'next';
import { resolveAllowIndexing, siteSettings as defaultSiteSettings } from '@/config/site';
import type {
  ArticleDetail,
  Author,
  Category,
  CategoryWithCount,
  SiteSettings,
  SubcategoryWithCount,
  Tag,
} from '@/types/editorial';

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
): Metadata {
  const canonical = buildCanonical('/', settings);
  return {
    alternates: canonical ? { canonical } : undefined,
    robots: getRobotsPolicy(settings),
  };
}

export function buildArticleMetadata(
  article: ArticleDetail,
  settings: SiteSettings = defaultSiteSettings,
): Metadata {
  const canonical = buildCanonical(`/${article.slug}`, settings);
  const seoTitle = article.seo?.metaTitle || article.title;
  const seoDescription = article.seo?.metaDescription || article.excerpt;

  return {
    title: seoTitle,
    description: seoDescription,
    authors: [{ name: article.author.name }],
    alternates: canonical ? { canonical } : undefined,
    robots: getRobotsPolicy(settings),
    openGraph: {
      type: 'article',
      title: seoTitle,
      description: seoDescription,
      publishedTime: article.publishedAt,
      modifiedTime: article.updatedAt ?? article.publishedAt,
      section: article.category.name,
      tags: article.tags.map((t) => t.name),
      images: [
        {
          url: article.coverImage.url,
          width: article.coverImage.width,
          height: article.coverImage.height,
          alt: article.coverImage.alt,
        },
      ],
    },
  };
}

export function buildCategoryMetadata(
  category: CategoryWithCount,
  settings: SiteSettings = defaultSiteSettings,
): Metadata {
  const canonical = buildCanonical(`/category/${category.slug}`, settings);
  const robots = !isIndexingEnabled(settings)
    ? { index: false, follow: false }
    : category.articleCount === 0
      ? { index: false, follow: true }
      : undefined;
  return {
    title: `${category.name} — Articles & Guides`,
    description: category.description,
    alternates: canonical ? { canonical } : undefined,
    robots,
    openGraph: {
      type: 'website',
      title: `${category.name} | ${settings.name}`,
      description: category.description,
    },
  };
}

export function buildSubcategoryMetadata(
  category: CategoryWithCount,
  subcategory: SubcategoryWithCount,
  settings: SiteSettings = defaultSiteSettings,
): Metadata {
  const canonical = buildCanonical(
    `/category/${category.slug}/${subcategory.slug}`,
    settings,
  );
  const robots = !isIndexingEnabled(settings)
    ? { index: false, follow: false }
    : subcategory.articleCount === 0
      ? { index: false, follow: true }
      : undefined;
  return {
    title: `${subcategory.name} — ${category.name}`,
    description: subcategory.description,
    alternates: canonical ? { canonical } : undefined,
    robots,
    openGraph: {
      type: 'website',
      title: `${subcategory.name} | ${category.name} | ${settings.name}`,
      description: subcategory.description,
    },
  };
}

export function buildAuthorMetadata(
  author: Author & { category: Category },
  settings: SiteSettings = defaultSiteSettings,
): Metadata {
  const canonical = buildCanonical(`/author/${author.slug}`, settings);
  return {
    title: `${author.name} — ${author.category.name} Contributor`,
    description: author.biography,
    alternates: canonical ? { canonical } : undefined,
    robots: getRobotsPolicy(settings),
  };
}

export function buildTagMetadata(
  tag: Pick<Tag, 'slug' | 'name'>,
  settings: SiteSettings = defaultSiteSettings,
): Metadata {
  const canonical = buildCanonical(`/tag/${tag.slug}`, settings);
  return {
    title: `#${tag.name} — Topic Archive`,
    description: `Articles tagged with ${tag.name} on ${settings.name}.`,
    alternates: canonical ? { canonical } : undefined,
    robots: getRobotsPolicy(settings),
  };
}

export function buildStaticPageMetadata(
  page: { path: string; title: string; description: string },
  settings: SiteSettings = defaultSiteSettings,
): Metadata {
  const canonical = buildCanonical(page.path, settings);
  return {
    title: page.title,
    description: page.description,
    alternates: canonical ? { canonical } : undefined,
    robots: getRobotsPolicy(settings),
  };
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
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: article.seo?.metaTitle || article.title,
    description: article.seo?.metaDescription || article.excerpt,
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
