import type { ReactNode } from 'react';
import Link from 'next/link';
import { EditorialImage } from '@/components/ui/EditorialImage';
import type { ContentBlock } from '@/types/editorial';

function CardGridIcon({ kind, className }: { kind: 'globe' | 'file' | 'alert' | 'links' | 'search' | 'building' | 'pen' | 'briefcase' | 'trending' | 'chart' | 'ga4' | 'gsc'; className: string }) {
  const props = {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    className,
    'aria-hidden': true as const,
  };
  switch (kind) {
    case 'globe':
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="10" />
          <path d="M2 12h20" />
          <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
        </svg>
      );
    case 'file':
      return (
        <svg {...props}>
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="16" y1="13" x2="8" y2="13" />
          <line x1="16" y1="17" x2="8" y2="17" />
        </svg>
      );
    case 'alert':
      return (
        <svg {...props}>
          <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
          <line x1="12" y1="9" x2="12" y2="13" />
          <line x1="12" y1="17" x2="12.01" y2="17" />
        </svg>
      );
    case 'links':
      return (
        <svg {...props}>
          <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
          <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
        </svg>
      );
    case 'search':
      return (
        <svg {...props}>
          <circle cx="11" cy="11" r="8" />
          <path d="m21 21-4.3-4.3" />
        </svg>
      );
    case 'building':
      return (
        <svg {...props}>
          <rect x="4" y="2" width="16" height="20" rx="2" ry="2" />
          <path d="M9 22v-4h6v4" />
          <path d="M8 6h.01" />
          <path d="M16 6h.01" />
          <path d="M8 10h.01" />
          <path d="M16 10h.01" />
          <path d="M8 14h.01" />
          <path d="M16 14h.01" />
        </svg>
      );
    case 'pen':
      return (
        <svg {...props}>
          <path d="M12 20h9" />
          <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
        </svg>
      );
    case 'briefcase':
      return (
        <svg {...props}>
          <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
          <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
        </svg>
      );
    case 'trending':
      return (
        <svg {...props}>
          <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
          <polyline points="17 6 23 6 23 12" />
        </svg>
      );
    case 'chart':
      return (
        <svg {...props}>
          <line x1="18" y1="20" x2="18" y2="10" />
          <line x1="12" y1="20" x2="12" y2="4" />
          <line x1="6" y1="20" x2="6" y2="14" />
        </svg>
      );
    case 'ga4':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="16" y="3" width="4.5" height="18" rx="2.25" fill="#F9AB00" />
          <rect x="9.75" y="9" width="4.5" height="12" rx="2.25" fill="#E37400" />
          <circle cx="5.75" cy="18.75" r="2.25" fill="#E37400" />
        </svg>
      );
    case 'gsc':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect x="4" y="13" width="3" height="6" rx="1" fill="#4285F4" />
          <rect x="8.5" y="9" width="3" height="10" rx="1" fill="#34A853" />
          <rect x="13" y="6" width="3" height="13" rx="1" fill="#FBBC05" />
          <circle cx="15.5" cy="14.5" r="5" stroke="#5F6368" strokeWidth="1.8" fill="#ffffff" fillOpacity="0.85" />
          <path d="M19.2 18.2L22 21" stroke="#5F6368" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
  }
}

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

        if (block.type === 'table') {
          return (
            <div
              key={`tbl-${idx}`}
              className="my-5 overflow-x-auto border border-[var(--border-hairline)]"
            >
              <table className="w-full border-collapse text-left text-sm">
                {block.headers.length > 0 && (
                  <thead className="bg-[var(--bg-subtle)] text-[var(--ink-primary)]">
                    <tr>
                      {block.headers.map((cell, cIdx) => (
                        <th
                          key={`th-${cIdx}`}
                          className="border-b border-[var(--border-hairline)] px-3.5 py-2.5 font-display text-xs font-bold uppercase tracking-wide"
                        >
                          {renderInlineMarkdown(cell)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                )}
                <tbody className="divide-y divide-[var(--border-hairline)] text-[#2c2f34]">
                  {block.rows.map((row, rIdx) => (
                    <tr key={`tr-${rIdx}`}>
                      {row.map((cell, cIdx) => (
                        <td key={`td-${rIdx}-${cIdx}`} className="px-3.5 py-2.5 align-top">
                          {renderInlineMarkdown(cell)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }

        if (block.type === 'cardGrid') {
          const metricKinds = ['globe', 'file', 'alert', 'links'] as const;
          const audienceKinds = ['search', 'building', 'pen', 'briefcase', 'trending', 'chart'] as const;
          if (block.layout === 'list') {
            return (
              <div key={`cg-${idx}`} className="my-5 space-y-3">
                {block.items.map((item, cIdx) => {
                  const titleLower = item.title.toLowerCase();
                  const kind = titleLower.includes('analytics')
                    ? ('ga4' as const)
                    : titleLower.includes('search console')
                      ? ('gsc' as const)
                      : audienceKinds[cIdx % audienceKinds.length];
                  return (
                    <div
                      key={`cg-item-${cIdx}`}
                      className="flex items-start gap-4 border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-4"
                    >
                      {item.image ? (
                        <div className="relative h-14 w-20 shrink-0 overflow-hidden rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] sm:h-[68px] sm:w-24">
                          <EditorialImage
                            asset={item.image}
                            sizes="(max-width: 640px) 80px, 96px"
                            variant="thumbnail"
                          />
                        </div>
                      ) : (
                        <div className="mt-0.5 flex h-12 w-12 shrink-0 items-center justify-center rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-xs">
                          <CardGridIcon
                            kind={kind}
                            className={kind === 'ga4' || kind === 'gsc' ? 'h-7 w-7' : 'h-5 w-5 text-[var(--accent)]'}
                          />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        {item.title && (
                          <h3 className="font-display text-[15px] font-bold text-[var(--ink-primary)]">
                            {item.title}
                          </h3>
                        )}
                        {item.description && (
                          <p className="mt-1 text-[14px] leading-relaxed text-[#2c2f34]">
                            {renderInlineMarkdown(item.description)}
                          </p>
                        )}
                        {item.link && (
                          <p className="mt-2 text-sm">
                            {/^(\/(?!\/)|#)/.test(item.link.href) ? (
                              <Link
                                href={item.link.href}
                                className="font-semibold text-[var(--accent)] underline decoration-dotted underline-offset-4 hover:text-[var(--accent-hover)]"
                              >
                                {item.link.label}
                              </Link>
                            ) : (
                              <a
                                href={item.link.href}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="font-semibold text-[var(--accent)] underline decoration-dotted underline-offset-4 hover:text-[var(--accent-hover)]"
                              >
                                {item.link.label}
                              </a>
                            )}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          }

          return (
            <div key={`cg-${idx}`} className="my-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {block.items.map((item, cIdx) => {
                const kind = metricKinds[cIdx % metricKinds.length];
                return (
                  <div
                    key={`cg-item-${cIdx}`}
                    className="flex items-start gap-3 border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3.5"
                  >
                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
                      <CardGridIcon kind={kind} className="h-4 w-4 text-[var(--accent)]" />
                    </div>
                    <div className="min-w-0 flex-1">
                      {item.title && (
                        <div className="font-display text-sm font-bold text-[var(--ink-primary)]">
                          {item.title}
                        </div>
                      )}
                      {item.description && (
                        <div className="mt-0.5 text-xs leading-relaxed text-[#2c2f34]">
                          {renderInlineMarkdown(item.description)}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          );
        }

        return null;
      })}
    </div>
  );
}
