import { sanitizeImageUrl } from '@/lib/content/markdown';
import { calculateReadingTime, countContentWords, extractHeadings } from '@/lib/utils/editorial';
import type {
  WpAuthorArticleDto,
  WpAuthorDto,
  WpCategoryDto,
  WpMediaDto,
  WpMediaSummary,
  WpMediaVariants,
  WpPageDto,
  WpPostDto,
  WpTagDto,
} from '@/lib/wordpress/types';
import type {
  ArticleDetail,
  ArticleFlags,
  ArticleSeoMetadata,
  ArticleSummary,
  Author,
  Category,
  CategoryWithCount,
  ContentBlock,
  MediaAsset,
  MediaVariants,
  SeoRobotsDirectives,
  Subcategory,
  SubcategoryWithCount,
  Tag,
} from '@/types/editorial';

const DEFAULT_FALLBACK_IMAGE = '/images/fallback-editorial.svg';

const NAMED_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  rsquo: '’',
  lsquo: '‘',
  rdquo: '”',
  ldquo: '“',
  ndash: '–',
  mdash: '—',
  hellip: '…',
};

export function decodeHtmlEntities(input: string): string {
  return String(input || '')
    .replace(/&#(\d+);/g, (_, dec) => {
      const code = Number.parseInt(dec, 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/&([a-z]+);/gi, (full, name: string) => NAMED_ENTITIES[name.toLowerCase()] ?? full);
}

export function stripHtmlToText(html: string): string {
  return decodeHtmlEntities(
    String(html || '')
      .replace(/<!--[\s\S]*?-->/g, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim(),
  );
}

function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

function extractAttr(attrs: string, name: string): string | undefined {
  const dq = attrs.match(new RegExp(`(?:^|\\s)${name}\\s*=\\s*"([^"]*)"`, 'i'));
  if (dq) return decodeHtmlEntities(dq[1]).trim();
  const sq = attrs.match(new RegExp(`(?:^|\\s)${name}\\s*=\\s*'([^']*)'`, 'i'));
  if (sq) return decodeHtmlEntities(sq[1]).trim();
  return undefined;
}

function htmlFragmentToInlineMarkdown(fragment: string): string {
  let out = String(fragment || '').replace(/<!--[\s\S]*?-->/g, '');

  out = out.replace(/<br\s*\/?>/gi, ' ');
  out = out.replace(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi, (_, attrs: string, inner: string) => {
    const href = extractAttr(attrs, 'href') ?? '';
    const label = stripHtmlToText(inner);
    if (!label) return '';
    if (!href) return label;
    return `[${label}](${href})`;
  });
  out = out.replace(/<(strong|b)\b[^>]*>([\s\S]*?)<\/\1>/gi, (_, __, inner: string) => {
    const clean = stripHtmlToText(inner);
    return clean ? `**${clean}**` : '';
  });
  out = out.replace(/<(em|i)\b[^>]*>([\s\S]*?)<\/\1>/gi, (_, __, inner: string) => {
    const clean = stripHtmlToText(inner);
    return clean ? `*${clean}*` : '';
  });
  out = out.replace(/<code\b[^>]*>([\s\S]*?)<\/code>/gi, (_, inner: string) => {
    const clean = stripHtmlToText(inner).replace(/</g, '\u0000LT\u0000').replace(/>/g, '\u0000GT\u0000');
    return clean ? `\`${clean}\`` : '';
  });

  return decodeHtmlEntities(out.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim())
    .replace(/\u0000LT\u0000/g, '<')
    .replace(/\u0000GT\u0000/g, '>');
}

/**
 * Convert WordPress Gutenberg / HTML content into the structured `ContentBlock[]`
 * format consumed by `ArticleContent` and `TableOfContents` without altering UI rendering.
 */
export function parseWordPressHtmlToBlocks(rawHtml: string): ContentBlock[] {
  const html = String(rawHtml || '')
    .replace(/<!--[\s\S]*?-->/g, '\n')
    .replace(/\r\n/g, '\n')
    .trim();
  if (!html) return [];

  const blocks: ContentBlock[] = [];
  const usedHeadingIds = new Set<string>();
  const tokenRe =
    /<section\b([^>]*\bgid-card-grid\b[^>]*)>([\s\S]*?)<\/section>|<(h[1-6])\b[^>]*>([\s\S]*?)<\/\3>|<figure\b[^>]*>([\s\S]*?)<\/figure>|<table\b[^>]*>([\s\S]*?)<\/table>|<blockquote\b[^>]*>([\s\S]*?)<\/blockquote>|<(ul|ol)\b[^>]*>([\s\S]*?)<\/\8>|<p\b[^>]*>([\s\S]*?)<\/p>/gi;

  function parseTableBlock(tableInner: string): ContentBlock | null {
    const trRe = /<tr\b[^>]*>([\s\S]*?)<\/tr>/gi;
    const theadMatch = tableInner.match(/<thead\b[^>]*>([\s\S]*?)<\/thead>/i);
    const tbodyMatch = tableInner.match(/<tbody\b[^>]*>([\s\S]*?)<\/tbody>/i);

    const extractCells = (rowHtml: string) => {
      const cells: string[] = [];
      const cellRe = /<(th|td)\b[^>]*>([\s\S]*?)<\/\1>/gi;
      let cellMatch: RegExpExecArray | null;
      while ((cellMatch = cellRe.exec(rowHtml)) !== null) {
        cells.push(htmlFragmentToInlineMarkdown(cellMatch[2]));
      }
      return cells;
    };

    const headers: string[] = [];
    const rows: string[][] = [];

    if (theadMatch) {
      let trMatch: RegExpExecArray | null;
      while ((trMatch = trRe.exec(theadMatch[1])) !== null) {
        const cells = extractCells(trMatch[1]);
        if (cells.length > 0 && headers.length === 0) {
          headers.push(...cells);
        }
      }
      trRe.lastIndex = 0;
    }

    const bodySource = tbodyMatch ? tbodyMatch[1] : tableInner.replace(/<thead\b[^>]*>[\s\S]*?<\/thead>/gi, '');
    let trMatch: RegExpExecArray | null;
    while ((trMatch = trRe.exec(bodySource)) !== null) {
      const cells = extractCells(trMatch[1]);
      if (cells.length === 0) continue;
      if (headers.length === 0 && /<th\b/i.test(trMatch[1])) {
        headers.push(...cells);
      } else {
        rows.push(cells);
      }
    }

    if (headers.length === 0 && rows.length === 0) return null;
    return { type: 'table', headers, rows };
  }

  let match: RegExpExecArray | null;
  while ((match = tokenRe.exec(html)) !== null) {
    const [
      ,
      sectionAttrs,
      sectionInner,
      headingTag,
      headingInner,
      figureInner,
      tableInner,
      quoteInner,
      listTag,
      listInner,
      paraInner,
    ] = match;

    if (sectionAttrs !== undefined && sectionInner !== undefined) {
      const isList = /\bgid-card-list\b/i.test(sectionAttrs);
      const cards: Array<{
        title: string;
        description: string;
        image?: MediaAsset;
        link?: { label: string; href: string };
      }> = [];
      const cardRe = /<div\b[^>]*class="[^"]*\bgid-card\b[^"]*"[^>]*>([\s\S]*?)<\/div>/gi;
      let cardMatch: RegExpExecArray | null;
      while ((cardMatch = cardRe.exec(sectionInner)) !== null) {
        const titleMatch = cardMatch[1].match(/<h[1-6]\b[^>]*>([\s\S]*?)<\/h[1-6]>/i);
        const paraMatches = [...cardMatch[1].matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)];
        const descParts: string[] = [];
        let cardLink: { label: string; href: string } | undefined;

        for (const pMatch of paraMatches) {
          const inner = pMatch[1].trim();
          const soloLinkMatch = inner.match(/^<a\b([^>]*)>([\s\S]*?)<\/a>$/i);
          if (soloLinkMatch && !cardLink) {
            const href = extractAttr(soloLinkMatch[1], 'href') ?? '';
            const label = stripHtmlToText(soloLinkMatch[2]);
            if (label && /^(https?:\/\/|\/(?!\/))/i.test(href)) {
              cardLink = { label, href };
              continue;
            }
          }
          const md = htmlFragmentToInlineMarkdown(inner);
          if (md) descParts.push(md);
        }

        const imgMatch = cardMatch[1].match(/<img\b([^>]*)>/i);
        const title = titleMatch ? stripHtmlToText(titleMatch[1]) : '';
        const description = descParts.join(' ');
        const imgSrc = imgMatch ? extractAttr(imgMatch[1], 'src') : undefined;
        const imgAlt =
          (imgMatch ? extractAttr(imgMatch[1], 'alt') : undefined) ||
          title ||
          'Editorial illustration';
        const imgW = imgMatch
          ? Number.parseInt(extractAttr(imgMatch[1], 'width') || '400', 10) || 400
          : 400;
        const imgH = imgMatch
          ? Number.parseInt(extractAttr(imgMatch[1], 'height') || '300', 10) || 300
          : 300;
        const image: MediaAsset | undefined = imgSrc
          ? {
              id: `wp-card-${blocks.length + 1}-${cards.length + 1}`,
              url: sanitizeImageUrl(imgSrc),
              fallbackUrl: DEFAULT_FALLBACK_IMAGE,
              alt: imgAlt,
              width: imgW,
              height: imgH,
            }
          : undefined;
        if (title || description || cardLink) {
          cards.push({
            title,
            description,
            ...(image ? { image } : {}),
            ...(cardLink ? { link: cardLink } : {}),
          });
        }
      }
      if (cards.length > 0) {
        blocks.push({
          type: 'cardGrid',
          layout: isList ? 'list' : 'grid',
          items: cards,
        });
      }
      continue;
    }

    if (headingTag && headingInner !== undefined) {
      const levelNum = Number.parseInt(headingTag.slice(1), 10);
      const level = Math.min(6, Math.max(1, Number.isFinite(levelNum) ? levelNum : 2)) as
        | 1
        | 2
        | 3
        | 4
        | 5
        | 6;
      const text = stripHtmlToText(headingInner);
      if (!text) continue;
      let id = slugifyHeading(text) || `section-${blocks.length + 1}`;
      if (usedHeadingIds.has(id)) {
        let suffix = 2;
        while (usedHeadingIds.has(`${id}-${suffix}`)) suffix += 1;
        id = `${id}-${suffix}`;
      }
      usedHeadingIds.add(id);
      blocks.push({ type: 'heading', id, level, text });
      continue;
    }

    if (figureInner !== undefined) {
      const figureTableMatch = figureInner.match(/<table\b[^>]*>([\s\S]*?)<\/table>/i);
      if (figureTableMatch) {
        const tableBlock = parseTableBlock(figureTableMatch[1]);
        if (tableBlock) blocks.push(tableBlock);
        continue;
      }
      const imgMatch = figureInner.match(/<img\b([^>]*)>/i);
      if (!imgMatch) continue;
      const fullFigureOpen = match[0].match(/^<figure\b([^>]*)>/i)?.[1] ?? '';
      const figureClass = extractAttr(fullFigureOpen, 'class') || '';
      const align: 'left' | 'center' | 'right' | 'wide' | 'full' | undefined =
        /\balignleft\b/i.test(figureClass)
          ? 'left'
          : /\balignright\b/i.test(figureClass)
            ? 'right'
            : /\balignwide\b/i.test(figureClass)
              ? 'wide'
              : /\balignfull\b/i.test(figureClass)
                ? 'full'
                : /\baligncenter\b/i.test(figureClass)
                  ? 'center'
                  : undefined;

      const anchorMatch = figureInner.match(/<a\b([^>]*)>\s*<img\b/i);
      const rawHref = anchorMatch ? extractAttr(anchorMatch[1], 'href') : undefined;
      const linkUrl =
        rawHref && /^(https?:\/\/|\/(?!\/))/i.test(rawHref) ? rawHref : undefined;

      const src = extractAttr(imgMatch[1], 'src');
      const alt = extractAttr(imgMatch[1], 'alt') || 'Editorial illustration';
      const width = Number.parseInt(extractAttr(imgMatch[1], 'width') || '1200', 10) || 1200;
      const height = Number.parseInt(extractAttr(imgMatch[1], 'height') || '800', 10) || 800;
      const capMatch = figureInner.match(/<figcaption\b[^>]*>([\s\S]*?)<\/figcaption>/i);
      const caption = capMatch ? stripHtmlToText(capMatch[1]) : undefined;

      blocks.push({
        type: 'image',
        asset: {
          id: `wp-inline-${blocks.length + 1}`,
          url: sanitizeImageUrl(src),
          fallbackUrl: DEFAULT_FALLBACK_IMAGE,
          alt,
          width,
          height,
          ...(caption ? { caption } : {}),
        },
        ...(align ? { align } : {}),
        ...(linkUrl ? { linkUrl } : {}),
      });
      continue;
    }

    if (tableInner !== undefined) {
      const tableBlock = parseTableBlock(tableInner);
      if (tableBlock) blocks.push(tableBlock);
      continue;
    }

    if (quoteInner !== undefined) {
      const citeMatch = quoteInner.match(/<cite\b[^>]*>([\s\S]*?)<\/cite>/i);
      const attribution = citeMatch ? stripHtmlToText(citeMatch[1]) : undefined;
      const withoutCite = quoteInner.replace(/<cite\b[^>]*>[\s\S]*?<\/cite>/gi, '');
      const text = htmlFragmentToInlineMarkdown(withoutCite);
      if (text) {
        blocks.push({
          type: 'quote',
          text,
          ...(attribution ? { attribution } : {}),
        });
      }
      continue;
    }

    if (listTag && listInner !== undefined) {
      const items: string[] = [];
      const liRe = /<li\b[^>]*>([\s\S]*?)<\/li>/gi;
      let liMatch: RegExpExecArray | null;
      while ((liMatch = liRe.exec(listInner)) !== null) {
        const text = htmlFragmentToInlineMarkdown(liMatch[1]);
        if (text) items.push(text);
      }
      if (items.length > 0) {
        blocks.push({
          type: 'list',
          ordered: listTag.toLowerCase() === 'ol',
          items,
        });
      }
      continue;
    }

    if (paraInner !== undefined) {
      const imgInPara = paraInner.match(/^<img\b([^>]*)>\s*$/i);
      if (imgInPara) {
        const src = extractAttr(imgInPara[1], 'src');
        const alt = extractAttr(imgInPara[1], 'alt') || 'Editorial illustration';
        blocks.push({
          type: 'image',
          asset: {
            id: `wp-inline-${blocks.length + 1}`,
            url: sanitizeImageUrl(src),
            fallbackUrl: DEFAULT_FALLBACK_IMAGE,
            alt,
            width: 1200,
            height: 800,
          },
        });
        continue;
      }

      const text = htmlFragmentToInlineMarkdown(paraInner);
      if (text) {
        blocks.push({ type: 'paragraph', text });
      }
    }
  }

  if (blocks.length === 0) {
    const plain = stripHtmlToText(html);
    if (plain) {
      blocks.push({ type: 'paragraph', text: plain });
    }
  }

  return blocks;
}

function extractMetaTagContent(
  headHtml: string,
  attrName: 'name' | 'property',
  attrValue: string,
): string | undefined {
  const escapedValue = attrValue.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const tagRe = /<meta\b([^>]*?)\/?>/gi;
  const attrPairRe = new RegExp(`\\b${attrName}\\s*=\\s*(?:"${escapedValue}"|'${escapedValue}')`, 'i');
  let match: RegExpExecArray | null;
  while ((match = tagRe.exec(headHtml)) !== null) {
    const attrs = match[1];
    if (!attrPairRe.test(attrs)) continue;
    const rawContent = extractAttr(attrs, 'content');
    if (rawContent !== undefined) {
      const decoded = decodeHtmlEntities(rawContent).trim();
      if (decoded) return decoded;
    }
  }
  return undefined;
}

function extractCanonicalHref(headHtml: string): string | undefined {
  const linkRe = /<link\b([^>]*?)\/?>/gi;
  let match: RegExpExecArray | null;
  while ((match = linkRe.exec(headHtml)) !== null) {
    const attrs = match[1];
    const rel = extractAttr(attrs, 'rel');
    if (rel && rel.toLowerCase().split(/\s+/).includes('canonical')) {
      const href = extractAttr(attrs, 'href');
      if (href && /^https?:\/\//i.test(href.trim())) {
        return href.trim();
      }
    }
  }
  return undefined;
}

function extractRankMathJsonLdBlocks(headHtml: string): Record<string, unknown>[] {
  const blocks: Record<string, unknown>[] = [];
  const scriptMatches = headHtml.matchAll(
    /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi,
  );
  for (const match of scriptMatches) {
    try {
      const parsed = JSON.parse(match[1]) as unknown;
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        blocks.push(parsed as Record<string, unknown>);
      }
    } catch {
      // Ignore malformed JSON-LD script blocks.
    }
  }
  return blocks;
}

