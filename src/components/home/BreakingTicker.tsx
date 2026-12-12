'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { BoltIcon, ChevronLeftIcon, ChevronRightIcon, PauseIcon, PlayIcon, SocialNetworkIcon } from '@/components/ui/icons';
import { socialLinks, utilityLinks } from '@/config/navigation';
import { formatIsoCalendarDate, formatLocalMastheadDate } from '@/lib/utils/editorial';

export interface BreakingItem {
  id: string;
  slug: string;
  title: string;
  categoryName: string;
}

interface BreakingTickerProps {
  items: BreakingItem[];
  dateLabel: string;
}

export function BreakingTicker({ items, dateLabel }: BreakingTickerProps) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [liveDateLabel, setLiveDateLabel] = useState(dateLabel);
  const [liveIsoDate, setLiveIsoDate] = useState('');

  useEffect(() => {
    let midnightTimer: number | undefined;

    const syncDate = () => {
      const now = new Date();
      setLiveDateLabel(formatLocalMastheadDate(now));
      setLiveIsoDate(formatIsoCalendarDate(now));

      const nextMidnight = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() + 1,
        0,
        0,
        1,
      );
      const delayMs = Math.max(1_000, nextMidnight.getTime() - now.getTime());
      midnightTimer = window.setTimeout(syncDate, delayMs);
    };

    syncDate();
    return () => {
      if (midnightTimer !== undefined) window.clearTimeout(midnightTimer);
    };
  }, []);

  const count = items.length;
  const activeItem = items[index % Math.max(1, count)];

  useEffect(() => {
    if (count <= 1 || paused) return;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % count);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [count, paused]);

  if (!activeItem) return null;

  const handlePrev = () => setIndex((prev) => (prev - 1 + count) % count);
  const handleNext = () => setIndex((prev) => (prev + 1) % count);

  return (
    <div className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] text-xs text-[var(--ink-secondary)]">
      <div className="editorial-container flex min-h-[38px] items-center justify-between gap-3 py-1">
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <time
            dateTime={liveIsoDate || undefined}
            className="hidden shrink-0 font-medium text-[var(--ink-muted)] md:inline-block"
          >
            {liveDateLabel}
          </time>
          <span
            className="inline-flex shrink-0 items-center gap-1 rounded-[2px] bg-[var(--accent)] px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-white"
          >
            <BoltIcon className="h-3 w-3" />
            <span className="hidden sm:inline">Breaking News</span>
          </span>
          <div className="min-w-0 flex-1">
            <Link
              href={`/${activeItem.slug}`}
              className="block truncate font-medium text-[var(--ink-primary)] transition-colors hover:text-[var(--accent)]"
            >
              {activeItem.title}
            </Link>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <div className="flex items-center gap-1" role="group" aria-label="Breaking news ticker controls">
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous breaking headline"
              className="flex h-6 w-6 items-center justify-center rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--ink-secondary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              <ChevronLeftIcon className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              aria-label={paused ? 'Resume breaking news ticker' : 'Pause breaking news ticker'}
              aria-pressed={paused}
              className="flex h-6 w-6 items-center justify-center rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--ink-secondary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              {paused ? <PlayIcon className="h-3 w-3" /> : <PauseIcon className="h-3 w-3" />}
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Next breaking headline"
              className="flex h-6 w-6 items-center justify-center rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--ink-secondary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              <ChevronRightIcon className="h-3.5 w-3.5" />
            </button>
          </div>

          <nav aria-label="Utility links" className="hidden items-center gap-3 border-l border-[var(--border-hairline)] pl-3 lg:flex">
            {utilityLinks.map((link) =>
              link.href.endsWith('.xml') ? (
                <a
                  key={link.href}
                  href={link.href}
                  className="font-medium text-[var(--ink-muted)] transition-colors hover:text-[var(--accent)]"
                >
                  {link.label}
                </a>
              ) : (
                <Link
                  key={link.href}
                  href={link.href}
                  className="font-medium text-[var(--ink-muted)] transition-colors hover:text-[var(--accent)]"
                >
                  {link.label}
                </Link>
              ),
            )}
          </nav>

          <div className="hidden items-center gap-1.5 border-l border-[var(--border-hairline)] pl-3 xl:flex" aria-label="Social profiles">
            {socialLinks.map((social) => (
              <a
                key={social.id}
                href={social.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Follow Global Insights Daily on ${social.label}`}
                title={social.label}
                className="flex h-6 w-6 items-center justify-center rounded-[2px] text-[var(--ink-muted)] transition-colors hover:bg-[var(--accent-soft)] hover:text-[var(--accent)]"
              >
                <SocialNetworkIcon id={social.id} className="h-3.5 w-3.5" />
              </a>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
