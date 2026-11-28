import type { Metadata } from 'next';
import { siteSettings } from '@/config/site';
import type {
  ArticleDetail,
  CategoryWithCount,
  SubcategoryWithCount,
} from '@/types/editorial';

export function buildCanonical(pathname: string): string | undefined {
  if (!siteSettings.siteUrl) return undefined;
  const base = siteSettings.siteUrl.replace(/\/$/, '');
  const cleanPath = pathname.startsWith('/') ? pathname : `/${pathname}`;
  return `${base}${cleanPath}`;
}

export function buildSiteMetadata(): Metadata {
  const otherMeta: Record<string, string> = {};
  if (siteSettings.adsensePublisherId) {
    otherMeta['google-adsense-account'] = siteSettings.adsensePublisherId;
  }

  return {
    title: {
      default: `${siteSettings.name} — ${siteSettings.tagline}`,
      template: `%s | ${siteSettings.name}`,
    },
    description: siteSettings.description,
    robots: siteSettings.siteUrl
      ? { index: true, follow: true }
      : { index: false, follow: false },
    verification: siteSettings.googleSiteVerification
      ? { google: siteSettings.googleSiteVerification }
      : undefined,
    other: Object.keys(otherMeta).length > 0 ? otherMeta : undefined,
    openGraph: {
      type: 'website',
      siteName: siteSettings.name,
      title: siteSettings.name,
      description: siteSettings.description,
      locale: 'en_US',
    },
  };
}

export function buildArticleMetadata(article: ArticleDetail): Metadata {
  const canonical = buildCanonical(`/${article.slug}`);
  return {
    title: article.title,
    description: article.excerpt,
    authors: [{ name: article.author.name }],
    alternates: canonical ? { canonical } : undefined,
    openGraph: {
      type: 'article',
      title: article.title,
      description: article.excerpt,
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

export function buildCategoryMetadata(category: CategoryWithCount): Metadata {
  const canonical = buildCanonical(`/category/${category.slug}`);
  return {
    title: `${category.name} — Articles & Guides`,
    description: category.description,
    alternates: canonical ? { canonical } : undefined,
    robots:
      category.articleCount === 0
        ? { index: false, follow: true }
        : undefined,
    openGraph: {
      type: 'website',
      title: `${category.name} | ${siteSettings.name}`,
      description: category.description,
    },
  };
}

export function buildSubcategoryMetadata(
  category: CategoryWithCount,
  subcategory: SubcategoryWithCount,
): Metadata {
  const canonical = buildCanonical(`/category/${category.slug}/${subcategory.slug}`);
  return {
    title: `${subcategory.name} — ${category.name}`,
    description: subcategory.description,
    alternates: canonical ? { canonical } : undefined,
    robots:
      subcategory.articleCount === 0
        ? { index: false, follow: true }
        : undefined,
    openGraph: {
      type: 'website',
      title: `${subcategory.name} | ${category.name} | ${siteSettings.name}`,
      description: subcategory.description,
    },
  };
}

export function buildOrganizationJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: siteSettings.name,
    description: siteSettings.description,
    ...(siteSettings.siteUrl ? { url: siteSettings.siteUrl } : {}),
    ...(siteSettings.editorialEmail ? { email: siteSettings.editorialEmail } : {}),
  };
}

export function buildArticleJsonLd(article: ArticleDetail) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: article.title,
    description: article.excerpt,
    datePublished: article.publishedAt,
    dateModified: article.updatedAt ?? article.publishedAt,
    articleSection: `${article.category.name} > ${article.subcategory.name}`,
    author: {
      '@type': 'Person',
      name: article.author.name,
    },
    publisher: {
      '@type': 'Organization',
      name: siteSettings.name,
    },
    image: [article.coverImage.url],
  };
}

export function buildBreadcrumbJsonLd(items: Array<{ name: string; path: string }>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: buildCanonical(item.path) ?? item.path,
    })),
  };
}
