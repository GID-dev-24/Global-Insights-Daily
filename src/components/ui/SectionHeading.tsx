import Link from 'next/link';
import { ChevronRightIcon, NewspaperIcon } from './icons';

interface SectionHeadingProps {
  title: string;
  href?: string;
  showIcon?: boolean;
  actionSlot?: React.ReactNode;
}

export function SectionHeading({
  title,
  href,
  showIcon = true,
  actionSlot,
}: SectionHeadingProps) {
  return (
    <div className="mb-4 flex items-center justify-between border-b border-[var(--border-hairline)] pb-2.5">
      <div className="relative flex items-center gap-2">
        {showIcon ? (
          <NewspaperIcon className="h-4 w-4 text-[var(--accent)]" />
        ) : null}
        <h2 className="font-display text-[17px] font-bold tracking-tight text-[var(--ink-primary)]">
          {href ? (
            href.endsWith('.xml') ? (
              <a
                href={href}
                className="transition-colors hover:text-[var(--accent)]"
              >
                {title}
              </a>
            ) : (
              <Link
                href={href}
                className="transition-colors hover:text-[var(--accent)]"
              >
                {title}
              </Link>
            )
          ) : (
            title
          )}
        </h2>
        <span
          aria-hidden="true"
          className="absolute -bottom-[11px] left-0 h-[2px] w-14 bg-[var(--accent)]"
        />
      </div>
      <div className="flex items-center gap-2">
        {actionSlot}
        {href ? (
          href.endsWith('.xml') ? (
            <a
              href={href}
              className="inline-flex items-center gap-0.5 text-xs font-semibold uppercase tracking-wide text-[var(--ink-muted)] transition-colors hover:text-[var(--accent)]"
            >
              View All
              <ChevronRightIcon className="h-3.5 w-3.5" />
            </a>
          ) : (
            <Link
              href={href}
              className="inline-flex items-center gap-0.5 text-xs font-semibold uppercase tracking-wide text-[var(--ink-muted)] transition-colors hover:text-[var(--accent)]"
            >
              View All
              <ChevronRightIcon className="h-3.5 w-3.5" />
            </Link>
          )
        ) : null}
      </div>
    </div>
  );
}
