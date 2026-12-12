import { NextRequest, NextResponse } from 'next/server';
import { normalizeWebsiteUrl } from '@/lib/tools/seoService';
import { runGoogleIndexCheck } from '@/lib/tools/googleSearchCheck';
import type { GoogleIndexCheckItem } from '@/lib/tools/googleSearchCheck';

const MAX_URLS = 25;

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'invalid_request' }, { status: 400 });
  }

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return NextResponse.json({ error: 'invalid_request' }, { status: 400 });
  }

  const urls = (body as { urls?: unknown }).urls;
  if (!Array.isArray(urls) || urls.length === 0 || urls.length > MAX_URLS) {
    return NextResponse.json(
      { error: `urls must be an array of 1 to ${MAX_URLS} URLs` },
      { status: 400 },
    );
  }

  const items: GoogleIndexCheckItem[] = [];
  for (const entry of urls) {
    if (typeof entry !== 'string') {
      return NextResponse.json({ error: 'Each URL must be a string' }, { status: 400 });
    }
    const parsed = normalizeWebsiteUrl(entry);
    if (!parsed) {
      return NextResponse.json({ error: `Invalid URL: ${entry}` }, { status: 400 });
    }
    items.push({ url: parsed.url, domain: parsed.domain });
  }

  const report = await runGoogleIndexCheck(items);
  return NextResponse.json(report);
}
