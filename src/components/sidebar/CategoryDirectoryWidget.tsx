'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ChevronRightIcon } from '@/components/ui/icons';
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
  const [expandedSlug, setExpandedSlug] = useState<string | null>(activeSlug ?? null);

  const toggleCategory = (slug: string) => {
    setExpandedSlug((prev) => (prev === slug ? null : slug));
  };

  return (
    <aside
      aria-label="Categories directory"
      className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5"
    >
      <SectionHeading title="Categories" showIcon={false} />
      <ul className="divide-y divide-[var(--border-hairline)]">
        {categories.map((cat) => {
          const isCurrentRoute = cat.slug === activeSlug;
          const isExpanded = expandedSlug === cat.slug;
          const submenuId = `cat-dropdown-${cat.slug}`;

          return (
            <li key={cat.slug}>
              <button
                type="button"
                onClick={() => toggleCategory(cat.slug)}
                aria-expanded={isExpanded}
                aria-controls={submenuId}
                className={`group flex w-full cursor-pointer items-center justify-between py-2.5 text-left text-[13px] transition-colors duration-200 ${
                  isCurrentRoute || isExpanded
                    ? 'font-bold text-[var(--accent)]'
                    : 'font-medium text-[var(--ink-secondary)] hover:text-[var(--accent)]'
                }`}
              >
                <span className="flex items-center gap-1.5">
                  <ChevronRightIcon
                    className={`h-3.5 w-3.5 shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      isExpanded
                        ? 'rotate-90 text-[var(--accent)]'
                        : 'text-[var(--ink-muted)] group-hover:text-[var(--accent)]'
                    }`}
                  />
                  <span>{cat.name}</span>
                </span>
                <span className="rounded-[2px] bg-[var(--accent)] px-1.5 py-0.5 text-[11px] font-bold text-white tabular-nums">
                  {cat.articleCount}
                </span>
              </button>

              <div
                id={submenuId}
                aria-hidden={!isExpanded}
                className={`grid transition-[grid-template-rows,opacity,margin] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  isExpanded
                    ? 'mb-2.5 grid-rows-[1fr] opacity-100 visible'
                    : 'mb-0 grid-rows-[0fr] opacity-0 invisible pointer-events-none'
                }`}
              >
                <div className="overflow-hidden">
                  <div className="ml-2 space-y-1 border-l-2 border-[var(--accent)] bg-[var(--bg-subtle)]/60 py-1.5 pl-3 pr-2">
                    <Link
                      href={`/category/${cat.slug}`}
                      tabIndex={isExpanded ? undefined : -1}
                      className={`flex items-center justify-between py-1 text-[12px] font-bold transition-colors ${
                        isCurrentRoute && !activeSubcategorySlug
                          ? 'text-[var(--accent)] underline'
                          : 'text-[var(--ink-primary)] hover:text-[var(--accent)]'
                      }`}
                    >
                      <span>All {cat.name}</span>
                      <span className="text-[11px] text-[var(--ink-muted)] tabular-nums">
                        &raquo;
                      </span>
                    </Link>
                    {cat.subcategories.length > 0 ? (
                      <ul className="space-y-0.5 border-t border-[var(--border-hairline)] pt-1">
                        {cat.subcategories.map((sub) => {
                          const isSubActive = sub.slug === activeSubcategorySlug;
                          return (
                            <li key={sub.id}>
                              <Link
                                href={`/category/${cat.slug}/${sub.slug}`}
                                tabIndex={isExpanded ? undefined : -1}
                                className={`flex items-center justify-between py-1 text-[12px] transition-colors ${
                                  isSubActive
                                    ? 'font-bold text-[var(--accent)]'
                                    : 'text-[var(--ink-secondary)] hover:text-[var(--accent)]'
                                }`}
                              >
                                <span>{sub.name}</span>
                                <span className="tabular-nums text-[11px] text-[var(--ink-muted)]">
                                  {sub.articleCount}
                                </span>
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                    ) : null}
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}
