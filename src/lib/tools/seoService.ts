import type {
  DaPaResultRow,
  GoogleIndexReport,
  GoogleIndexResultRow,
  SitemapChangeFrequency,
  WebsiteTrafficReport,
  XmlSitemapInput,
  XmlSitemapResult,
  XmlSitemapUrlEntry,
} from '@/types/tools';

function hashString(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function seededRange(seed: number, salt: number, min: number, max: number): number {
  const mixed = hashString(`${seed}:${salt}`);
  const ratio = mixed / 0xffffffff;
  return Math.floor(min + ratio * (max - min + 1));
}

export function normalizeWebsiteUrl(raw: string): { url: string; domain: string } | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (!parsed.hostname || !parsed.hostname.includes('.')) {
      return null;
    }
    const cleanDomain = parsed.hostname.replace(/^www\./i, '').toLowerCase();
    const cleanHref = `${parsed.protocol}//${parsed.hostname.toLowerCase()}${parsed.pathname === '/' ? '' : parsed.pathname}${parsed.search}`;
    return { url: cleanHref, domain: cleanDomain };
  } catch {
    return null;
  }
}

export function parseMultiUrlInput(
  rawText: string,
  maxItems = 20,
): {
  valid: Array<{ url: string; domain: string }>;
  invalidLines: string[];
  truncated: boolean;
} {
  const lines = rawText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const unique = new Map<string, { url: string; domain: string }>();
  const invalidLines: string[] = [];

  for (const line of lines) {
    const parsed = normalizeWebsiteUrl(line);
    if (!parsed) {
      invalidLines.push(line);
      continue;
    }
    if (!unique.has(parsed.url)) {
      unique.set(parsed.url, parsed);
    }
  }

  const allValid = Array.from(unique.values());
  const truncated = allValid.length > maxItems;
  return {
    valid: allValid.slice(0, maxItems),
    invalidLines,
    truncated,
  };
}

export function runDemoDaPaCheck(
  items: Array<{ url: string; domain: string }>,
): DaPaResultRow[] {
  return items.map((item, idx) => {
    const domainSeed = hashString(item.domain);
    const urlSeed = hashString(item.url);
    const domainAuthority = seededRange(domainSeed, 11, 24, 88);
    const paOffset = seededRange(urlSeed, 23, -10, 8);
    const pageAuthority = Math.max(15, Math.min(92, domainAuthority + paOffset));
    const spamScore = seededRange(domainSeed, 37, 1, 14);
    const referringDomains = seededRange(domainSeed, 53, 140, 18500);

    return {
      id: `dapa-${idx}-${domainSeed}`,
      domain: item.domain,
      normalizedUrl: item.url,
      domainAuthority,
      pageAuthority,
      spamScore,
      referringDomains,
    };
  });
}

export function runDemoGoogleIndexCheck(
  items: Array<{ url: string; domain: string }>,
): GoogleIndexReport {
  const rows: GoogleIndexResultRow[] = items.map((item, idx) => {
    const seed = hashString(item.url);
    const isDraftOrTest =
      item.url.includes('draft') || item.url.includes('staging') || item.url.includes('preview');
    const indexed = !isDraftOrTest && seed % 5 !== 0;

    return {
      id: `idx-${idx}-${seed}`,
      url: item.url,
      domain: item.domain,
      status: indexed ? 'Indexed' : 'Not Indexed',
      lastCheckedLabel: 'Nov 28, 2026 (Demo)',
    };
  });

  const indexedCount = rows.filter((r) => r.status === 'Indexed').length;
  return {
    rows,
    summary: {
      total: rows.length,
      indexed: indexedCount,
      notIndexed: rows.length - indexedCount,
    },
  };
}

export function runDemoTrafficCheck(item: {
  url: string;
  domain: string;
}): WebsiteTrafficReport {
  const seed = hashString(item.domain);
  const monthlyVisitors = seededRange(seed, 101, 24000, 680000);

  const organicShare = seededRange(seed, 102, 42, 62);
  const directShare = seededRange(seed, 103, 18, 28);
  const socialShare = seededRange(seed, 104, 6, 13);
  const referralShare = seededRange(seed, 105, 5, 11);
  const paidShare = Math.max(3, 100 - (organicShare + directShare + socialShare + referralShare));

  const organicTraffic = Math.round((monthlyVisitors * organicShare) / 100);
  const paidTraffic = Math.round((monthlyVisitors * paidShare) / 100);

  const bounceRatePercent = seededRange(seed, 106, 34, 58);
  const durationMinutes = seededRange(seed, 107, 2, 4);
  const durationSeconds = seededRange(seed, 108, 10, 55);
  const avgSessionDuration = `${durationMinutes}m ${String(durationSeconds).padStart(2, '0')}s`;
  const pagesPerVisit = Number((1.9 + (seededRange(seed, 109, 4, 24) / 10)).toFixed(1));

  const trafficSources = [
    { source: 'Organic Search', percentage: organicShare, visitors: organicTraffic },
    {
      source: 'Direct',
      percentage: directShare,
      visitors: Math.round((monthlyVisitors * directShare) / 100),
    },
    {
      source: 'Social',
      percentage: socialShare,
      visitors: Math.round((monthlyVisitors * socialShare) / 100),
    },
    {
      source: 'Referral',
      percentage: referralShare,
      visitors: Math.round((monthlyVisitors * referralShare) / 100),
    },
    { source: 'Paid Search', percentage: paidShare, visitors: paidTraffic },
  ];

  const usShare = seededRange(seed, 110, 32, 48);
  const ukShare = seededRange(seed, 111, 11, 19);
  const caShare = seededRange(seed, 112, 8, 14);
  const deShare = seededRange(seed, 113, 6, 12);
  const auShare = Math.max(4, 100 - (usShare + ukShare + caShare + deShare));

  const topCountries = [
    { country: 'United States', share: usShare, visitors: Math.round((monthlyVisitors * usShare) / 100) },
    { country: 'United Kingdom', share: ukShare, visitors: Math.round((monthlyVisitors * ukShare) / 100) },
    { country: 'Canada', share: caShare, visitors: Math.round((monthlyVisitors * caShare) / 100) },
    { country: 'Germany', share: deShare, visitors: Math.round((monthlyVisitors * deShare) / 100) },
    { country: 'Australia', share: auShare, visitors: Math.round((monthlyVisitors * auShare) / 100) },
  ];

  const months = ['Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov'];
  const monthlyTrend = months.map((month, i) => {
    const wave = 0.82 + ((seededRange(seed, 200 + i, 0, 22) + i * 3) / 100);
    const total = Math.round(monthlyVisitors * Math.min(1.12, wave));
    const organic = Math.round((total * organicShare) / 100);
    const paid = Math.round((total * paidShare) / 100);
    return { month, visitors: total, organic, paid };
  });

  return {
    domain: item.domain,
    normalizedUrl: item.url,
    monthlyVisitors,
    organicTraffic,
    paidTraffic,
    bounceRatePercent,
    avgSessionDuration,
    pagesPerVisit,
    trafficSources,
    topCountries,
    monthlyTrend,
  };
}

