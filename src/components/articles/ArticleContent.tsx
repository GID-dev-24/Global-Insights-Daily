import type { ReactNode } from 'react';
import Link from 'next/link';
import { EditorialImage } from '@/components/ui/EditorialImage';
import type { ContentBlock } from '@/types/editorial';

const INLINE_TOKEN_RE = /(\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*|\*([^*]+)\*|`([^`]+)`)/g;

function renderInlineMarkdown(text: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  const re = new RegExp(INLINE_TOKEN_RE.source, 'g');

  while ((match = re.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const [full, , linkLabel, linkHref, boldText, italicText, codeText] = match;
    if (linkLabel && linkHref) {
      const trimmedHref = linkHref.trim();
      const isInternalSafe = /^(\/(?!\/)|#)/.test(trimmedHref);
      let isExternalSafe = false;
      if (!isInternalSafe && /^https?:\/\//i.test(trimmedHref)) {
        try {
          const parsed = new URL(trimmedHref);
          isExternalSafe = parsed.protocol === 'http:' || parsed.protocol === 'https:';
        } catch {
          isExternalSafe = false;
        }
      }

      if (isInternalSafe) {
        nodes.push(
          <Link
            key={`lnk-${match.index}`}
            href={trimmedHref}
            className="font-semibold text-[var(--accent)] underline hover:text-[var(--accent-hover)]"
          >
            {linkLabel}
          </Link>,
        );
      } else if (isExternalSafe) {
        nodes.push(
          <a
            key={`ext-${match.index}`}
            href={trimmedHref}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-[var(--accent)] underline hover:text-[var(--accent-hover)]"
          >
            {linkLabel}
          </a>,
        );
      } else {
        nodes.push(linkLabel);
      }
    } else if (boldText) {
      nodes.push(
        <strong key={`b-${match.index}`} className="font-semibold text-[var(--ink-primary)]">
          {boldText}
        </strong>,
      );
    } else if (italicText) {
      nodes.push(<em key={`i-${match.index}`}>{italicText}</em>);
    } else if (codeText) {
      nodes.push(
        <code
          key={`c-${match.index}`}
          className="rounded-[2px] bg-[var(--bg-subtle)] px-1 py-0.5 text-xs text-[var(--ink-primary)]"
        >
          {codeText}
        </code>,
      );
    }

    lastIndex = match.index + full.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes.length > 0 ? nodes : [text];
}

export function ArticleContent({ blocks }: { blocks: ContentBlock[] }) {
  return (
    <div className="space-y-5 text-[16px] leading-[1.78] text-[var(--ink-primary)]">
      {blocks.map((block, idx) => {
        if (block.type === 'heading') {
          if (block.level === 1) {
            return (
              <h1
                key={block.id}
                id={block.id}
                className="pt-4 font-display text-[26px] font-bold leading-tight text-[var(--ink-primary)]"
              >
                {block.text}
              </h1>
            );
          }
          if (block.level === 2) {
            return (
              <h2
                key={block.id}
                id={block.id}
                className="pt-4 font-display text-[22px] font-bold leading-snug text-[var(--ink-primary)]"
              >
                {block.text}
              </h2>
            );
          }
          if (block.level === 3) {
            return (
              <h3
                key={block.id}
                id={block.id}
                className="pt-2 font-display text-[18px] font-bold leading-snug text-[var(--ink-primary)]"
              >
                {block.text}
              </h3>
            );
          }
          if (block.level === 4) {
            return (
              <h4
                key={block.id}
                id={block.id}
                className="pt-1.5 font-display text-[16px] font-bold leading-snug text-[var(--ink-primary)]"
              >
                {block.text}
              </h4>
            );
          }
          if (block.level === 5) {
            return (
              <h5
                key={block.id}
                id={block.id}
                className="pt-1 font-display text-[15px] font-bold uppercase tracking-wide leading-snug text-[var(--ink-primary)]"
              >
                {block.text}
              </h5>
            );
          }
          return (
            <h6
              key={block.id}
              id={block.id}
              className="pt-1 font-display text-[14px] font-semibold uppercase tracking-wider leading-snug text-[var(--ink-secondary)]"
            >
              {block.text}
            </h6>
          );
        }

        if (block.type === 'paragraph') {
          return (
            <p key={`p-${idx}`} className="text-[16px] leading-[1.78] text-[#2c2f34]">
              {renderInlineMarkdown(block.text)}
            </p>
          );
        }

        if (block.type === 'quote') {
          return (
            <blockquote
              key={`q-${idx}`}
              className="my-6 border-l-4 border-[var(--accent)] bg-[var(--bg-subtle)] px-5 py-4"
            >
              <p className="font-display text-[17px] font-semibold italic leading-relaxed text-[var(--ink-primary)]">
                &ldquo;{renderInlineMarkdown(block.text)}&rdquo;
              </p>
              {block.attribution ? (
                <footer className="mt-2 text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                  &mdash; {block.attribution}
                </footer>
              ) : null}
            </blockquote>
          );
        }

        if (block.type === 'list') {
          const ListTag = block.ordered ? 'ol' : 'ul';
          return (
            <ListTag
              key={`l-${idx}`}
              className={`space-y-2 pl-6 text-[15.5px] leading-relaxed text-[#2c2f34] ${
                block.ordered ? 'list-decimal' : 'list-disc'
              }`}
            >
              {block.items.map((item, itemIdx) => (
                <li key={`li-${idx}-${itemIdx}`}>{renderInlineMarkdown(item)}</li>
              ))}
            </ListTag>
          );
        }

        if (block.type === 'image') {
          const width = Math.max(100, block.asset.width || 1200);
          const height = Math.max(100, block.asset.height || 800);
          const alignClass =
            block.align === 'left'
              ? 'my-4 sm:float-left sm:mr-6 sm:mb-4 sm:w-[320px]'
              : block.align === 'right'
                ? 'my-4 sm:float-right sm:ml-6 sm:mb-4 sm:w-[320px]'
                : block.align === 'center'
                  ? 'mx-auto my-6 max-w-[680px]'
                  : 'my-6 w-full';
          const sizesAttr =
            block.align === 'left' || block.align === 'right'
              ? '(max-width: 640px) 100vw, 320px'
              : '(max-width: 1024px) 100vw, 760px';

          const mediaElement = (
            <div
              className="relative w-full overflow-hidden rounded-[2px] bg-[var(--bg-subtle)]"
              style={{ aspectRatio: `${width} / ${height}` }}
            >
              <EditorialImage
                asset={block.asset}
                sizes={sizesAttr}
                variant={block.align === 'left' || block.align === 'right' ? 'thumbnail' : 'body'}
              />
            </div>
          );

          return (
            <figure key={`img-${idx}`} className={alignClass}>
              {block.linkUrl ? (
                <a
                  href={block.linkUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block"
                >
                  {mediaElement}
                </a>
              ) : (
                mediaElement
              )}
              {block.asset.caption ? (
                <figcaption className="mt-2 text-xs text-[var(--ink-muted)]">
                  {block.asset.caption}
                </figcaption>
              ) : null}
            </figure>
          );
        }

        return null;
      })}
    </div>
  );
}
