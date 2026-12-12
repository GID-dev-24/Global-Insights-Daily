import "server-only";

const RECAPTCHA_VERIFY_URL = 'https://www.google.com/recaptcha/api/siteverify';
const VERIFY_TIMEOUT_MS = 10_000;

function getAllowedHostnames(): Set<string> {
  const raw = process.env.RECAPTCHA_ALLOWED_HOSTNAMES ?? '';
  return new Set(
    raw
      .split(',')
      .map((hostname) => hostname.trim())
      .filter(Boolean),
  );
}

export async function verifyRecaptcha(
  secret: string,
  response: string,
  remoteip?: string,
): Promise<boolean> {
  const params = new URLSearchParams();
  params.set('secret', secret);
  params.set('response', response);
  if (remoteip) {
    params.set('remoteip', remoteip);
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), VERIFY_TIMEOUT_MS);

  try {
    const response = await fetch(RECAPTCHA_VERIFY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params.toString(),
      signal: controller.signal,
    });

    if (!response.ok) return false;

    const data = (await response.json()) as {
      success?: boolean;
      hostname?: string;
    };

    if (data?.success !== true) return false;
    if (typeof data.hostname !== 'string') return false;
    return getAllowedHostnames().has(data.hostname);
  } catch {
    return false;
  } finally {
    clearTimeout(timeout);
  }
}
