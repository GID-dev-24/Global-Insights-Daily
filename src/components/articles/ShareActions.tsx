'use client';

import { useState, useSyncExternalStore } from 'react';
import { CheckIcon, CopyLinkIcon } from '@/components/ui/icons';

interface ShareActionsProps {
  title: string;
  slug: string;
}

const emptySubscribe = () => () => {};

export function ShareActions({ title, slug }: ShareActionsProps) {
  const [copied, setCopied] = useState(false);
  const origin = useSyncExternalStore(
    emptySubscribe,
    () => window.location.origin,
    () => '',
  );

  const shareUrl = origin ? `${origin}/${slug}` : `/${slug}`;

  const handleCopy = async () => {
    const url = typeof window !== 'undefined' ? `${window.location.origin}/${slug}` : shareUrl;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  const encodedTitle = encodeURIComponent(title);
  const fullOrRelative = encodeURIComponent(shareUrl);

  const shareLinks = [
    {
      label: 'Share on X',
      short: 'X',
      href: `https://twitter.com/intent/tweet?text=${encodedTitle}&url=${fullOrRelative}`,
      bg: 'bg-[#181a1d] hover:bg-black',
    },
    {
      label: 'Share on LinkedIn',
      short: 'LinkedIn',
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${fullOrRelative}`,
      bg: 'bg-[#0a66c2] hover:bg-[#004182]',
    },
    {
      label: 'Share on Facebook',
      short: 'Facebook',
      href: `https://www.facebook.com/sharer/sharer.php?u=${fullOrRelative}`,
      bg: 'bg-[#1877f2] hover:bg-[#0c5dc7]',
    },
    {
      label: 'Share via Email',
      short: 'Email',
      href: `mailto:?subject=${encodedTitle}&body=${fullOrRelative}`,
      bg: 'bg-[#4b5563] hover:bg-[#374151]',
    },
  ];

  return (
    <div className="my-6 flex flex-wrap items-center justify-between gap-3 border-y border-[var(--border-hairline)] py-3.5">
      <span className="text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
        Share Article
      </span>
      <div className="flex flex-wrap items-center gap-2">
        {shareLinks.map((item) => (
          <a
            key={item.short}
            href={item.href}
            target={item.short === 'Email' ? undefined : '_blank'}
            rel={item.short === 'Email' ? undefined : 'noopener noreferrer'}
            aria-label={item.label}
            className={`inline-flex items-center rounded-[2px] px-3 py-1.5 text-xs font-semibold text-white transition-colors ${item.bg}`}
          >
            {item.short}
          </a>
        ))}

        <button
          type="button"
          onClick={handleCopy}
          aria-label="Copy article link"
          className="inline-flex items-center gap-1.5 rounded-[2px] border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-primary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
        >
          {copied ? (
            <>
              <CheckIcon className="h-3.5 w-3.5 text-emerald-700" />
              <span>Copied!</span>
            </>
          ) : (
            <>
              <CopyLinkIcon className="h-3.5 w-3.5" />
              <span>Copy Link</span>
            </>
          )}
        </button>
      </div>
      <span className="sr-only" aria-live="polite">
        {copied ? 'Article link copied to clipboard.' : ''}
      </span>
    </div>
  );
}