function extractRankMathJsonLdTitle(headHtml: string): string | undefined {
  const scriptRe = /<script\b([^>]*?)type=["']application\/ld\+json["']([^>]*?)>([\s\S]*?)<\/script>/gi;
  const pageTypes = new Set([
    'WebPage',
    'CollectionPage',
    'AboutPage',
    'ContactPage',
    'ProfilePage',
    'SearchResultsPage',
    'ItemPage',
    'FAQPage',
  ]);
  const articleTypes = new Set(['BlogPosting', 'Article', 'NewsArticle']);

  let fallbackArticleTitle: string | undefined;
  let match: RegExpExecArray | null;
  while ((match = scriptRe.exec(headHtml)) !== null) {
    const rawJson = match[3]?.trim();
    if (!rawJson) continue;
    try {
      const parsed = JSON.parse(rawJson) as Record<string, unknown>;
      const nodes: Array<Record<string, unknown>> = Array.isArray(parsed['@graph'])
        ? (parsed['@graph'] as Array<Record<string, unknown>>)
        : [parsed];

      for (const node of nodes) {
        if (!node || typeof node !== 'object') continue;
        const rawType = node['@type'];
        const types = Array.isArray(rawType) ? rawType.map(String) : rawType ? [String(rawType)] : [];
        if (types.some((t) => pageTypes.has(t)) && typeof node.name === 'string' && node.name.trim()) {
          return decodeHtmlEntities(node.name).trim();
        }
        if (!fallbackArticleTitle && types.some((t) => articleTypes.has(t))) {
          const candidate =
            typeof node.headline === 'string' && node.headline.trim()
              ? node.headline
              : typeof node.name === 'string' && node.name.trim()
                ? node.name
                : undefined;
          if (candidate) {
            fallbackArticleTitle = decodeHtmlEntities(candidate).trim();
          }
        }
      }
    } catch {
      // Ignore malformed JSON-LD fragments
    }
  }
  return fallbackArticleTitle;
}

function parseRobotsDirectives(rawRobots: string | undefined): SeoRobotsDirectives | undefined {
  if (!rawRobots) return undefined;
  const tokens = new Set(
    rawRobots
      .toLowerCase()
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean),
  );
  const directives: SeoRobotsDirectives = {};
  if (tokens.has('noindex')) directives.index = false;
  else if (tokens.has('index')) directives.index = true;

  if (tokens.has('nofollow')) directives.follow = false;
  else if (tokens.has('follow')) directives.follow = true;

  if (tokens.has('noarchive')) directives.noarchive = true;
  if (tokens.has('nosnippet')) directives.nosnippet = true;
  if (tokens.has('noimageindex')) directives.noimageindex = true;

  return Object.keys(directives).length > 0 ? directives : undefined;
}

