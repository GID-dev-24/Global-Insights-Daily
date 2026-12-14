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
      'Create an XML sitemap online with our free generator. Choose change frequency, priority, and page limits, then preview, copy, or download your sitemap.',
    seoTitle: 'XML Sitemap Generator – Create XML Sitemaps Online Free',
    seoDescription:
      'Create an XML sitemap online with our free generator. Choose change frequency, priority, and page limits, then preview, copy, or download your sitemap.',
    iconKey: 'sitemap',
    sampleInputs: ['https://example.com'],
    howToUse: [
      'Step 1: Enter your website URL (for example, https://example.com) using HTTPS and your preferred www or non-www format.',
      'Step 2: Choose the Change Frequency (Daily, Weekly, or Monthly) that best describes how often the relevant pages are expected to change.',
      'Step 3: Select the Default Priority value (0.5 – Archive, 0.6 – Moderate, 0.8 – Standard, or 1.0 – Highest) for the generated URL entries.',
      'Step 4: Set the Maximum Pages limit (10, 25, 50, or 100 pages) for the generated sitemap.',
      'Step 5: Click Generate Sitemap to produce the XML output and review the generated markup before using it on your website.',
      'Step 6: Use Copy XML to copy the generated markup, Download XML to save it as sitemap.xml, or Reset to clear the current input and selections.',
    ],
    purpose: [
      'An XML sitemap helps search engines discover the important URLs you want them to consider when crawling your website. If you need a simple way to create a sitemap file, the Global Insights Daily XML Sitemap Generator lets you enter your website domain, configure sitemap settings, and generate downloadable XML markup.',
      'You can choose a change frequency, set a default priority value, and control the maximum number of URL entries included in the generated file. Once the XML is ready, you can preview it, copy the markup, or download it as sitemap.xml.',
      'Important: This tool builds an XML sitemap using your entered domain and predefined editorial URL patterns. It does not crawl your live website, discover all existing pages, or verify whether the generated URLs actually exist. Review the URLs before uploading or submitting the file.',
    ],
    faqs: [
      {
        question: '1. What is an XML Sitemap Generator?',
        answer:
          'An XML Sitemap Generator is a tool that creates an XML file containing website URLs in a structured format. Website owners can use the file to help search engines discover the pages they want considered for crawling.',
      },
      {
        question: '2. Is this XML Sitemap Generator free?',
        answer:
          'Yes. The Global Insights Daily XML Sitemap Generator is available as a free online SEO tool.',
      },
      {
        question: '3. Does this tool crawl my website?',
        answer:
          'No. It does not crawl your live website or discover all its pages. It creates XML locally using your entered domain and predefined editorial URL patterns. You should verify the generated URLs before submitting the file.',
      },
      {
        question: '4. How many pages can I generate?',
        answer:
          'You can choose from four output limits: 10, 25, 50, or 100 URL entries.',
      },
      {
        question: '5. What does Change Frequency mean?',
        answer:
          'Change Frequency describes how often a page is expected to change. The available options are Daily, Weekly, and Monthly. Google ignores the changefreq value, so it should not be treated as a way to control crawling frequency.',
      },
      {
        question: '6. What does Default Priority mean?',
        answer:
          'Default Priority is a relative value assigned to sitemap URLs. Your tool offers 0.5, 0.6, 0.8, and 1.0. Google ignores this value for crawling and ranking purposes.',
      },
      {
        question: '7. Does a sitemap improve Google rankings?',
        answer:
          'A sitemap is not a direct ranking factor. It can help search engines discover URLs, but submitting a sitemap does not guarantee indexing or improved rankings.',
      },
      {
        question: '8. Can I use this tool for a WordPress website?',
        answer:
          'You can enter a WordPress domain, but this generator does not connect to WordPress or automatically retrieve its posts and pages. WordPress users may prefer a sitemap automatically maintained by their SEO plugin or CMS.',
      },
      {
        question: '9. Can I use this tool for an e-commerce website?',
        answer:
          'You can use it to create an XML sitemap draft, but it does not discover product or category URLs. For a large store, use your platform’s sitemap feature or a crawler to identify and validate the appropriate URLs.',
      },
      {
        question: '10. How do I download my sitemap?',
        answer:
          'Enter your domain, select your settings, and click Generate Sitemap. When the XML output is available, use the Download XML option to save the file as sitemap.xml.',
      },
      {
        question: '11. Where should I upload sitemap.xml?',
        answer:
          'For a typical website, upload the file to the root directory so it can be accessed at https://example.com/sitemap.xml. Make sure the file is publicly accessible.',
      },
      {
        question: '12. How do I submit my sitemap to Google?',
        answer:
          'Open Google Search Console, select your verified website property, navigate to Sitemaps, enter the sitemap URL, and submit it.',
      },
      {
        question: '13. What is the difference between an XML sitemap and robots.txt?',
        answer:
          'An XML sitemap lists URLs that you want search engines to discover. A robots.txt file provides crawler instructions and can include a reference to your sitemap. Neither replaces the other.',
      },
      {
        question: '14. Does every website need an XML sitemap?',
        answer:
          'Not necessarily. Google can often discover and index pages through normal links. However, a sitemap can be useful for new, large, complex, or frequently updated websites.',
      },
      {
        question: '15. What happens if my sitemap contains broken URLs?',
        answer:
          'Search engines may encounter errors when trying to fetch those URLs. Review the sitemap, remove invalid entries, and submit an updated version.',
      },
    ],
  },
];

export const toolsOverviewContent = {
  title: 'Editorial & SEO Tools',
  subtitle:
    'Four browser-based utilities built for editors, publishers, and site owners to review domain authority estimates, index diagnostics, traffic channel profiles, and XML sitemaps.',
};
