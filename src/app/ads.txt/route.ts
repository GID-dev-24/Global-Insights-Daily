import { NextResponse } from 'next/server';
import { getSiteSettings } from '@/lib/content/repository';

function formatPublisherRecord(rawId: string): string | null {
  const trimmed = rawId.trim();
  if (!trimmed) return null;
  // AdSense account IDs may be supplied as ca-pub-XXXX or pub-XXXX; ads.txt requires pub-XXXX
  const normalized = trimmed.startsWith('ca-') ? trimmed.slice(3) : trimmed;
  if (!/^pub-\d{10,20}$/.test(normalized)) {
    return null;
  }
  return `google.com, ${normalized}, DIRECT, f08c47fec0942fa0`;
}

export async function GET() {
  const settings = await getSiteSettings();
  const record = settings.adsensePublisherId
    ? formatPublisherRecord(settings.adsensePublisherId)
    : null;

  const body = record
    ? `${record}\n`
    : [
        '# Global Insights Daily — ads.txt',
        '# Publisher record pending: configure NEXT_PUBLIC_ADSENSE_PUBLISHER_ID in environment settings.',
        '# Format once configured: google.com, pub-ACTUAL_PUBLISHER_ID, DIRECT, f08c47fec0942fa0',
      ].join('\n') + '\n';

  return new NextResponse(body, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
