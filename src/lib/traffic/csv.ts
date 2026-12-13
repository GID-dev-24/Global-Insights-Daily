import type { TrafficCheckItem } from '@/types/tools';

function escapeCsvValue(value: string | number | null): string {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildTrafficCsv(rows: TrafficCheckItem[]): string {
  const header = [
    'Domain',
    'Data Available',
    'Title',
    'Category',
    'Estimated Monthly Visits',
    'Global Rank',
    'Country Rank',
    'Country Code',
    'Category Rank',
    'Bounce Rate %',
    'Pages per Visit',
    'Avg. Visit Duration (s)',
    'Organic Search %',
    'Paid Search %',
    'Direct %',
    'Referral %',
    'Social %',
    'Email %',
    'AI Referrals %',
    'Snapshot Date',
  ];

  const lines = rows.map((r) =>
    [
      r.domain,
      r.dataAvailable ? 'Yes' : 'Unavailable',
      r.title ?? '',
      r.category ?? '',
      r.dataAvailable && r.visits !== null ? r.visits : '',
      r.dataAvailable && r.globalRank !== null ? r.globalRank : '',
      r.dataAvailable && r.countryRank?.Rank !== null && r.countryRank?.Rank !== undefined
        ? r.countryRank.Rank
        : '',
      r.dataAvailable && r.countryRank?.CountryCode ? r.countryRank.CountryCode : '',
      r.dataAvailable && r.categoryRank !== null ? r.categoryRank : '',
      r.dataAvailable && r.bounceRatePercent !== null ? r.bounceRatePercent : '',
      r.dataAvailable && r.pagesPerVisit !== null ? r.pagesPerVisit : '',
      r.dataAvailable && r.timeOnSiteSeconds !== null ? Math.round(r.timeOnSiteSeconds) : '',
      r.dataAvailable && r.trafficSources.organicSearch !== null
        ? r.trafficSources.organicSearch
        : '',
      r.dataAvailable && r.trafficSources.paidSearch !== null ? r.trafficSources.paidSearch : '',
      r.dataAvailable && r.trafficSources.direct !== null ? r.trafficSources.direct : '',
      r.dataAvailable && r.trafficSources.referral !== null ? r.trafficSources.referral : '',
      r.dataAvailable && r.trafficSources.social !== null ? r.trafficSources.social : '',
      r.dataAvailable && r.trafficSources.email !== null ? r.trafficSources.email : '',
      r.dataAvailable && r.trafficSources.aiReferrals !== null ? r.trafficSources.aiReferrals : '',
      r.snapshotDate ?? '',
    ]
      .map(escapeCsvValue)
      .join(','),
  );

  return [header.map(escapeCsvValue).join(','), ...lines].join('\n');
}
