import { EditorialImage } from '@/components/ui/EditorialImage';
import type { ContentBlock } from '@/types/editorial';

export function ArticleContent({ blocks }: { blocks: ContentBlock[] }) {
  return (
    <div className="space-y-5 text-[16px] leading-[1.78] text-[var(--ink-primary)]">
      {blocks.map((block, idx) => {
        if (block.type === 'heading') {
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

        if (block.type === 'paragraph') {
          return (
            <p key={`p-${idx}`} className="text-[16px] leading-[1.78] text-[#2c2f34]">
              {block.text}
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
                &ldquo;{block.text}&rdquo;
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
                <li key={`li-${idx}-${itemIdx}`}>{item}</li>
              ))}
            </ListTag>
          );
        }

        if (block.type === 'image') {
          return (
            <figure key={`img-${idx}`} className="my-6">
              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[2px] bg-[var(--bg-subtle)]">
                <EditorialImage
                  asset={block.asset}
                  sizes="(max-width: 1024px) 100vw, 760px"
                />
              </div>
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