/**
 * Extract Rank Math SEO metadata from `/wp-json/rankmath/v1/getHead` HTML payload.
 * Preserves independent SEO vs Open Graph vs Twitter vs Robots fields without copying excerpts.
 */
export function extractRankMathSeoFromHead(headHtml: string): ArticleSeoMetadata | undefined {
  if (!headHtml) return undefined;

  const htmlTitleMatch = headHtml.match(/<title>([\s\S]*?)<\/title>/i);
  const htmlTitle = htmlTitleMatch ? decodeHtmlEntities(htmlTitleMatch[1]).trim() : undefined;
  const jsonLdTitle = extractRankMathJsonLdTitle(headHtml);
  const ogTitle = extractMetaTagContent(headHtml, 'property', 'og:title');
  const twitterTitle = extractMetaTagContent(headHtml, 'name', 'twitter:title');

  const metaTitle = htmlTitle || jsonLdTitle || ogTitle || twitterTitle;
  const metaDescription = extractMetaTagContent(headHtml, 'name', 'description');
  const ogDescription = extractMetaTagContent(headHtml, 'property', 'og:description');
  const twitterDescription = extractMetaTagContent(headHtml, 'name', 'twitter:description');

  const rawOgImage =
    extractMetaTagContent(headHtml, 'property', 'og:image') ||
    extractMetaTagContent(headHtml, 'property', 'og:image:secure_url');
  const ogImageUrl = rawOgImage && /^https?:\/\//i.test(rawOgImage) ? rawOgImage : undefined;
  const ogImageWidthRaw = extractMetaTagContent(headHtml, 'property', 'og:image:width');
  const ogImageHeightRaw = extractMetaTagContent(headHtml, 'property', 'og:image:height');
  const ogImageAlt = extractMetaTagContent(headHtml, 'property', 'og:image:alt');
  const ogImageWidth = ogImageWidthRaw ? Number.parseInt(ogImageWidthRaw, 10) : undefined;
  const ogImageHeight = ogImageHeightRaw ? Number.parseInt(ogImageHeightRaw, 10) : undefined;

  const rawTwitterImage = extractMetaTagContent(headHtml, 'name', 'twitter:image');
  const twitterImage =
    rawTwitterImage && /^https?:\/\//i.test(rawTwitterImage) ? rawTwitterImage : undefined;
  const rawTwitterCard = extractMetaTagContent(headHtml, 'name', 'twitter:card')?.toLowerCase();
  const twitterCard =
    rawTwitterCard === 'summary' || rawTwitterCard === 'summary_large_image'
      ? rawTwitterCard
      : undefined;

  const robots = parseRobotsDirectives(extractMetaTagContent(headHtml, 'name', 'robots'));
  const canonical = extractCanonicalHref(headHtml);
  const schemaJsonLd = extractRankMathJsonLdBlocks(headHtml);

  // Ignore WordPress 404 head payloads so CMS "Page Not Found" + noindex never leaks onto valid frontend routes.
  if (!canonical && htmlTitle && /^Page Not Found\b/i.test(htmlTitle) && robots?.index === false) {
    return undefined;
  }

  if (
    !metaTitle &&
    !metaDescription &&
    !ogTitle &&
    !ogDescription &&
    !twitterTitle &&
    !twitterDescription &&
    !ogImageUrl &&
    !robots &&
    !canonical &&
    schemaJsonLd.length === 0
  ) {
    return undefined;
  }

  return {
    fromRankMath: true,
    ...(metaTitle ? { metaTitle } : {}),
    ...(metaDescription ? { metaDescription } : {}),
    ...(ogTitle ? { ogTitle } : {}),
    ...(ogDescription ? { ogDescription } : {}),
    ...(ogImageUrl
      ? {
          ogImage: {
            url: ogImageUrl,
            ...(ogImageWidth && Number.isFinite(ogImageWidth) ? { width: ogImageWidth } : {}),
            ...(ogImageHeight && Number.isFinite(ogImageHeight) ? { height: ogImageHeight } : {}),
            ...(ogImageAlt ? { alt: ogImageAlt } : {}),
          },
        }
      : {}),
    ...(twitterTitle ? { twitterTitle } : {}),
    ...(twitterDescription ? { twitterDescription } : {}),
    ...(twitterImage ? { twitterImage } : {}),
    ...(twitterCard ? { twitterCard } : {}),
    ...(robots ? { robots } : {}),
    ...(canonical ? { canonical } : {}),
    ...(schemaJsonLd.length > 0 ? { schemaJsonLd } : {}),
  };
}

