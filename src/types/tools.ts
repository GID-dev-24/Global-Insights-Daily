export type ToolSlug =
  | 'da-pa-checker'
  | 'google-index-checker'
  | 'website-traffic-checker'
  | 'xml-sitemap-generator';

export type ToolIconKey = 'authority' | 'index' | 'traffic' | 'sitemap';

export interface ToolFaqItem {
  question: string;
  answer: string;
}

export interface ToolDefinition {
  slug: ToolSlug;
  href: string;
  name: string;
  shortName: string;
  shortDescription: string;
  seoTitle: string;
  seoDescription: string;
  seo?: import('@/types/editorial').ArticleSeoMetadata;
  iconKey: ToolIconKey;
  sampleInputs: string[];
  howToUse: string[];
  purpose: string[];
  faqs: ToolFaqItem[];
}

export interface DaPaResultRow {
  id: string;
  domain: string;
  normalizedUrl: string;
  domainAuthority: number;
  pageAuthority: number;
  spamScore: number;
  referringDomains: number;
}

export interface DaPaMetricItem {
  domain: string;
  domain_authority: number | null;
  home_page_authority: number | null;
  linking_root_domains: number | null;
  ranking_keywords: number | null;
  spam_score: number | null;
  link: string | null;
}

export interface DaPaCheckResponse {
  results: DaPaMetricItem[];
  cachedCount: number;
}

export type GoogleIndexStatus = 'Found in Google' | 'Not Found in Search Results' | 'Unable to Verify';

export interface GoogleIndexResultRow {
  id: string;
  url: string;
  domain: string;
  status: GoogleIndexStatus;
}

export interface GoogleIndexReport {
  rows: GoogleIndexResultRow[];
  summary: {
    total: number;
    found: number;
    notFound: number;
    unableVerify: number;
  };
}

export interface BrightDataResultItem {
  rank: number;
  title: string;
  link: string | null;
  displayUrl: string;
  description: string;
}

export interface BrightDataCheckResult {
  checkedUrl: string;
  query: string;
  indexed: boolean;
  count: number;
  results: BrightDataResultItem[];
}

export interface TrafficSourceShare {
  source: string;
  percentage: number;
  visitors: number;
}

export interface TrafficCountryShare {
  country: string;
  share: number;
  visitors: number;
}

export interface TrafficTrendPoint {
  month: string;
  visitors: number;
  organic: number;
  paid: number;
}

export interface TrafficMonthlyPoint {
  date: string;
  visits: number;
}

export interface TrafficCountryRank {
  Country: string | null;
  CountryCode: string | null;
  Rank: number | null;
}

export interface TrafficTopCountryShare {
  country: string;
  countryCode: string | null;
  sharePercent: number;
}

export interface TrafficTopKeyword {
  keyword: string;
  volume: number | null;
  cpc: number | null;
  estimatedValue: number | null;
}

export interface TrafficAiSource {
  name: string;
  visits: number | null;
  sharePercent: number | null;
}

export interface TrafficAiOverview {
  available: boolean;
  visits: number | null;
  sharePercent: number | null;
  sources: TrafficAiSource[];
  prompts: string[];
}

export interface TrafficChannelsPercent {
  organicSearch: number | null;
  paidSearch: number | null;
  direct: number | null;
  referral: number | null;
  social: number | null;
  email: number | null;
  aiReferrals: number | null;
}

export interface TrafficCheckItem {
  domain: string;
  title: string | null;
  description: string | null;
  category: string | null;
  globalRank: number | null;
  countryRank: TrafficCountryRank | null;
  categoryRank: number | null;
  visits: number | null;
  bounceRatePercent: number | null;
  pagesPerVisit: number | null;
  timeOnSiteSeconds: number | null;
  estimatedMonthlyVisits: TrafficMonthlyPoint[];
  trafficSources: TrafficChannelsPercent;
  topCountryShares: TrafficTopCountryShare[];
  topKeywords: TrafficTopKeyword[];
  keywordVolumes: Record<string, number>;
  aiTraffic: TrafficAiOverview | null;
  snapshotDate: string | null;
  dataAvailable: boolean;
  isDataFromGA: boolean;
}

export interface TrafficCheckResponse {
  results: TrafficCheckItem[];
  cachedCount: number;
}

export interface WebsiteTrafficReport {
  domain: string;
  normalizedUrl: string;
  monthlyVisitors: number;
  organicTraffic: number;
  paidTraffic: number;
  bounceRatePercent: number;
  avgSessionDuration: string;
  pagesPerVisit: number;
  trafficSources: TrafficSourceShare[];
  topCountries: TrafficCountryShare[];
  monthlyTrend: TrafficTrendPoint[];
}

export type SitemapChangeFrequency = 'daily' | 'weekly' | 'monthly';

export interface XmlSitemapInput {
  websiteUrl: string;
  changeFrequency: SitemapChangeFrequency;
  priority: string;
  maxPages: number;
}

export interface XmlSitemapUrlEntry {
  loc: string;
  lastmod: string;
  changefreq: SitemapChangeFrequency;
  priority: string;
}

export interface XmlSitemapResult {
  domain: string;
  normalizedUrl: string;
  totalUrls: number;
  entries: XmlSitemapUrlEntry[];
  xmlContent: string;
}
