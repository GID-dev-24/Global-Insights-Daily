import { NextRequest, NextResponse } from 'next/server';
import { normalizeUrl } from '@/lib/index-checker/url';
import { verifyRecaptcha } from '@/lib/index-checker/recaptcha';
import { checkUrlAgainstBrightData } from '@/lib/index-checker/brightdata';
import {
  checkToolUsageLimit,
  createToolCooldownResponse,
  recordToolUsage,
} from '@/lib/tools/usageLimit';

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'invalid_request' }, { status: 400 });
  }

  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'invalid_request' }, { status: 400 });
  }

  const { url, captchaToken } = body as { url?: unknown; captchaToken?: unknown };
  if (typeof url !== 'string') {
    return NextResponse.json({ error: 'url is required' }, { status: 400 });
  }
  if (typeof captchaToken !== 'string' || !captchaToken) {
    return NextResponse.json(
      { error: 'CAPTCHA verification is required.' },
      { status: 400 },
    );
  }

  const normalized = normalizeUrl(url);
  if (!normalized) {
    return NextResponse.json({ error: 'Invalid URL' }, { status: 400 });
  }

  const cooldown = checkToolUsageLimit(req, 'google-index-checker');
  if (!cooldown.allowed) {
    return createToolCooldownResponse('google-index-checker', cooldown);
  }

  const secret = process.env.RECAPTCHA_SECRET_KEY ?? '';
  if (!secret) {
    return NextResponse.json({ error: 'reCAPTCHA secret key is not configured.' }, { status: 500 });
  }
  const captchaOk = await verifyRecaptcha(secret, captchaToken);
  if (!captchaOk) {
    return NextResponse.json({ error: 'reCAPTCHA verification failed' }, { status: 403 });
  }

  try {
    const result = await checkUrlAgainstBrightData(normalized.url);
    const res = NextResponse.json(result);
    const recorded = recordToolUsage(req, res, 'google-index-checker');
    return NextResponse.json(
      { ...result, nextAvailableAt: recorded.nextAvailableAt },
      { headers: res.headers },
    );
  } catch (err) {
    console.error('index-check: Bright Data call failed', err);
    return NextResponse.json(
      { error: 'Check failed, please try again.' },
      { status: 502 },
    );
  }
}