const SAMPLE_PATHS = [
  '/',
  '/about-us',
  '/contact-us',
  '/write-for-us',
  '/category/business',
  '/category/tech',
  '/category/artificial-intelligence',
  '/category/crypto',
  '/category/news',
  '/category/entertainment',
  '/category/celebrity',
  '/category/fashion',
  '/category/lifestyle',
  '/category/health',
  '/category/sports',
  '/category/travel',
  '/category/real-estate',
  '/category/education',
  '/category/biography',
  '/category/gaming',
  '/category/blog',
  '/guides/supply-chain-resilience',
  '/guides/chiplet-packaging-overview',
  '/guides/enterprise-ai-governance',
  '/guides/preventive-primary-care',
  '/guides/urban-adaptive-reuse',
  '/guides/zero-trust-security-checklist',
  '/guides/scenic-alpine-rail-routes',
  '/guides/open-observability-standards',
  '/guides/corporate-treasury-operations',
  '/guides/tailored-wool-care',
  '/guides/municipal-water-sensors',
  '/guides/biomechanics-recovery-guide',
  '/guides/independent-cinema-programming',
  '/guides/game-preservation-archives',
  '/guides/technical-apprenticeships',
  '/privacy-policy',
  '/terms',
  '/sitemap',
];

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function generateDemoXmlSitemap(
  input: XmlSitemapInput,
): XmlSitemapResult | null {
  const parsed = normalizeWebsiteUrl(input.websiteUrl);
  if (!parsed) return null;

  const origin = new URL(parsed.url).origin;
  const max = Math.max(1, Math.min(100, input.maxPages));
  const entries: XmlSitemapUrlEntry[] = [];

  for (let i = 0; i < max; i += 1) {
    const pathSegment =
      i < SAMPLE_PATHS.length
        ? SAMPLE_PATHS[i]
        : `/archive/editorial-feature-${i + 1}`;
    const loc = pathSegment === '/' ? `${origin}/` : `${origin}${pathSegment}`;
    const day = String(28 - (i % 24)).padStart(2, '0');
    const lastmod = `2026-11-${day}`;
    const changefreq: SitemapChangeFrequency =
      i === 0 ? 'daily' : input.changeFrequency;
    const priority = i === 0 ? '1.0' : input.priority;

    entries.push({ loc, lastmod, changefreq, priority });
  }

  const xmlLines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries.map((entry) =>
      [
        '  <url>',
        `    <loc>${escapeXml(entry.loc)}</loc>`,
        `    <lastmod>${entry.lastmod}</lastmod>`,
        `    <changefreq>${entry.changefreq}</changefreq>`,
        `    <priority>${entry.priority}</priority>`,
        '  </url>',
      ].join('\n'),
    ),
    '</urlset>',
  ];

  return {
    domain: parsed.domain,
    normalizedUrl: origin,
    totalUrls: entries.length,
    entries,
    xmlContent: xmlLines.join('\n'),
  };
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildDaPaCsv(rows: DaPaResultRow[]): string {
  const header = [
    'Domain',
    'URL',
    'Domain Authority (Demo)',
    'Page Authority (Demo)',
    'Spam Score % (Demo)',
    'Referring Domains (Demo)',
  ];
  const body = rows.map((r) =>
    [
      r.domain,
      r.normalizedUrl,
      r.domainAuthority,
      r.pageAuthority,
      `${r.spamScore}%`,
      r.referringDomains,
    ]
      .map(escapeCsvCell)
      .join(','),
  );
  return [header.join(','), ...body].join('\n');
}

export function buildGoogleIndexCsv(rows: GoogleIndexResultRow[]): string {
  const header = ['URL', 'Domain', 'Simulated Status', 'Checked Note'];
  const body = rows.map((r) =>
    [r.url, r.domain, r.status, r.lastCheckedLabel].map(escapeCsvCell).join(','),
  );
  return [header.join(','), ...body].join('\n');
}
