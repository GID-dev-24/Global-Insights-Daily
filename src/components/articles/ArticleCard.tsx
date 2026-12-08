import Link from 'next/link';
import { CategoryBadge } from '@/components/ui/CategoryBadge';
import { EditorialImage } from '@/components/ui/EditorialImage';
import { ClockIcon, UserIcon } from '@/components/ui/icons';
import { formatShortDate } from '@/lib/utils/editorial';
import type { ArticleSummary } from '@/types/editorial';

interface BaseCardProps {
  article: ArticleSummary;
  priority?: boolean;
  eager?: boolean;
}

export function OverlayArticleCard({
  article,
  priority = false,
  eager = false,
  heightClass = 'h-[260px] sm:h-[300px]',
  titleClass = 'text-lg sm:text-xl leading-snug',
  showExcerpt = false,
  sizes = '(max-width: 768px) 100vw, 50vw',
}: BaseCardProps & {
  heightClass?: string;
  titleClass?: string;
  showExcerpt?: boolean;
  sizes?: string;
}) {
  return (
    <article className={`group relative overflow-hidden rounded-[2px] bg-[#181a1d] ${heightClass}`}>
      <Link href={`/${article.slug}`} className="relative block h-full w-full">
        <EditorialImage
          asset={article.coverImage}
          sizes={sizes}
          priority={priority}
          eager={eager}
          variant={priority ? 'hero' : 'card'}
          className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-black/10"
        />
      </Link>
      <div className="pointer-events-none absolute inset-x-0 top-0 p-3.5 sm:p-4">
        <div className="pointer-events-auto inline-block">
          <CategoryBadge name={article.category.name} slug={article.category.slug} />
        </div>
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 p-3.5 sm:p-5 text-white">
        <div className="mb-1.5 flex flex-wrap items-center gap-3 text-[11px] font-medium text-white/85">
          <span className="inline-flex items-center gap-1">
            <ClockIcon className="h-3 w-3" />
            {formatShortDate(article.publishedAt)}
          </span>
          <span>{article.readingTimeMinutes} min read</span>
        </div>
        <h3 className={`font-display font-bold text-white ${titleClass}`}>
          <Link href={`/${article.slug}`} className="pointer-events-auto hover:underline">
            {article.title}
          </Link>
        </h3>
        {showExcerpt ? (
          <p className="mt-1.5 line-clamp-2 text-xs sm:text-[13px] text-white/85">
            {article.excerpt}
          </p>
        ) : null}
      </div>
    </article>
  );
}

export function FeatureArticleCard({
  article,
  priority = false,
  eager = false,
  showReadMore = false,
  showExcerpt = true,
  sizes = '(max-width: 768px) 100vw, 40vw',
  badgeName,
  badgeSlug,
}: BaseCardProps & {
  showReadMore?: boolean;
  showExcerpt?: boolean;
  sizes?: string;
  badgeName?: string;
  badgeSlug?: string;
}) {
  return (
    <article className="group flex flex-col">
      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[2px] bg-[var(--bg-subtle)]">
        <Link href={`/${article.slug}`} className="relative block h-full w-full">
          <EditorialImage
            asset={article.coverImage}
            sizes={sizes}
            priority={priority}
            eager={eager}
            variant="card"
            className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </Link>
        <div className="absolute bottom-2.5 right-2.5">
          <CategoryBadge
            name={badgeName ?? article.category.name}
            slug={badgeSlug ?? article.category.slug}
          />
        </div>
      </div>
      <div className="mt-3 flex flex-1 flex-col">
        <div className="mb-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--ink-muted)]">
          <Link
            href={`/author/${article.author.slug}`}
            className="inline-flex items-center gap-1 font-medium text-[var(--ink-secondary)] hover:text-[var(--accent)]"
          >
            <UserIcon className="h-3 w-3" />
            {article.author.name}
          </Link>
          <span className="inline-flex items-center gap-1">
            <ClockIcon className="h-3 w-3" />
            {formatShortDate(article.publishedAt)}
          </span>
        </div>
        <h3 className="font-display text-[17px] font-bold leading-snug text-[var(--ink-primary)]">
          <Link
            href={`/${article.slug}`}
            className="transition-colors hover:text-[var(--accent)]"
          >
            {article.title}
          </Link>
        </h3>
        {showExcerpt ? (
          <p className="mt-2 line-clamp-3 text-[13px] leading-relaxed text-[var(--ink-secondary)]">
            {article.excerpt}
          </p>
        ) : null}
        {showReadMore ? (
          <div className="mt-3 pt-1">
            <Link
              href={`/${article.slug}`}
              className="inline-flex items-center rounded-[2px] bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[var(--accent-hover)]"
            >
              Read More &raquo;
            </Link>
          </div>
        ) : null}
      </div>
    </article>
  );
}

