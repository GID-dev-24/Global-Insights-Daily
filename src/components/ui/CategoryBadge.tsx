import Link from 'next/link';

interface CategoryBadgeProps {
  name: string;
  slug: string;
  variant?: 'solid' | 'subtle';
  className?: string;
}

export function CategoryBadge({
  name,
  slug,
  variant = 'solid',
  className = '',
}: CategoryBadgeProps) {
  const base =
    variant === 'solid'
      ? 'bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)]'
      : 'bg-[var(--accent-soft)] text-[var(--accent)] hover:bg-[var(--accent)] hover:text-white';

  return (
    <Link
      href={`/category/${slug}`}
      className={`inline-block rounded-[2px] px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider transition-colors ${base} ${className}`}
    >
      {name}
    </Link>
  );
}
