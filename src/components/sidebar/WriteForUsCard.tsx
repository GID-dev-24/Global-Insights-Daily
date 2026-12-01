import Link from 'next/link';
import { CheckIcon, ChevronRightIcon } from '@/components/ui/icons';
import { SectionHeading } from '@/components/ui/SectionHeading';

interface WriteForUsCardProps {
  siteName?: string;
  editorialEmail?: string | null;
  categoryCount?: number;
  href?: string;
}

export function WriteForUsCard({
  siteName = 'Global Insights Daily',
  editorialEmail,
  categoryCount = 11,
  href = '/write-for-us',
}: WriteForUsCardProps) {
  const trimmedEmail = editorialEmail?.trim() || '';

  return (
    <aside
      aria-label="Write for Us editorial invitation"
      className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5"
    >
      <SectionHeading title="Write for Us" href={href} showIcon={false} />
      <p className="inline-block rounded-[2px] bg-[var(--accent-soft)] px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-wider text-[var(--accent)]">
        Guest Contributions
      </p>
      <h3 className="mt-2.5 font-display text-[17px] font-bold leading-snug text-[var(--ink-primary)]">
        Share Original Analysis &amp; Practical Guides With Our Readers
      </h3>
      <p className="mt-2 text-[13px] leading-relaxed text-[var(--ink-secondary)]">
        {siteName} welcomes practitioners, analysts, educators, and experienced writers to
        contribute original articles across our {categoryCount} editorial sections.
      </p>

      <ul className="mt-4 space-y-2 border-y border-[var(--border-hairline)] py-3.5 text-[12.5px] text-[var(--ink-secondary)]">
        <li className="flex items-start gap-2">
          <CheckIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
          <span>800 characters — 100% original, reader-first journalism</span>
        </li>
        <li className="flex items-start gap-2">
          <CheckIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
          <span>Actionable tutorials, industry insights, and source-verified analysis</span>
        </li>
        <li className="flex items-start gap-2">
          <CheckIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
          <span>Editorial review, SEO formatting, and full author profile credit</span>
        </li>
      </ul>

      <div className="mt-4 space-y-2.5">
        <Link
          href={href}
          className="flex w-full items-center justify-center gap-1.5 rounded-[2px] bg-[var(--accent)] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-[var(--accent-hover)]"
        >
          <span>Write for Us &amp; Pitch</span>
          <ChevronRightIcon className="h-3.5 w-3.5" />
        </Link>
        {trimmedEmail ? (
          <p className="text-center text-[11.5px] text-[var(--ink-muted)]">
            Editorial desk:{' '}
            <a
              href={`mailto:${trimmedEmail}?subject=${encodeURIComponent(`Guest Post Pitch - ${siteName}`)}`}
              className="font-semibold text-[var(--ink-secondary)] underline hover:text-[var(--accent)]"
            >
              {trimmedEmail}
            </a>
          </p>
        ) : null}
      </div>
    </aside>
  );
}