export interface WpCatalogLookups {
  categories: CategoryWithCount[];
  categoryByWpId: Map<number, CategoryWithCount>;
  categoryBySlug: Map<string, CategoryWithCount>;
  subcategoryByWpId: Map<number, SubcategoryWithCount>;
  authorByWpId: Map<number, Author & { wpId: number; category: Category; articleCount: number }>;
  authorBySlug: Map<string, Author & { wpId: number; category: Category; articleCount: number }>;
  tagByWpId: Map<number, Tag>;
  contactPage: WpPageDto | null;
  breakingPosts: WpAuthorArticleDto[];
  trendingPosts: WpAuthorArticleDto[];
  latestPosts: WpAuthorArticleDto[];
}

export function mapWpCategoryTree(wpCategories: WpCategoryDto[]): {
  categories: CategoryWithCount[];
  categoryByWpId: Map<number, CategoryWithCount>;
  categoryBySlug: Map<string, CategoryWithCount>;
  subcategoryByWpId: Map<number, SubcategoryWithCount>;
} {
  const valid = wpCategories.filter((c) => c.slug !== 'uncategorized');
  const parents = valid
    .filter((c) => c.parent === 0)
    .sort((a, b) => a.name.localeCompare(b.name));

  const childrenByParent = new Map<number, WpCategoryDto[]>();
  for (const cat of valid) {
    if (cat.parent > 0) {
      const bucket = childrenByParent.get(cat.parent) ?? [];
      bucket.push(cat);
      childrenByParent.set(cat.parent, bucket);
    }
  }

  const categories: CategoryWithCount[] = [];
  const categoryByWpId = new Map<number, CategoryWithCount>();
  const categoryBySlug = new Map<string, CategoryWithCount>();
  const subcategoryByWpId = new Map<number, SubcategoryWithCount>();

  for (const parent of parents) {
    const rawSubs = (childrenByParent.get(parent.id) ?? []).sort((a, b) =>
      a.name.localeCompare(b.name),
    );
    const subcategories: SubcategoryWithCount[] = rawSubs.map((sub) => {
      const mappedSub: SubcategoryWithCount = {
        id: `wp-sub-${sub.id}`,
        parentCategoryId: `wp-cat-${parent.id}`,
        slug: sub.slug,
        name: decodeHtmlEntities(sub.name),
        description: stripHtmlToText(sub.description ?? ''),
        parentCategorySlug: parent.slug,
        parentCategoryName: decodeHtmlEntities(parent.name),
        articleCount: Number(sub.count) || 0,
      };
      subcategoryByWpId.set(sub.id, mappedSub);
      return mappedSub;
    });

    const mappedParent: CategoryWithCount = {
      id: `wp-cat-${parent.id}`,
      slug: parent.slug,
      name: decodeHtmlEntities(parent.name),
      description: stripHtmlToText(parent.description ?? ''),
      articleCount: Number(parent.count) || 0,
      subcategories,
    };

    categories.push(mappedParent);
    categoryByWpId.set(parent.id, mappedParent);
    categoryBySlug.set(mappedParent.slug, mappedParent);
  }

  return { categories, categoryByWpId, categoryBySlug, subcategoryByWpId };
}

