'use client';

import { useEffect } from 'react';
import Link from 'next/link';

export default function GlobalErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[GID Runtime Error]', error.message);
  }, [error]);

  return (
    <main id="main-content" className="flex-1 py-12">
      <div className="editorial-container max-w-2xl">
        <section className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-8">
          <p className="text-xs font-bold uppercase tracking-wider text-[var(--accent)]">
            Service Temporarily Unavailable
          </p>
          <h1 className="mt-2 font-display text-2xl font-extrabold text-[var(--ink-primary)] sm:text-3xl">
            Unable to Load Editorial Content
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)]">
            Our content service could not complete this request right now. Please try again in a
            moment or return to the homepage.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => reset()}
              className="rounded-[2px] bg-[var(--accent)] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-[var(--accent-hover)]"
            >
              Try Again
            </button>
            <Link
              href="/"
              className="rounded-[2px] border border-[var(--border-strong)] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)] transition-colors hover:bg-[var(--bg-subtle)]"
            >
              Return Home
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
