export interface NormalizedUrl {
  url: string;
  host: string;
}

// Lightweight abuse prevention note: these limits are only approximate
// safeguards, not one-person-one-check enforcement.

const MAX_URL_LENGTH = 2048;

export function normalizeUrl(raw: string): NormalizedUrl | null {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > MAX_URL_LENGTH) return null;
  if (!/^https?:\/\//i.test(trimmed)) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
  if (!parsed.hostname) return null;

  // Normalize: lowercase host, strip leading "www.", remove hash/query,
  // trim trailing slash from the path.
  let host = parsed.hostname.toLowerCase();
  if (host.startsWith('www.')) {
    host = host.slice(4);
  }

  parsed.hash = '';
  parsed.search = '';
  if (parsed.pathname.length > 1 && parsed.pathname.endsWith('/')) {
    parsed.pathname = parsed.pathname.replace(/\/+$/, '') || '/';
  }

  const url = `${parsed.protocol}//${host}${parsed.pathname}`;
  if (!url || url.length > MAX_URL_LENGTH) return null;

  return { url, host };
}

export interface UrlValidationResult {
  normalizedUrl: string | null;
  error: string | null;
}

export function validateIndexCheckerUrl(raw: string): UrlValidationResult {
  const input = raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .find(Boolean) ?? '';

  if (!input) {
    return { normalizedUrl: null, error: 'Please enter a website URL.' };
  }

  let parsed: URL;
  try {
    const hasScheme = /^[a-z][a-z0-9+.-]*:/i.test(input);
    const candidate = hasScheme ? input : `https://${input}`;
    parsed = new URL(candidate);
  } catch {
    return { normalizedUrl: null, error: 'Please enter a website URL.' };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { normalizedUrl: null, error: 'Please enter a valid HTTP or HTTPS URL.' };
  }

  if (!parsed.hostname || !parsed.hostname.includes('.')) {
    return { normalizedUrl: null, error: 'Please enter a valid domain name.' };
  }

  const normalized = normalizeUrl(parsed.toString());
  if (!normalized) {
    return { normalizedUrl: null, error: 'Please enter a website URL.' };
  }

  return { normalizedUrl: normalized.url, error: null };
}
