export const MAX_PROXY_IMAGE_BYTES = 15 * 1024 * 1024; // 15 MB hard cap

export const EXTENSION_TO_MIME: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.gif': 'image/gif',
};

export const ALLOWED_IMAGE_MIMES = new Set<string>(Object.values(EXTENSION_TO_MIME));

const SAFE_SEGMENT_RE = /^[a-zA-Z0-9_][a-zA-Z0-9 ._~()@+-]*$/;

export type UploadPathValidationResult =
  | {
      valid: true;
      segments: string[];
      encodedPath: string;
      expectedMime: string;
    }
  | {
      valid: false;
      reason: string;
    };

function hasDisallowedControlOrDelimiter(seg: string): boolean {
  for (let i = 0; i < seg.length; i += 1) {
    const code = seg.charCodeAt(i);
    if (code < 32 || code === 127) return true;
  }
  return /[%/\\?#]/.test(seg);
}

/**
 * Validate path segments under `/wp-content/uploads/` against path traversal,
 * hidden dotfiles, double-encoding, and non-image extensions.
 */
export function validateUploadPathSegments(rawSegments: readonly string[]): UploadPathValidationResult {
  if (!Array.isArray(rawSegments) || rawSegments.length === 0 || rawSegments.length > 10) {
    return { valid: false, reason: 'invalid_segment_count' };
  }

  const normalizedSegments: string[] = [];

  for (const raw of rawSegments) {
    if (typeof raw !== 'string' || raw.length === 0 || raw.length > 255) {
      return { valid: false, reason: 'invalid_segment_length' };
    }

    // Reject residual percent-encoding, slashes, backslashes, query/hash, null/control chars.
    if (hasDisallowedControlOrDelimiter(raw)) {
      return { valid: false, reason: 'disallowed_characters' };
    }

    // Reject dotfiles (.htaccess, .env), traversal (.., .), or trailing dot/space tricks.
    if (
      raw === '.' ||
      raw === '..' ||
      raw.includes('..') ||
      raw.startsWith('.') ||
      raw.startsWith(' ') ||
      raw.endsWith('.') ||
      raw.endsWith(' ')
    ) {
      return { valid: false, reason: 'traversal_or_dotfile' };
    }

    if (!SAFE_SEGMENT_RE.test(raw)) {
      return { valid: false, reason: 'unsafe_filename' };
    }

    normalizedSegments.push(raw);
  }

  const fileName = normalizedSegments[normalizedSegments.length - 1].toLowerCase();
  const dotIdx = fileName.lastIndexOf('.');
  if (dotIdx <= 0) {
    return { valid: false, reason: 'missing_extension' };
  }

  const ext = fileName.slice(dotIdx);
  const expectedMime = EXTENSION_TO_MIME[ext];
  if (!expectedMime) {
    return { valid: false, reason: 'disallowed_extension' };
  }

  return {
    valid: true,
    segments: normalizedSegments,
    encodedPath: normalizedSegments.map((s) => encodeURIComponent(s)).join('/'),
    expectedMime,
  };
}

export function normalizeUpstreamImageMime(contentTypeHeader: string | null): string | null {
  if (!contentTypeHeader) return null;
  const mime = contentTypeHeader.split(';')[0]?.trim().toLowerCase();
  if (!mime || !ALLOWED_IMAGE_MIMES.has(mime)) return null;
  return mime;
}

/**
 * Verify file magic bytes match the claimed allowlisted image MIME type.
 * Blocks MIME spoofing (e.g., HTML/PHP/SVG served with an image Content-Type).
 */
export function hasValidImageSignature(bytes: Uint8Array, mime: string): boolean {
  if (!(bytes instanceof Uint8Array) || bytes.length < 12) {
    // Allow tiny valid GIFs (6-byte header + minimal trailer >= 6) or JPEGs, otherwise require header length
    if (mime === 'image/gif' && bytes.length >= 6) {
      const hdr = String.fromCharCode(...bytes.slice(0, 6));
      return hdr === 'GIF87a' || hdr === 'GIF89a';
    }
    if (mime === 'image/jpeg' && bytes.length >= 3) {
      return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    }
    return false;
  }

  switch (mime) {
    case 'image/jpeg':
      return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;

    case 'image/png':
      return (
        bytes[0] === 0x89 &&
        bytes[1] === 0x50 &&
        bytes[2] === 0x4e &&
        bytes[3] === 0x47 &&
        bytes[4] === 0x0d &&
        bytes[5] === 0x0a &&
        bytes[6] === 0x1a &&
        bytes[7] === 0x0a
      );

    case 'image/gif': {
      const hdr = String.fromCharCode(
        bytes[0],
        bytes[1],
        bytes[2],
        bytes[3],
        bytes[4],
        bytes[5],
      );
      return hdr === 'GIF87a' || hdr === 'GIF89a';
    }

    case 'image/webp':
      return (
        bytes[0] === 0x52 && // R
        bytes[1] === 0x49 && // I
        bytes[2] === 0x46 && // F
        bytes[3] === 0x46 && // F
        bytes[8] === 0x57 && // W
        bytes[9] === 0x45 && // E
        bytes[10] === 0x42 && // B
        bytes[11] === 0x50 // P
      );

    case 'image/avif': {
      const ftyp = String.fromCharCode(bytes[4], bytes[5], bytes[6], bytes[7]);
      if (ftyp !== 'ftyp') return false;
      const brand = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]);
      return brand === 'avif' || brand === 'avis' || brand === 'mif1' || brand === 'miaf';
    }

    default:
      return false;
  }
}

export function isCmsMediaHostname(hostname: string, wpBaseUrl = process.env.WP_BASE_URL): boolean {
  const host = hostname.toLowerCase();
  if (!host) return false;
  const trimmedBase = wpBaseUrl?.trim();
  if (trimmedBase) {
    try {
      const wpHost = new URL(trimmedBase).hostname.toLowerCase();
      if (host === wpHost) return true;
    } catch {
      // Ignore malformed env var here
    }
  }
  return host.startsWith('cms.') || host.endsWith('.hostingersite.com');
}

/**
 * Rewrite CMS `/wp-content/uploads/...` image URLs to the public frontend origin
 * when their path segments pass strict static-image validation.
 */
export function rewriteSitemapImageUrl(
  rawUrl: string | undefined,
  frontendBase: string,
  wpBaseUrl = process.env.WP_BASE_URL,
): string | undefined {
  if (!rawUrl) return undefined;

  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return rawUrl;
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return undefined;
  }

  if (parsed.username || parsed.password) {
    return undefined;
  }

  if (!isCmsMediaHostname(parsed.hostname, wpBaseUrl)) {
    return rawUrl;
  }

  const UPLOAD_PREFIX = '/wp-content/uploads/';
  if (!parsed.pathname.startsWith(UPLOAD_PREFIX)) {
    return rawUrl;
  }

  const rawRemainder = parsed.pathname.slice(UPLOAD_PREFIX.length);
  if (!rawRemainder) return rawUrl;

  let decodedSegments: string[];
  try {
    decodedSegments = rawRemainder.split('/').map((seg) => decodeURIComponent(seg));
  } catch {
    return rawUrl;
  }

  const validation = validateUploadPathSegments(decodedSegments);
  if (!validation.valid) {
    return rawUrl;
  }

  const cleanBase = frontendBase.replace(/\/+$/, '');
  return `${cleanBase}${UPLOAD_PREFIX}${validation.encodedPath}`;
}
