'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  TOOL_COOLDOWN_DAYS,
  TOOL_COOLDOWN_MS,
  formatToolCooldownNotice,
  getToolUsageCooldown,
  hasUsedToolStorage,
  markToolUsedStorage,
} from '@/lib/tools/clientCooldown';
import type { ToolQuotaSlug } from '@/lib/tools/usageLimit';

export {
  TOOL_COOLDOWN_DAYS,
  TOOL_COOLDOWN_MS,
  formatToolCooldownNotice,
  getToolUsageCooldown,
  hasUsedToolStorage,
  markToolUsedStorage,
};

export function useOneTimeToolUsage(
  storageKey: string,
  options?: { toolSlug?: ToolQuotaSlug },
) {
  const [alreadyUsed, setAlreadyUsed] = useState(false);
  const [nextAvailableAt, setNextAvailableAt] = useState<number | null>(null);
  const toolSlug = options?.toolSlug;

  useEffect(() => {
    const localState = getToolUsageCooldown(storageKey);
    if (localState.used) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setAlreadyUsed(true);
      setNextAvailableAt(localState.nextAvailableAt);
      return;
    }

    if (!toolSlug) return;

    let cancelled = false;
    fetch(`/api/tools/usage?tool=${encodeURIComponent(toolSlug)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { allowed?: boolean; nextAvailableAt?: number | null } | null) => {
        if (cancelled || !data || data.allowed !== false || !data.nextAvailableAt) return;
        markToolUsedStorage(storageKey, data.nextAvailableAt, data.nextAvailableAt - TOOL_COOLDOWN_MS);
        setAlreadyUsed(true);
        setNextAvailableAt(data.nextAvailableAt);
      })
      .catch(() => {
        // Ignore transient offline errors on initial sync
      });

    return () => {
      cancelled = true;
    };
  }, [storageKey, toolSlug]);

  const checkUsedNow = useCallback((): boolean => {
    const state = getToolUsageCooldown(storageKey);
    if (state.used) {
      setAlreadyUsed(true);
      setNextAvailableAt(state.nextAvailableAt);
      return true;
    }
    if (alreadyUsed) {
      setAlreadyUsed(false);
      setNextAvailableAt(null);
    }
    return false;
  }, [alreadyUsed, storageKey]);

  const markAsUsed = useCallback(
    (customNextAvailableAt?: number) => {
      const saved = markToolUsedStorage(
        storageKey,
        customNextAvailableAt,
        customNextAvailableAt ? customNextAvailableAt - TOOL_COOLDOWN_MS : undefined,
      );
      setAlreadyUsed(true);
      setNextAvailableAt(saved.expiresAt);
    },
    [storageKey],
  );

  return { alreadyUsed, nextAvailableAt, checkUsedNow, markAsUsed };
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
