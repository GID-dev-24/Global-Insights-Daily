import Link from 'next/link';
import { SectionHeading } from '@/components/ui/SectionHeading';
import type { CategoryWithCount } from '@/types/editorial';

interface CategoryDirectoryWidgetProps {
  categories: CategoryWithCount[];
  activeSlug?: string;
  activeSubcategorySlug?: string;
}

export function CategoryDirectoryWidget({
  categories,
  activeSlug,
  activeSubcategorySlug,
}: CategoryDirectoryWidgetProps) {
  return (
    <aside className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5">
      <SectionHeading title="Categories" showIcon={false} />
      <ul className="divide-y divide-[var(--border-hairline)]">
        {categories.map((cat) => {
          const isActive = cat.slug === activeSlug;
          return (
            <li key={cat.slug}>
              <Link
                href={`/category/${cat.slug}`}
                className={`flex items-center justify-between py-2 text-[13px] transition-colors ${
                  isActive
                    ? 'font-bold text-[var(--accent)]'
                    : 'font-medium text-[var(--ink-secondary)] hover:text-[var(--accent)]'
                }`}
              >
                <span className="flex items-center gap-1.5">
                  <span aria-hidden="true" className="text-[var(--ink-muted)]">
                    &rsaquo;
                  </span>
                  {cat.name}
                </span>
                <span className="rounded-[2px] bg-[var(--accent)] px-1.5 py-0.5 text-[11px] font-bold text-white tabular-nums">
                  {cat.articleCount}
                </span>
              </Link>
              {isActive && cat.subcategories.length > 0 ? (
                <ul className="mb-2 ml-4 space-y-1 border-l border-[var(--border-hairline)] pl-3">
                  {cat.subcategories.map((sub) => {
                    const isSubActive = sub.slug === activeSubcategorySlug;
                    return (
                      <li key={sub.id}>
                        <Link
                          href={`/category/${cat.slug}/${sub.slug}`}
                          className={`flex items-center justify-between py-0.5 text-[12px] transition-colors ${
                            isSubActive
                              ? 'font-bold text-[var(--accent)]'
                              : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                          }`}
                        >
                          <span>{sub.name}</span>
                          <span className="tabular-nums text-[11px]">{sub.articleCount}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              ) : null}
            </li>
          );
        })}
      </ul>
    </aside>
  );
}
