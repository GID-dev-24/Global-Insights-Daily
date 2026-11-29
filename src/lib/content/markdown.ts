import type { ContentBlock } from '@/types/editorial';

const FALLBACK_IMAGE = '/images/fallback-editorial.svg';

function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

export function sanitizeImageUrl(rawUrl: string | undefined): string {
  if (!rawUrl) return FALLBACK_IMAGE;
  const trimmed = rawUrl.trim();
  if (/^\/(?!\/)/.test(trimmed)) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    // invalid URL -> fall back safely
  }
  return FALLBACK_IMAGE;
}

function parseImageLine(line: string): ContentBlock | null {
  const match = line.match(/^!\[([^\]]*)\]\((\S+?)(?:\s+"([^"]*)")?\)\s*$/);
  if (!match) return null;
  const [, alt, url, caption] = match;
  return {
    type: 'image',
    asset: {
      id: `inline-${slugifyHeading(url) || 'img'}`,
      url: sanitizeImageUrl(url),
      fallbackUrl: FALLBACK_IMAGE,
      alt: alt || 'Editorial illustration',
      width: 1200,
      height: 800,
      ...(caption ? { caption } : {}),
    },
  };
}

export function parseMarkdownToBlocks(markdown: string): ContentBlock[] {
  const normalized = markdown.replace(/\r\n/g, '\n').trim();
  if (!normalized) return [];

  const lines = normalized.split('\n');
  const blocks: ContentBlock[] = [];
  const usedHeadingIds = new Set<string>();
  let i = 0;

  while (i < lines.length) {
    const line = lines[i].trimEnd();
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Heading (# / ## / ###)
    const headingMatch = trimmed.match(/^(#{1,3})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length >= 3 ? 3 : 2;
      const text = headingMatch[2].trim();
      let id = slugifyHeading(text) || `section-${blocks.length + 1}`;
      if (usedHeadingIds.has(id)) {
        let n = 2;
        while (usedHeadingIds.has(`${id}-${n}`)) n += 1;
        id = `${id}-${n}`;
      }
      usedHeadingIds.add(id);
      blocks.push({ type: 'heading', id, level, text });
      i += 1;
      continue;
    }

    // Standalone image line
    const imageBlock = parseImageLine(trimmed);
    if (imageBlock) {
      blocks.push(imageBlock);
      i += 1;
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = [];
      let attribution: string | undefined;
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        const content = lines[i].trim().replace(/^>\s?/, '').trim();
        const attrMatch = content.match(/^(?:—|--)\s*(.+)$/);
        if (attrMatch && quoteLines.length > 0) {
          attribution = attrMatch[1].trim();
        } else if (content) {
          quoteLines.push(content);
        }
        i += 1;
      }
      if (quoteLines.length > 0) {
        blocks.push({
          type: 'quote',
          text: quoteLines.join(' '),
          ...(attribution ? { attribution } : {}),
        });
      }
      continue;
    }

    // Unordered list
    if (/^[-*+]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*+]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*+]\s+/, '').trim());
        i += 1;
      }
      blocks.push({ type: 'list', ordered: false, items });
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, '').trim());
        i += 1;
      }
      blocks.push({ type: 'list', ordered: true, items });
      continue;
    }

    // Paragraph (accumulate consecutive plain lines until block break)
    const paraLines: string[] = [];
    while (i < lines.length) {
      const cur = lines[i].trim();
      if (
        !cur ||
        /^#{1,3}\s+/.test(cur) ||
        cur.startsWith('>') ||
        /^[-*+]\s+/.test(cur) ||
        /^\d+\.\s+/.test(cur) ||
        /^!\[([^\]]*)\]\(/.test(cur)
      ) {
        break;
      }
      paraLines.push(cur);
      i += 1;
    }
    if (paraLines.length > 0) {
      blocks.push({ type: 'paragraph', text: paraLines.join(' ') });
    }
  }

  return blocks;
}
