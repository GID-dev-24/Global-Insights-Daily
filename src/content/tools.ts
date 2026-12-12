import type { ToolDefinition } from '@/types/tools';

export const seoToolsCatalog: ToolDefinition[] = [
  {
    slug: 'da-pa-checker',
    href: '/tools/da-pa-checker',
    name: 'DA PA Checker',
    shortName: 'DA PA Checker',
    shortDescription:
      'Review estimated Domain Authority, Page Authority, Spam Score, and referring domain counts for single URLs or batches of up to 20 links.',
    seoTitle: 'DA PA Checker — Domain & Page Authority Estimator',
    seoDescription:
      'Estimate Domain Authority (DA), Page Authority (PA), Spam Score, and referring domains for up to 20 URLs at once with CSV export.',
    iconKey: 'authority',
    sampleInputs: [
      'https://example.com',
      'https://editorial-dispatch.org/archive',
      'https://northstar-analytics.net',
    ],
    howToUse: [
      'Paste a single website URL or up to 20 URLs (one per line) into the input box.',
      'Click "Check Authority" to validate each entry and generate authority estimates.',
      'Compare Domain Authority, Page Authority, Spam Score percentage, and referring domain counts in the results table.',
      'Select "Export CSV" to save the table locally or "Reset" to clear all inputs.',
    ],
    purpose: [
      'Domain Authority and Page Authority serve as comparative indicators for publishers and technical editors assessing how a domain or individual landing page stacks up in organic search.',
      'Inspecting authority estimates alongside Spam Score percentages and referring domain counts helps teams evaluate link profile balance and prioritize credible editorial references.',
    ],
    faqs: [
      {
        question: 'How does the DA PA Checker calculate results?',
        answer:
          'The tool generates deterministic authority, spam-risk, and referring domain estimates directly in your browser without requiring third-party API credentials.',
      },
      {
        question: 'How many URLs can be evaluated in one batch?',
        answer:
          'You can submit up to 20 unique URLs per run (one per line). Duplicate or malformed entries are filtered automatically before metrics appear.',
      },
      {
        question: 'What columns are included in the CSV export?',
        answer:
          'The downloaded UTF-8 .csv file contains each normalized domain and URL alongside its Domain Authority, Page Authority, Spam Score percentage, and referring domain count.',
      },
    ],
  },
  {
    slug: 'google-index-checker',
    href: '/tools/google-index-checker',
    name: 'Google Index Checker',
    shortName: 'Google Index Checker',
    shortDescription:
      'Run Google search-based index status diagnostics across up to 25 article or landing-page URLs with summary counts and CSV export.',
    seoTitle: 'Google Index Checker — Bulk URL Search Diagnostics',
    seoDescription:
      'Check whether submitted URLs appear in Google search results (Found in Google, Not Found in Search Results, or Unable to Verify) across up to 25 URLs in one pass and export a structured CSV summary.',
    iconKey: 'index',
    sampleInputs: [
      'https://example.com/',
      'https://example.com/about-us',
      'https://example.com/category/business',
      'https://example.com/draft-preview-archive',
    ],
    howToUse: [
      'Enter one or more full page URLs (one per line, up to 25 unique URLs) or load the example set.',
      'Click "Check Index Status" to query Google search for each URL sequentially.',
      'Review the summary cards for Total URLs Checked, Found in Google, Not Found in Search Results, and Unable to Verify counts alongside the status table.',
      'Click "Export CSV" to download a copy of the report.',
    ],
    purpose: [
      'Verifying whether published articles, section archives, and policy pages are discoverable in Google search results is an essential step in technical site maintenance.',
      'Reviewing multiple URLs together makes it easier to spot draft or staging paths, accidental noindex tags, canonical mismatches, and crawl bottlenecks.',
    ],
    faqs: [
      {
        question: 'Does this diagnostic connect to Google Search Console?',
        answer:
          'No. It uses public Google search results to estimate discoverability. Results are estimates, not official Google Search Console inspection results.',
      },
      {
        question: 'Why are live pages sometimes reported as Not Found in Search Results?',
        answer:
          'A normal Google search response that does not list the URL means the URL did not appear in the search results for that query at check time. This is not proof that the page is not indexed.',
      },
      {
        question: 'What happens when Google blocks or rate-limits a request?',
        answer:
          'The URL is reported as Unable to Verify rather than guessed, so blocked or inconclusive checks never produce a false Found or Not Found result.',
      },
      {
        question: 'Can I test URLs from more than one website at the same time?',
        answer:
          'Yes. Each line is normalized independently, and the results table reports both the full URL and its host domain.',
      },
    ],
  },
  {
    slug: 'website-traffic-checker',
    href: '/tools/website-traffic-checker',
    name: 'Website Traffic Checker',
    shortName: 'Website Traffic Checker',
    shortDescription:
      'Inspect estimated monthly visitors, organic and paid traffic split, acquisition sources, top countries, and a 6-month trend chart.',
    seoTitle: 'Website Traffic Checker — Channel & Visitor Estimates',
    seoDescription:
      'Review estimated monthly traffic, organic vs. paid share, referral channels, country distribution, and 6-month trends for any domain.',
    iconKey: 'traffic',
    sampleInputs: ['https://example.com'],
    howToUse: [
      'Enter a website URL or domain name into the Website URL field.',
      'Click "Check Traffic" to build the domain traffic profile.',
      'Examine the summary cards, 6-month trend chart, Traffic Sources breakdown, and Top Countries table.',
      'Click "Reset" or submit another domain to compare estimates.',
    ],
    purpose: [
      'Looking at how audience visits divide across organic search, direct navigation, referrals, social channels, and paid placements helps editors align coverage with reader discovery habits.',
      'Tracking 6-month movement alongside country-level share highlights seasonal readership shifts and regional concentration.',
    ],
    faqs: [
      {
        question: 'How are visitor and channel figures generated?',
        answer:
          'Metrics are computed deterministically in-browser from the normalized domain name so repeated lookups for the same domain produce consistent figures.',
      },
      {
        question: 'What distinguishes Organic Traffic from Paid Traffic in the overview?',
        answer:
          'Organic Traffic represents unpaid visits arriving via search engine listings, while Paid Traffic reflects visits attributed to sponsored campaigns.',
      },
      {
        question: 'Can external analytics providers be connected later?',
        answer:
          'Yes. All calculations sit inside an isolated service module so live server-side or third-party analytics feeds can be integrated without changing the interface.',
      },
    ],
  },
  {
    slug: 'xml-sitemap-generator',
    href: '/tools/xml-sitemap-generator',
    name: 'XML Sitemap Generator',
    shortName: 'XML Sitemap Generator',
    shortDescription:
      'Build, preview, copy, and download a valid XML sitemap locally with custom change frequency, default priority, and page limits.',
    seoTitle: 'XML Sitemap Generator — Structured Sitemap Builder',
    seoDescription:
      'Generate a UTF-8 sitemap.xml locally with custom changefreq, priority weights, and 10–100 URL limits, ready to copy or download.',
    iconKey: 'sitemap',
    sampleInputs: ['https://example.com'],
    howToUse: [
      'Enter your website URL (with https:// or as a bare domain).',
      'Choose a Change Frequency, Default Priority, and Maximum Pages limit (10, 25, 50, or 100).',
      'Click "Generate Sitemap" to render the formatted XML output.',
      'Use "Copy XML" to copy the markup or "Download XML" to save a sitemap.xml file.',
    ],
    purpose: [
      'An XML sitemap gives search crawlers a structured index of canonical URLs, update cadence, and relative priority across a publication.',
      'Generating and reviewing clean <urlset> markup locally lets publishers confirm tag formatting before deploying or submitting sitemaps in production.',
    ],
    faqs: [
      {
        question: 'Does the generator crawl live pages on my server?',
        answer:
          'No. It constructs a standards-compliant XML sitemap locally from your entered domain and structured editorial path patterns.',
      },
      {
        question: 'What does the Maximum Pages option control?',
        answer:
          'It limits how many URL entries (10, 25, 50, or 100) are included in the preview and downloaded sitemap.xml file.',
      },
      {
        question: 'Does the output follow the standard XML sitemap schema?',
        answer:
          'Yes. Every file uses UTF-8 encoding and the sitemaps.org 0.9 namespace with escaped <loc>, <lastmod>, <changefreq>, and <priority> elements.',
      },
    ],
  },
];

export const toolsOverviewContent = {
  title: 'Editorial & SEO Tools',
  subtitle:
    'Four browser-based utilities built for editors, publishers, and site owners to review domain authority estimates, index diagnostics, traffic channel profiles, and XML sitemaps.',
};