function sanitizeMediaVariants(raw: WpMediaVariants | undefined | null): MediaVariants | undefined {
  if (!raw) return undefined;
  const out: MediaVariants = {};
  if (raw.thumbnail) out.thumbnail = sanitizeImageUrl(raw.thumbnail);
  if (raw.medium) out.medium = sanitizeImageUrl(raw.medium);
  if (raw.mediumLarge) out.mediumLarge = sanitizeImageUrl(raw.mediumLarge);
  if (raw.large) out.large = sanitizeImageUrl(raw.large);
  if (raw.card) out.card = sanitizeImageUrl(raw.card);
  if (raw.body) out.body = sanitizeImageUrl(raw.body);
  if (raw.featured) out.featured = sanitizeImageUrl(raw.featured);
  return Object.keys(out).length > 0 ? out : undefined;
}

function mapMediaAssetFromDto(
  mediaDto: WpMediaDto | WpMediaSummary | undefined | null,
  fallbackId: string,
  fallbackAlt: string,
  widthFallback = 1200,
  heightFallback = 800,
): MediaAsset {
  if (!mediaDto) {
    return {
      id: fallbackId,
      url: DEFAULT_FALLBACK_IMAGE,
      fallbackUrl: DEFAULT_FALLBACK_IMAGE,
      alt: fallbackAlt,
      width: widthFallback,
      height: heightFallback,
    };
  }

  const isSummary = 'url' in mediaDto;
  const rawUrl = isSummary ? mediaDto.url : mediaDto.source_url;
  const alt = isSummary
    ? mediaDto.alt || fallbackAlt
    : decodeHtmlEntities(mediaDto.alt_text || '') || fallbackAlt;
  const width = isSummary
    ? mediaDto.width || widthFallback
    : mediaDto.media_details?.width || widthFallback;
  const height = isSummary
    ? mediaDto.height || heightFallback
    : mediaDto.media_details?.height || heightFallback;
  const caption = !isSummary && mediaDto.caption?.rendered
    ? stripHtmlToText(mediaDto.caption.rendered)
    : undefined;
  const variants = isSummary
    ? sanitizeMediaVariants(mediaDto.variants)
    : sanitizeMediaVariants({
        thumbnail: mediaDto.media_details?.sizes?.thumbnail?.source_url,
        medium: mediaDto.media_details?.sizes?.medium?.source_url,
        mediumLarge: mediaDto.media_details?.sizes?.medium_large?.source_url,
        large: mediaDto.media_details?.sizes?.large?.source_url,
        card: mediaDto.media_details?.sizes?.['gid-card']?.source_url,
        body: mediaDto.media_details?.sizes?.['gid-body']?.source_url,
        featured: mediaDto.media_details?.sizes?.['gid-featured']?.source_url,
      });

  return {
    id: `wp-media-${mediaDto.id || fallbackId}`,
    url: sanitizeImageUrl(rawUrl),
    fallbackUrl: DEFAULT_FALLBACK_IMAGE,
    alt,
    width,
    height,
    ...(caption ? { caption } : {}),
    ...(variants ? { variants } : {}),
  };
}

