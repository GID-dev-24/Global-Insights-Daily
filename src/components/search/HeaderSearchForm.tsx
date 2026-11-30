'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { SearchIcon } from '@/components/ui/icons';

export interface SearchSuggestionItem {
  slug: string;
  title: string;
  categoryName: string;
}

interface HeaderSearchFormProps {
  suggestions: SearchSuggestionItem[];
  variant?: 'dark' | 'light';
  onNavigate?: () => void;
}

export function HeaderSearchForm({
  suggestions,
  variant = 'dark',
  onNavigate,
}: HeaderSearchFormProps) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const trimmed = query.trim().toLowerCase();
  const matches =
    trimmed.length >= 2
      ? suggestions
          .filter(
            (item) =>
              item.title.toLowerCase().includes(trimmed) ||
              item.categoryName.toLowerCase().includes(trimmed),
          )
          .slice(0, 5)
      : [];

  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, []);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const q = query.trim();
    setOpen(false);
    onNavigate?.();
    if (q) {
      router.push(`/search?q=${encodeURIComponent(q)}`);
    } else {
      router.push('/search');
    }
  };

  const isDark = variant === 'dark';

  return (
    <div ref={containerRef} className="relative">
      <form onSubmit={handleSubmit} role="search" className="relative flex items-center">
        <label htmlFor={`site-search-${variant}`} className="sr-only">
          Search Global Insights Daily
        </label>
        <input
          id={`site-search-${variant}`}
          name="q"
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setOpen(false);
          }}
          placeholder="Search articles…"
          autoComplete="off"
          className={
            isDark
              ? 'h-9 w-56 rounded-[2px] border border-neutral-700 bg-[#2c2e34] pl-3 pr-9 text-xs text-white placeholder:text-neutral-400 focus:border-[var(--accent)] xl:w-72'
              : 'h-9 w-full rounded-[2px] border border-[var(--border-strong)] bg-white pl-3 pr-10 text-xs sm:text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] lg:w-80'
          }
        />
        <button
          type="submit"
          aria-label="Submit search"
          className={
            isDark
              ? 'absolute right-1.5 flex h-7 w-7 items-center justify-center text-neutral-300 transition-colors hover:text-white'
              : 'absolute right-1.5 flex h-8 w-8 items-center justify-center text-[var(--ink-secondary)] transition-colors hover:text-[var(--accent)]'
          }
        >
          <SearchIcon className="h-4 w-4" />
        </button>
      </form>

      {open && matches.length > 0 ? (
        <div
          role="region"
          aria-label="Search suggestions"
          className="absolute right-0 top-full z-50 mt-1.5 w-72 sm:w-80 border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-lg"
        >
          <div className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
            Suggested Articles
          </div>
          <ul className="divide-y divide-[var(--border-hairline)]">
            {matches.map((item) => (
              <li key={item.slug}>
                <Link
                  href={`/${item.slug}`}
                  onClick={() => {
                    setOpen(false);
                    onNavigate?.();
                  }}
                  className="block px-3 py-2 text-left transition-colors hover:bg-[var(--bg-subtle)]"
                >
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-[var(--accent)]">
                    {item.categoryName}
                  </span>
                  <span className="line-clamp-1 font-display text-xs font-semibold text-[var(--ink-primary)]">
                    {item.title}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <Link
            href={`/search?q=${encodeURIComponent(query.trim())}`}
            onClick={() => {
              setOpen(false);
              onNavigate?.();
            }}
            className="block border-t border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-center text-xs font-semibold text-[var(--accent)] hover:underline"
          >
            View all results for “{query.trim()}”
          </Link>
        </div>
      ) : null}
    </div>
  );
}
