export const TOOL_COOLDOWN_DAYS = 10;
export const TOOL_COOLDOWN_MS = TOOL_COOLDOWN_DAYS * 24 * 60 * 60 * 1000;

interface StoredUsageRecord {
  usedAt: number;
  expiresAt: number;
}

function parseStoredValue(raw: string | null, nowMs: number): StoredUsageRecord | null {
  if (!raw) return null;
  if (raw === 'true') {
    return { usedAt: nowMs, expiresAt: nowMs + TOOL_COOLDOWN_MS };
  }
  try {
    const parsed = JSON.parse(raw) as Partial<StoredUsageRecord>;
    if (
      parsed &&
      typeof parsed.usedAt === 'number' &&
      typeof parsed.expiresAt === 'number' &&
      Number.isFinite(parsed.expiresAt)
    ) {
      return { usedAt: parsed.usedAt, expiresAt: parsed.expiresAt };
    }
  } catch {
    // Ignore malformed value
  }
  return null;
}

function clearStorageKey(storageKey: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(storageKey);
  } catch {}
  try {
    window.sessionStorage.removeItem(storageKey);
  } catch {}
}

export function getToolUsageCooldown(
  storageKey: string,
  nowMs = Date.now(),
): { used: boolean; nextAvailableAt: number | null } {
  if (typeof window === 'undefined') return { used: false, nextAvailableAt: null };
  let record: StoredUsageRecord | null = null;
  let wasLegacy = false;

  try {
    const localRaw = window.localStorage.getItem(storageKey);
    if (localRaw === 'true') wasLegacy = true;
    record = parseStoredValue(localRaw, nowMs);
  } catch {}

  if (!record) {
    try {
      const sessionRaw = window.sessionStorage.getItem(storageKey);
      if (sessionRaw === 'true') wasLegacy = true;
      record = parseStoredValue(sessionRaw, nowMs);
    } catch {}
  }

  if (!record) return { used: false, nextAvailableAt: null };

  if (nowMs >= record.expiresAt) {
    clearStorageKey(storageKey);
    return { used: false, nextAvailableAt: null };
  }

  if (wasLegacy) {
    markToolUsedStorage(storageKey, record.expiresAt, record.usedAt);
  }

  return { used: true, nextAvailableAt: record.expiresAt };
}

export function hasUsedToolStorage(storageKey: string, nowMs = Date.now()): boolean {
  return getToolUsageCooldown(storageKey, nowMs).used;
}

export function markToolUsedStorage(
  storageKey: string,
  customExpiresAt?: number,
  customUsedAt?: number,
): { usedAt: number; expiresAt: number } {
  const now = Date.now();
  const usedAt = customUsedAt ?? now;
  const expiresAt =
    customExpiresAt && Number.isFinite(customExpiresAt)
      ? customExpiresAt
      : usedAt + TOOL_COOLDOWN_MS;

  if (typeof window !== 'undefined') {
    const serialized = JSON.stringify({ usedAt, expiresAt });
    try {
      window.localStorage.setItem(storageKey, serialized);
    } catch {}
    try {
      window.sessionStorage.setItem(storageKey, serialized);
    } catch {}
  }

  return { usedAt, expiresAt };
}

export function formatToolCooldownNotice(
  toolActionLabel: string,
  nextAvailableAt: number | null,
): string {
  if (!nextAvailableAt || !Number.isFinite(nextAvailableAt)) {
    return `You have already used your free ${toolActionLabel}. You can use this tool again after ${TOOL_COOLDOWN_DAYS} days.`;
  }
  const availableDate = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(nextAvailableAt));
  return `You have already used your free ${toolActionLabel}. You can use this tool again after ${TOOL_COOLDOWN_DAYS} days (available on ${availableDate}).`;
}
