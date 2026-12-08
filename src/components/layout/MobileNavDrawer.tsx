'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { CloseIcon, MenuIcon, SearchIcon, SocialNetworkIcon } from '@/components/ui/icons';
import { footerLegalLinks, socialLinks, toolNavLinks, type NavItem } from '@/config/navigation';
import { HeaderSearchForm, type SearchSuggestionItem } from '@/components/search/HeaderSearchForm';
import type { CategoryWithCount } from '@/types/editorial';

interface MobileNavDrawerProps {
  primaryNavItems: NavItem[];
  categories: CategoryWithCount[];
  searchSuggestions: SearchSuggestionItem[];
}

export function MobileNavControls({
  primaryNavItems,
  categories,
  searchSuggestions,
}: MobileNavDrawerProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  return (
    <>
      <div className="flex items-center justify-between lg:hidden">
        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          aria-label="Open navigation menu"
          aria-expanded={menuOpen}
          className="flex h-10 w-10 items-center justify-center text-[var(--ink-primary)] hover:text-[var(--accent)]"
        >
          <MenuIcon className="h-6 w-6" />
        </button>

        <Link
          href="/"
          translate="no"
          className="font-display text-[22px] font-extrabold tracking-tight text-[var(--ink-primary)]"
        >
          <span className="text-[var(--accent)]">Global Insights</span>{' '}
          <span>Daily</span>
        </Link>

        <button
          type="button"
          onClick={() => setSearchOpen((prev) => !prev)}
          aria-label={searchOpen ? 'Close search bar' : 'Open search bar'}
          aria-expanded={searchOpen}
          className="flex h-10 w-10 items-center justify-center text-[var(--ink-primary)] hover:text-[var(--accent)]"
        >
          {searchOpen ? <CloseIcon className="h-5 w-5" /> : <SearchIcon className="h-5 w-5" />}
        </button>
      </div>

      {searchOpen ? (
        <div className="mt-3 border-t border-[var(--border-hairline)] pt-3 lg:hidden">
          <HeaderSearchForm
            suggestions={searchSuggestions}
            variant="light"
            onNavigate={() => setSearchOpen(false)}
          />
        </div>
      ) : null}

      {menuOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true" aria-label="Mobile navigation">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMenuOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 flex h-full w-80 max-w-[85vw] flex-col overflow-y-auto overscroll-contain bg-[var(--bg-surface)] shadow-xl">
            <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-4 py-3.5">
              <span className="font-display text-base font-extrabold tracking-tight">
                <span className="text-[var(--accent)]">Global Insights</span> Daily
              </span>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Close navigation menu"
                className="flex h-8 w-8 items-center justify-center text-[var(--ink-secondary)] hover:text-[var(--accent)]"
              >
                <CloseIcon className="h-5 w-5" />
              </button>
            </div>

            <div className="border-b border-[var(--border-hairline)] p-4 space-y-3">
              <HeaderSearchForm
                suggestions={searchSuggestions}
                variant="light"
                onNavigate={() => setMenuOpen(false)}
              />
              <Link
                href="/write-for-us"
                onClick={() => setMenuOpen(false)}
                className="block w-full rounded-[2px] bg-[var(--accent)] px-3 py-2.5 text-center text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-[var(--accent-hover)]"
              >
                Write for Us
              </Link>
            </div>

            <nav aria-label="Mobile primary links" className="px-4 py-3">
              <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                Main Navigation
              </p>
              <ul className="space-y-1">
                {primaryNavItems
                  .filter((item) => item.id !== 'more')
                  .map((item) => (
                    <li key={item.id}>
                      <Link
                        href={item.href}
                        onClick={() => setMenuOpen(false)}
                        className="block rounded-[2px] px-2.5 py-2 text-sm font-semibold text-[var(--ink-primary)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)]"
                      >
                        {item.label}
                      </Link>
                    </li>
                  ))}
              </ul>
            </nav>

            <div className="border-t border-[var(--border-hairline)] px-4 py-3">
              <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                SEO Tools
              </p>
              <ul className="space-y-1">
                <li>
                  <Link
                    href="/tools"
                    onClick={() => setMenuOpen(false)}
                    className="block rounded-[2px] px-2.5 py-1.5 text-xs font-bold text-[var(--accent)] hover:bg-[var(--accent-soft)]"
                  >
                    All SEO Tools
                  </Link>
                </li>
                {toolNavLinks.map((tool) => (
                  <li key={tool.href}>
                    <Link
                      href={tool.href}
                      onClick={() => setMenuOpen(false)}
                      className="block rounded-[2px] px-2.5 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--accent)]"
                    >
                      {tool.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="border-t border-[var(--border-hairline)] px-4 py-3">
              <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                Follow Us
              </p>
              <div className="flex items-center gap-2">
                {socialLinks.map((social) => (
                  <a
                    key={social.id}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Follow Global Insights Daily on ${social.label}`}
                    title={social.label}
                    className="flex h-8 w-8 items-center justify-center rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--ink-secondary)] transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent)] hover:text-white"
                  >
                    <SocialNetworkIcon id={social.id} className="h-4 w-4" />
                  </a>
                ))}
              </div>
            </div>

            <div className="border-t border-[var(--border-hairline)] px-4 py-3">
              <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                All Sections ({categories.length})
              </p>
              <ul className="grid grid-cols-2 gap-1">
                {categories.map((cat) => (
                  <li key={cat.slug}>
                    <Link
                      href={`/category/${cat.slug}`}
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center justify-between rounded-[2px] px-2 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--accent)]"
                    >
                      <span className="truncate">{cat.name}</span>
                      <span className="ml-1 text-[10px] font-bold text-[var(--ink-muted)] tabular-nums">
                        {cat.articleCount}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-auto border-t border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-4 py-3">
              <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[var(--ink-muted)]">
                {footerLegalLinks.map((link) => (
                  <li key={link.href}>
                    {link.href.endsWith('.xml') ? (
                      <a
                        href={link.href}
                        onClick={() => setMenuOpen(false)}
                        className="hover:text-[var(--accent)]"
                      >
                        {link.label}
                      </a>
                    ) : (
                      <Link
                        href={link.href}
                        onClick={() => setMenuOpen(false)}
                        className="hover:text-[var(--accent)]"
                      >
                        {link.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