export function mapWpAuthorDto(
  dto: WpAuthorDto,
  categoryByWpId: Map<number, CategoryWithCount>,
  fallbackCategory: Category,
): Author & { wpId: number; category: Category; articleCount: number } {
  const name = decodeHtmlEntities(dto.title?.rendered ?? dto.slug);
  const primaryCatWpId = Number(dto.acf?.primary_category ?? 0);
  const category = categoryByWpId.get(primaryCatWpId) ?? fallbackCategory;
  const mediaSource = dto.featured_media_data ?? dto._embedded?.['wp:featuredmedia']?.[0];

  return {
    wpId: dto.id,
    id: `wp-author-${dto.id}`,
    slug: dto.slug,
    name,
    categoryId: category.id,
    role: decodeHtmlEntities(dto.acf?.author_role ?? 'Editorial Contributor'),
    biography: stripHtmlToText(dto.content?.rendered ?? ''),
    profileImage: mapMediaAssetFromDto(
      mediaSource,
      `wp-author-img-${dto.id}`,
      `${name} editorial profile image`,
      400,
      400,
    ),
    category,
    articleCount: Number(dto.published_article_count ?? 0),
  };
}

function buildFallbackSubcategory(category: Category): Subcategory {
  return {
    id: `${category.id}__general`,
    parentCategoryId: category.id,
    slug: category.slug,
    name: category.name,
    description: category.description,
  };
}

