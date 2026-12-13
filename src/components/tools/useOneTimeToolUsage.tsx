'use client';

import { useCallback, useEffect, useState } from 'react';

export function hasUsedToolStorage(storageKey: string): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return (
      window.localStorage.getItem(storageKey) === 'true' ||
      window.sessionStorage.getItem(storageKey) === 'true'
    );
  } catch {
    return false;
  }
}

export function markToolUsedStorage(storageKey: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(storageKey, 'true');
  } catch {}
  try {
    window.sessionStorage.setItem(storageKey, 'true');
  } catch {}
}

export function useOneTimeToolUsage(storageKey: string) {
  const [alreadyUsed, setAlreadyUsed] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setAlreadyUsed(hasUsedToolStorage(storageKey));
  }, [storageKey]);

  const checkUsedNow = useCallback((): boolean => {
    const used = alreadyUsed || hasUsedToolStorage(storageKey);
    if (used && !alreadyUsed) {
      setAlreadyUsed(true);
    }
    return used;
  }, [alreadyUsed, storageKey]);

  const markAsUsed = useCallback(() => {
    markToolUsedStorage(storageKey);
    setAlreadyUsed(true);
  }, [storageKey]);

  return { alreadyUsed, checkUsedNow, markAsUsed };
}

export function OneTimeUsageNotice({
  show,
  message,
}: {
  show: boolean;
  message: string;
}) {
  if (!show) return null;
  return (
    <p role="status" className="text-xs font-medium text-[var(--ink-secondary)]">
      {message}
    </p>
  );
}
