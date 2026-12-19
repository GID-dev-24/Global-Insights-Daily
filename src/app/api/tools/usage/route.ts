import { NextRequest, NextResponse } from 'next/server';
import {
  checkToolUsageLimit,
  isValidToolQuotaSlug,
  TOOL_COOLDOWN_DAYS,
} from '@/lib/tools/usageLimit';

export async function GET(req: NextRequest) {
  const rawSlug = req.nextUrl.searchParams.get('tool')?.trim();
  if (!isValidToolQuotaSlug(rawSlug)) {
    return NextResponse.json({ error: 'Invalid tool identifier.' }, { status: 400 });
  }

  const status = checkToolUsageLimit(req, rawSlug);
  return NextResponse.json(
    {
      tool: rawSlug,
      allowed: status.allowed,
      cooldownDays: TOOL_COOLDOWN_DAYS,
      nextAvailableAt: status.nextAvailableAt,
      remainingMs: status.remainingMs,
      message: status.message,
    },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