function resolvePostTerms(
  wpPost: WpPostDto | WpAuthorArticleDto,
  lookups: WpCatalogLookups,
): { category: Category; subcategory: Subcategory; tags: Tag[] } {
  const embeddedGroups = '_embedded' in wpPost ? wpPost._embedded?.['wp:term'] ?? [] : [];
  const catIds = new Set<number>(wpPost.categories ?? []);
  const tagIds = new Set<number>(wpPost.tags ?? []);

  let matchedParent: Category | undefined;
  let matchedSub: Subcategory | undefined;
  const tags: Tag[] = [];
  const seenTagSlugs = new Set<string>();

  for (const cid of catIds) {
    if (!matchedParent) {
      matchedParent = lookups.categoryByWpId.get(cid);
    }
    if (!matchedSub) {
      matchedSub = lookups.subcategoryByWpId.get(cid);
    }
  }

  for (const group of embeddedGroups) {
    for (const term of group) {
      if (term.taxonomy === 'category') {
        const catTerm = term as WpCategoryDto;
        if (catTerm.parent === 0 && !matchedParent) {
          matchedParent = lookups.categoryByWpId.get(catTerm.id);
        } else if (catTerm.parent > 0 && !matchedSub) {
          matchedSub = lookups.subcategoryByWpId.get(catTerm.id);
        }
      } else if (term.taxonomy === 'post_tag') {
        const tagTerm = term as WpTagDto;
        if (!seenTagSlugs.has(tagTerm.slug)) {
          seenTagSlugs.add(tagTerm.slug);
          tags.push({
            id: `wp-tag-${tagTerm.id}`,
            slug: tagTerm.slug,
            name: decodeHtmlEntities(tagTerm.name),
          });
        }
      }
    }
  }

  if (tags.length === 0) {
    for (const tid of tagIds) {
      const resolved = lookups.tagByWpId.get(tid);
      if (resolved && !seenTagSlugs.has(resolved.slug)) {
        seenTagSlugs.add(resolved.slug);
        tags.push(resolved);
      }
    }
  }

  const category = matchedParent ?? lookups.categories[0];
  const subcategory = matchedSub ?? buildFallbackSubcategory(category);

  return { category, subcategory, tags };
}

