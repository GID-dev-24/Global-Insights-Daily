export const MAX_DA_PA_DOMAINS = 20;

const MAX_INPUT_LENGTH = 2048;
const DOMAIN_LABEL_RE = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i;

export function normalizeDaPaDomain(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > MAX_INPUT_LENGTH) return null;

  const hasScheme = /^[a-z][a-z0-9+.-]*:/i.test(trimmed);
  if (hasScheme && !/^https?:\/\//i.test(trimmed)) {
    return null;
  }

  let parsed: URL;
  try {
    parsed = new URL(hasScheme ? trimmed : `https://${trimmed}`);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
  if (!parsed.hostname) return null;

  let host = parsed.hostname.toLowerCase();
  if (host.startsWith('www.')) {
    host = host.slice(4);
  }

  if (!host.includes('.') || !DOMAIN_LABEL_RE.test(host)) {
    return null;
  }

  return host;
}

export function parseDaPaDomainInput(
  rawText: string,
  maxItems = MAX_DA_PA_DOMAINS,
): {
  valid: string[];
  invalidLines: string[];
  truncated: boolean;
} {
  const tokens = rawText
    .split(/[\r\n,]+/)
    .map((line) => line.trim())
    .filter(Boolean);

  const unique = new Set<string>();
  const invalidLines: string[] = [];

  for (const token of tokens) {
    const domain = normalizeDaPaDomain(token);
    if (!domain) {
      invalidLines.push(token);
      continue;
    }
    unique.add(domain);
  }

  const allValid = Array.from(unique);
  const truncated = allValid.length > maxItems;

  return {
    valid: allValid.slice(0, maxItems),
    invalidLines,
    truncated,
  };
}