export function SplitFeatureCard({
  article,
  priority = false,
}: BaseCardProps) {
  return (
    <article className="group grid grid-cols-1 gap-4 sm:grid-cols-12 sm:items-start">
      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[2px] bg-[var(--bg-subtle)] sm:col-span-6">
        <Link href={`/${article.slug}`} className="relative block h-full w-full">
          <EditorialImage
            asset={article.coverImage}
            sizes="(max-width: 768px) 100vw, 380px"
            priority={priority}
            variant="card"
            className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </Link>
        <div className="absolute bottom-2.5 right-2.5">
          <CategoryBadge name={article.category.name} slug={article.category.slug} />
        </div>
      </div>
      <div className="flex flex-col sm:col-span-6">
        <div className="mb-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--ink-muted)]">
          <Link
            href={`/author/${article.author.slug}`}
            className="inline-flex items-center gap-1 font-medium text-[var(--ink-secondary)] hover:text-[var(--accent)]"
          >
            <UserIcon className="h-3 w-3" />
            {article.author.name}
          </Link>
          <span className="inline-flex items-center gap-1">
            <ClockIcon className="h-3 w-3" />
            {formatShortDate(article.publishedAt)}
          </span>
        </div>
        <h3 className="font-display text-lg sm:text-[19px] font-bold leading-snug text-[var(--ink-primary)]">
          <Link
            href={`/${article.slug}`}
            className="transition-colors hover:text-[var(--accent)]"
          >
            {article.title}
          </Link>
        </h3>
        <p className="mt-2 line-clamp-3 text-[13px] leading-relaxed text-[var(--ink-secondary)]">
          {article.excerpt}
        </p>
        <div className="mt-3">
          <Link
            href={`/${article.slug}`}
            className="inline-flex items-center rounded-[2px] bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[var(--accent-hover)]"
          >
            Read More &raquo;
          </Link>
        </div>
      </div>
    </article>
  );
}

export function CompactHorizontalCard({
  article,
  dark = false,
  eager = false,
}: BaseCardProps & { dark?: boolean }) {
  return (
    <article className="group flex items-start gap-3">
      <Link
        href={`/${article.slug}`}
        className="relative h-[66px] w-[94px] shrink-0 overflow-hidden rounded-[2px] bg-[var(--bg-subtle)]"
      >
        <EditorialImage
          asset={article.coverImage}
          sizes="96px"
          eager={eager}
          variant="thumbnail"
          className="object-cover transition-transform duration-300 group-hover:scale-[1.04]"
        />
      </Link>
      <div className="min-w-0 flex-1">
        <div
          className={`mb-1 flex items-center gap-1 text-[11px] ${
            dark ? 'text-neutral-400' : 'text-[var(--ink-muted)]'
          }`}
        >
          <ClockIcon className="h-3 w-3 shrink-0" />
          <span>{formatShortDate(article.publishedAt)}</span>
        </div>
        <h3
          className={`font-display text-[13.5px] font-semibold leading-snug line-clamp-2 ${
            dark
              ? 'text-neutral-100 group-hover:text-white'
              : 'text-[var(--ink-primary)] group-hover:text-[var(--accent)]'
          }`}
        >
          <Link href={`/${article.slug}`} className="transition-colors">
            {article.title}
          </Link>
        </h3>
      </div>
    </article>
  );
}

export function RankedListCard({
  article,
  rank,
  showThumb = true,
  dark = false,
  eager = false,
}: BaseCardProps & {
  rank: number;
  showThumb?: boolean;
  dark?: boolean;
}) {
  return (
    <article className="group flex items-start gap-3">
      <span
        className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-xs font-bold text-white tabular-nums"
        aria-hidden="true"
      >
        {rank}
      </span>
      {showThumb ? (
        <Link
          href={`/${article.slug}`}
          className="relative h-[58px] w-[82px] shrink-0 overflow-hidden rounded-[2px] bg-[var(--bg-subtle)]"
        >
          <EditorialImage
            asset={article.coverImage}
            sizes="84px"
            eager={eager}
            variant="thumbnail"
            className="object-cover transition-transform duration-300 group-hover:scale-[1.04]"
          />
        </Link>
      ) : null}
      <div className="min-w-0 flex-1">
        <h3
          className={`font-display text-[13.5px] font-semibold leading-snug line-clamp-2 ${
            dark
              ? 'text-neutral-100 group-hover:text-white'
              : 'text-[var(--ink-primary)] group-hover:text-[var(--accent)]'
          }`}
        >
          <Link href={`/${article.slug}`} className="transition-colors">
            {article.title}
          </Link>
        </h3>
        <div
          className={`mt-1 flex items-center gap-1 text-[11px] ${
            dark ? 'text-neutral-400' : 'text-[var(--ink-muted)]'
          }`}
        >
          <ClockIcon className="h-3 w-3 shrink-0" />
          <span>{formatShortDate(article.publishedAt)}</span>
        </div>
      </div>
    </article>
  );
}