function resolvePostAuthor(
  wpPost: WpPostDto | WpAuthorArticleDto,
  lookups: WpCatalogLookups,
  fallbackCategory: Category,
): Author {
  const authorWpId = Number(wpPost.acf?.author_profile ?? 0);
  if (authorWpId > 0) {
    const cached = lookups.authorByWpId.get(authorWpId);
    if (cached) return cached;
  }

  if ('_embedded' in wpPost && wpPost._embedded?.['acf:post']?.[0]) {
    return mapWpAuthorDto(
      wpPost._embedded['acf:post'][0],
      lookups.categoryByWpId,
      fallbackCategory,
    );
  }

  const firstAuthor = Array.from(lookups.authorByWpId.values())[0];
  if (firstAuthor) return firstAuthor;

  return {
    id: 'wp-author-fallback',
    slug: 'editorial-desk',
    name: 'Editorial Desk',
    categoryId: fallbackCategory.id,
    role: 'Editorial Contributor',
    biography: '',
    profileImage: {
      id: 'fallback-avatar',
      url: DEFAULT_FALLBACK_IMAGE,
      fallbackUrl: DEFAULT_FALLBACK_IMAGE,
      alt: 'Global Insights Daily',
      width: 400,
      height: 400,
    },
  };
}

function toSafeIso(rawDate: string | undefined, fallback = '2026-11-28T00:00:00.000Z'): string {
  if (!rawDate) return fallback;
  const normalized =
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(rawDate) ? `${rawDate}Z` : rawDate;
  const parsed = new Date(normalized);
  return Number.isNaN(parsed.getTime()) ? fallback : parsed.toISOString();
}

function mapPostFlags(acf: WpPostDto['acf']): ArticleFlags {
  return {
    isFeatured: Boolean(acf?.is_featured),
    isBreaking: Boolean(acf?.is_breaking),
    isTrending: Boolean(acf?.is_trending),
    isEditorsPick: Boolean(acf?.is_editors_pick),
  };
}

/**
 * Map a WordPress post DTO (or custom author-article summary) into public `ArticleSummary`.
 * Explicitly excludes any private fields (`review_note`, internal flags, edit URLs).
 */
export function mapWpPostToSummary(
  wpPost: WpPostDto | WpAuthorArticleDto,
  lookups: WpCatalogLookups,
): ArticleSummary {
  const title = decodeHtmlEntities(wpPost.title?.rendered ?? wpPost.slug);
  const excerpt = stripHtmlToText(wpPost.excerpt?.rendered ?? '');
  const { category, subcategory, tags } = resolvePostTerms(wpPost, lookups);
  const author = resolvePostAuthor(wpPost, lookups, category);

  const mediaSource =
    'featured_media_data' in wpPost && wpPost.featured_media_data
      ? wpPost.featured_media_data
      : '_embedded' in wpPost
        ? wpPost._embedded?.['wp:featuredmedia']?.[0]
        : undefined;

  const coverImage = mapMediaAssetFromDto(
    mediaSource,
    `wp-cover-${wpPost.id}`,
    title,
    1200,
    800,
  );

  const publishedAt = toSafeIso(wpPost.date_gmt || wpPost.date);
  const modifiedAt = toSafeIso(wpPost.modified_gmt || wpPost.modified, publishedAt);

  return {
    id: `wp-post-${wpPost.id}`,
    slug: wpPost.slug,
    title,
    excerpt,
    category,
    subcategory,
    tags,
    author,
    publishedAt,
    ...(modifiedAt !== publishedAt ? { updatedAt: modifiedAt } : {}),
    coverImage,
    flags: mapPostFlags(wpPost.acf),
    readingTimeMinutes:
      'content' in wpPost && wpPost.content?.rendered
        ? calculateReadingTime(parseWordPressHtmlToBlocks(wpPost.content.rendered))
        : Math.max(2, Math.ceil(excerpt.split(/\s+/).length / 35) + 2),
  };
}

/**
 * Map a single WordPress post DTO into `ArticleDetail`.
 * Never includes `review_note` or non-published statuses.
 */
export function mapWpPostToDetail(
  wpPost: WpPostDto,
  lookups: WpCatalogLookups,
  seo?: ArticleSeoMetadata,
): ArticleDetail {
  const summary = mapWpPostToSummary(wpPost, lookups);
  const content = parseWordPressHtmlToBlocks(wpPost.content?.rendered ?? '');
  const wordCount = countContentWords(content);
  const headings = extractHeadings(content);

  return {
    ...summary,
    readingTimeMinutes: calculateReadingTime(content),
    content,
    wordCount,
    headings,
    ...(seo ? { seo } : {}),
  };
}
