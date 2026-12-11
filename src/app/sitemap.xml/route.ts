import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.redirect(new URL('/sitemap_index.xml', 'https://globalinsightsdaily.com'), 301);
}
