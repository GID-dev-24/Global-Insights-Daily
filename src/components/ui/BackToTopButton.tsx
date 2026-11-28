'use client';

import { useEffect, useState } from 'react';
import { ChevronUpIcon } from './icons';

export function BackToTopButton() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setVisible(window.scrollY > 420);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (!visible) return null;

  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0 })}
      aria-label="Back to top"
      className="fixed bottom-5 right-5 z-40 flex h-10 w-10 items-center justify-center rounded-[2px] bg-[var(--accent)] text-white shadow-md transition-colors hover:bg-[var(--accent-hover)]"
    >
      <ChevronUpIcon className="h-5 w-5" />
    </button>
  );
}
