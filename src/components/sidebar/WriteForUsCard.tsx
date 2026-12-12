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
      aria-label="Write for Us contributor invitation"
      className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5"
    >
      <SectionHeading title="Write for Us" href={href} showIcon={false} />

      <h3 className="font-display text-[17px] font-bold leading-snug text-[var(--ink-primary)]">
        Share Original Analysis &amp; Practical Guides With Our Readers
      </h3>
      <p className="mt-2 text-[13px] leading-relaxed text-[var(--ink-secondary)]">
        {siteName} welcomes practitioners, analysts, educators, and experienced writers to
        contribute original articles across our {categoryCount} editorial sections.
      </p>

      <ul className="mt-4 divide-y divide-[var(--border-hairline)] border-y border-[var(--border-hairline)] text-[12.5px] text-[var(--ink-secondary)]">
        <li className="flex items-start gap-2.5 py-2.5 transition-colors hover:text-[var(--ink-primary)]">
          <CheckIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
          <span>800+ words — original, source-backed articles and guides</span>
        </li>
        <li className="flex items-start gap-2.5 py-2.5 transition-colors hover:text-[var(--ink-primary)]">
          <CheckIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
          <span>Actionable tutorials, industry insights, and practical analysis</span>
        </li>
        <li className="flex items-start gap-2.5 py-2.5 transition-colors hover:text-[var(--ink-primary)]">
          <CheckIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
          <span>Editorial review, clean formatting, and full author attribution</span>
        </li>
      </ul>

      <div className="mt-4 space-y-2.5">
        <Link
          href={href}
          className="group flex w-full items-center justify-center gap-1.5 rounded-[2px] bg-[var(--accent)] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition-all hover:bg-[var(--accent-hover)]"
        >
          <span>Submit Your Pitch</span>
          <ChevronRightIcon className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
        </Link>

        {trimmedEmail ? (
          <a
            href={`mailto:${trimmedEmail}?subject=${encodeURIComponent(`Guest Post Pitch - ${siteName}`)}`}
            className="flex w-full items-center justify-center rounded-[2px] border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-4 py-2 text-xs font-semibold text-[var(--ink-primary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
          >
            Editorial Team: {trimmedEmail}
          </a>
        ) : (
          <Link
            href="/contact-us"
            className="flex w-full items-center justify-center rounded-[2px] border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-4 py-2 text-xs font-semibold text-[var(--ink-primary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
          >
            Contact Editorial Team
          </Link>
        )}
      </div>
    </aside>
  );
}
