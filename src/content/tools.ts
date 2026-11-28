import type { ToolDefinition } from '@/types/tools';

export const seoToolsCatalog: ToolDefinition[] = [
  {
    slug: 'da-pa-checker',
    href: '/tools/da-pa-checker',
    name: 'Free DA PA Checker',
    shortName: 'DA PA Checker',
    shortDescription:
      'Evaluate simulated Domain Authority, Page Authority, Spam Score, and referring domain counts for single or multiple website URLs.',
    seoTitle: 'Free DA PA Checker — Domain & Page Authority Demo Tool',
    seoDescription:
      'Inspect simulated Domain Authority (DA), Page Authority (PA), Spam Score, and referring domains across single or bulk URLs.',
    iconKey: 'authority',
    sampleInputs: [
      'https://example.com',
      'https://editorial-dispatch.org/archive',
      'https://northstar-analytics.net',
    ],
    howToUse: [
      'Enter one website URL or paste multiple URLs (one per line, up to 20 per check) into the input box.',
      'Click "Check Authority" to run a simulated authority evaluation across all valid domains.',
      'Inspect Domain Authority, Page Authority, Spam Score, and referring domain counts in the results table.',
      'Use "Export CSV" to download a spreadsheet copy of the demo metrics or "Reset" to clear the workspace.',
    ],
    purpose: [
      'Domain Authority and Page Authority scores are comparative benchmarks used by digital publishers and search strategists to estimate how competitively a site or specific landing page may perform in organic search results.',
      'Reviewing referring domain breadth alongside estimated spam risk helps editorial teams prioritize credible outreach targets and monitor link profile hygiene without relying on guesswork. All values produced here are deterministic demonstration figures.',
    ],
    faqs: [
      {
        question: 'Are the DA, PA, and Spam Score figures live external metrics?',
        answer:
          'No. This demonstration tool generates deterministic mock figures locally in your browser without calling paid SEO APIs or crawling live websites.',
      },
      {
        question: 'How many URLs can I check at once?',
        answer:
          'You can paste a single URL or a batch of up to 20 URLs (one per line). Duplicate or invalid lines are validated automatically before results render.',
      },
      {
        question: 'What format does the CSV export use?',
        answer:
          'Exported files use standard UTF-8 comma-separated values (.csv) containing the domain, normalized URL, DA, PA, Spam Score percentage, and referring domains.',
      },
    ],
  },
  {
    slug: 'google-index-checker',
    href: '/tools/google-index-checker',
    name: 'Google Index Checker',
    shortName: 'Google Index Checker',
    shortDescription:
      'Simulate bulk Google index status checks across multiple URLs with summary totals and one-click CSV reporting.',
    seoTitle: 'Google Index Checker — Bulk URL Index Status Demo Tool',
    seoDescription:
      'Test multiple article or landing-page URLs with simulated Indexed vs. Not Indexed diagnostics, summary counts, and CSV export.',
    iconKey: 'index',
    sampleInputs: [
      'https://example.com/',
      'https://example.com/about-us',
      'https://example.com/category/business',
      'https://example.com/draft-preview-archive',
    ],
    howToUse: [
      'Paste one or more full page URLs (one per line) into the multi-URL field, or load the sample URLs.',
      'Click "Check Index Status" to simulate index verification across every submitted URL.',
      'Review the summary bar showing Total, Indexed, and Not Indexed counts alongside the per-URL table.',
      'Click "Export CSV" to save the demonstration index report locally.',
    ],
    purpose: [
      'Confirming that newly published articles, category archives, and cornerstone guides appear in search engine indices is a routine part of technical editorial maintenance.',
      'Bulk URL index checks help editors spot pages accidentally blocked by noindex directives, canonical mismatches, or crawl-budget bottlenecks. This frontend interface simulates that workflow deterministically without querying external search engines.',
    ],
    faqs: [
      {
        question: 'Does this tool query Google Search directly?',
        answer:
          'No. To avoid scraping or external API keys, this demo calculates deterministic simulated Indexed or Not Indexed statuses locally from each submitted URL.',
      },
      {
        question: 'Why might a real page show as Not Indexed in production?',
        answer:
          'Common real-world causes include robots.txt blocks, meta noindex tags, canonical tags pointing elsewhere, thin content, or recent publication awaiting crawl.',
      },
      {
        question: 'Can I check URLs from different domains in the same batch?',
        answer:
          'Yes. Each line is parsed and normalized independently, and the results table displays both the full URL and its host domain.',
      },
    ],
  },
  {
    slug: 'website-traffic-checker',
    href: '/tools/website-traffic-checker',
    name: 'Website Traffic Checker',
    shortName: 'Website Traffic Checker',
    shortDescription:
      'Inspect simulated monthly visitor estimates, organic vs. paid split, traffic sources, top countries, and 6-month traffic trends.',
    seoTitle: 'Website Traffic Checker — Visitor & Channel Analytics Demo Tool',
    seoDescription:
      'Explore deterministic demo estimates for monthly visitors, organic and paid traffic, referral channels, country distribution, and monthly trends.',
    iconKey: 'traffic',
    sampleInputs: ['https://example.com'],
    howToUse: [
      'Enter any valid website URL or domain name into the Website URL input field.',
      'Click "Check Traffic" to generate the deterministic traffic overview.',
      'Review monthly visitor totals, organic vs. paid traffic cards, channel distribution bars, top countries, and the 6-month trend chart.',
      'Click "Reset" or test another domain to compare deterministic sample profiles.',
    ],
    purpose: [
      'Understanding where readers arrive from—organic search, direct bookmarks, social referrals, or paid campaigns—helps digital publications allocate reporting and distribution effort effectively.',
      'Geographic and multi-month trend views highlight seasonal shifts and audience concentration across key regions. All traffic figures displayed here are deterministic demonstration estimates designed for UI evaluation.',
    ],
    faqs: [
      {
        question: 'Where do the monthly visitor and country numbers come from?',
        answer:
          'All numbers are generated deterministically from a hash of the entered domain name so identical inputs consistently display repeatable demo data.',
      },
      {
        question: 'What is the difference between Organic and Paid traffic?',
        answer:
          'Organic traffic represents unpaid visits from search engine results, whereas Paid traffic reflects visits attributed to sponsored search or display placements.',
      },
      {
        question: 'Can this component connect to a live analytics API later?',
        answer:
          'Yes. The mock traffic generator lives in an isolated service module so a future server or third-party analytics adapter can replace it without changing UI components.',
      },
    ],
  },
  {
    slug: 'xml-sitemap-generator',
    href: '/tools/xml-sitemap-generator',
    name: 'XML Sitemap Generator',
    shortName: 'XML Sitemap Generator',
    shortDescription:
      'Generate a standards-compliant sample sitemap.xml locally with configurable change frequency, priority, and page limits.',
    seoTitle: 'XML Sitemap Generator — Sample Sitemap Builder Demo Tool',
    seoDescription:
      'Create, preview, copy, and download a valid sample XML sitemap locally using custom changefreq, priority, and max-pages settings.',
    iconKey: 'sitemap',
    sampleInputs: ['https://example.com'],
    howToUse: [
      'Enter your target website URL (including https:// or a bare domain).',
      'Select your preferred default Change Frequency, Priority weight, and Maximum Pages count.',
      'Click "Generate Sitemap" to run the simulated build progress and preview the formatted XML output.',
      'Use "Copy XML" to copy the markup or "Download XML" to save a ready-to-inspect sitemap.xml file.',
    ],
    purpose: [
      'An XML sitemap acts as a structured roadmap telling search engines which canonical URLs exist on a publication, how often sections update, and when articles were last modified.',
      'Generating and inspecting valid <urlset> markup helps site owners verify URL formatting before uploading sitemaps to search consoles. This demo builds sample XML from predefined editorial paths without crawling live servers.',
    ],
    faqs: [
      {
        question: 'Does the generator crawl my live website?',
        answer:
          'No. It builds a clean, standards-compliant sample XML sitemap locally using your entered domain combined with predefined editorial example paths.',
      },
      {
        question: 'What does Maximum Pages control in this demo?',
        answer:
          'It caps how many sample URL entries (10, 25, 50, or 100) are included in the generated XML preview and downloadable sitemap.xml file.',
      },
      {
        question: 'Is the downloaded sitemap.xml valid XML syntax?',
        answer:
          'Yes. The output uses UTF-8 XML declaration and the standard sitemaps.org 0.9 schema with properly escaped <loc>, <lastmod>, <changefreq>, and <priority> tags.',
      },
    ],
  },
];

export const toolsOverviewContent = {
  title: 'Free Editorial & SEO Tools',
  subtitle:
    'Four lightweight, browser-based demonstration utilities built for editors, publishers, and technical writers to test authority metrics, index checks, traffic profiles, and XML sitemaps.',
  demoBanner:
    'All SEO tools on Global Insight Daily run 100% locally in your browser using deterministic mock datasets—no live crawling, external APIs, or account keys required.',
};
