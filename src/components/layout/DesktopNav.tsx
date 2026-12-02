'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronDownIcon } from '@/components/ui/icons';
import type { NavItem } from '@/config/navigation';

export function DesktopNav({ primaryNavItems }: { primaryNavItems: NavItem[] }) {
  const pathname = usePathname();
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenDropdown(null);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenDropdown(null);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const isItemActive = (item: NavItem) => {
    if (item.href === '/') return pathname === '/';
    return pathname === item.href || pathname.startsWith(`${item.href}/`);
  };

  return (
    <nav ref={navRef} aria-label="Primary navigation" className="hidden lg:flex items-center">
      <ul className="flex flex-1 items-center gap-0 xl:gap-0.5">
        {primaryNavItems.map((item) => {
          const active = isItemActive(item);
          const hasChildren = Boolean(item.children && item.children.length > 0);
          const isOpen = openDropdown === item.id;

          return (
            <li
              key={item.id}
              className="relative"
              onMouseEnter={() => {
                if (hasChildren) setOpenDropdown(item.id);
              }}
              onMouseLeave={() => {
                if (hasChildren) setOpenDropdown(null);
              }}
            >
              <div className="flex items-center">
                {item.href.endsWith('.xml') ? (
                  <a
                    href={item.href}
                    onClick={() => setOpenDropdown(null)}
                    className={`relative inline-flex h-[50px] items-center whitespace-nowrap px-1.5 xl:px-2.5 text-[10.5px] xl:text-[11.5px] font-bold uppercase tracking-wider transition-colors ${
                      active
                        ? 'bg-[var(--accent)] text-white'
                        : 'text-neutral-100 hover:bg-[#2c2e34] hover:text-white'
                    }`}
                  >
                    {item.label}
                  </a>
                ) : (
                  <Link
                    href={item.href}
                    onClick={() => setOpenDropdown(null)}
                    className={`relative inline-flex h-[50px] items-center whitespace-nowrap px-1.5 xl:px-2.5 text-[10.5px] xl:text-[11.5px] font-bold uppercase tracking-wider transition-colors ${
                      active
                        ? 'bg-[var(--accent)] text-white'
                        : 'text-neutral-100 hover:bg-[#2c2e34] hover:text-white'
                    }`}
                  >
                    {item.label}
                  </Link>
                )}
                {hasChildren ? (
                  <button
                    type="button"
                    aria-label={`Toggle ${item.label} menu`}
                    aria-expanded={isOpen}
                    aria-haspopup="menu"
                    onClick={() => setOpenDropdown(isOpen ? null : item.id)}
                    className={`flex h-[50px] cursor-pointer items-center pr-1.5 xl:pr-2.5 pl-0 transition-colors ${
                      active
                        ? 'bg-[var(--accent)] text-white'
                        : 'text-neutral-300 hover:bg-[#2c2e34] hover:text-white'
                    }`}
                  >
                    <ChevronDownIcon
                      className={`h-3.5 w-3.5 transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${isOpen ? 'rotate-180' : ''}`}
                    />
                  </button>
                ) : null}
              </div>

              {hasChildren && item.children ? (
                <div
                  role="menu"
                  aria-label={`${item.label} submenu`}
                  aria-hidden={!isOpen}
                  className={`absolute left-0 top-full z-50 origin-top border border-[var(--border-hairline)] bg-[var(--bg-surface)] py-2 shadow-lg transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    item.children.length > 7
                      ? 'grid w-[460px] grid-cols-2 gap-x-2'
                      : 'min-w-[230px]'
                  } ${
                    isOpen
                      ? 'translate-y-0 scale-100 opacity-100 visible pointer-events-auto'
                      : '-translate-y-1.5 scale-[0.98] opacity-0 invisible pointer-events-none'
                  }`}
                >
                  {item.children.map((child) => (
                    <Link
                      key={child.href}
                      href={child.href}
                      role="menuitem"
                      tabIndex={isOpen ? undefined : -1}
                      onClick={() => setOpenDropdown(null)}
                      className="block cursor-pointer px-4 py-1.5 text-[12.5px] font-medium text-[var(--ink-primary)] transition-colors hover:bg-[var(--accent-soft)] hover:text-[var(--accent)]"
                    >
                      {child.label}
                    </Link>
                  ))}
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
