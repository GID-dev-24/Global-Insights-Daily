import type { Article } from '@/types/editorial';

const FALLBACK = '/images/fallback-editorial.svg';

export const articlesBatchA: Article[] = [
  // ================= BUSINESS (4) =================
  {
    id: 'art-bus-1',
    slug: 'regional-supply-corridors-reshape-industrial-logistics',
    title: 'How Regional Supply Corridors Are Reshaping Industrial Logistics',
    excerpt:
      'Manufacturers are balancing nearshoring investments with multi-port inventory strategies to reduce transit volatility across key trade corridors.',
    categorySlug: 'business',
    tagSlugs: ['supply-chain', 'global-markets', 'data-infrastructure'],
    authorSlug: 'claire-bennett',
    publishedAt: '2026-11-26T09:00:00Z',
    coverImage: {
      id: 'img-bus-1',
      url: '/images/articles/business-1.jpg',
      fallbackUrl: FALLBACK,
      alt: 'Modern glass financial district skyline at golden hour',
      width: 1200,
      height: 800,
      caption: 'Global freight routing increasingly pairs regional assembly hubs with automated port scheduling.',
    },
    flags: { isFeatured: true, isBreaking: true, isTrending: true, isEditorsPick: true },
    content: [
      {
        type: 'paragraph',
        text: 'Across major manufacturing regions, operations leaders have shifted away from single-corridor cost optimization toward layered redundancy. Rather than relying on a single maritime chokepoint for sub-assemblies, mid-cap and enterprise producers are splitting tooling capacity across secondary industrial zones closer to end consumers.',
      },
      {
        type: 'heading',
        id: 'capital-allocation-and-inventory-buffers',
        level: 2,
        text: 'Capital Allocation and Inventory Buffers',
      },
      {
        type: 'paragraph',
        text: 'The transition is visible in quarterly capital expenditure disclosures. Logistics directors report that holding an additional ten to fourteen days of high-variance components in regional bonded warehouses often costs less than emergency air-freight charters when weather or port congestion interrupts ocean schedules.',
      },
      {
        type: 'quote',
        text: 'Resilience is no longer treated as an insurance line item; it has become a core determinant of gross margin stability.',
        attribution: 'European Logistics Roundtable Briefing, 2026',
      },
      {
        type: 'heading',
        id: 'digital-visibility-across-tier-two-suppliers',
        level: 2,
        text: 'Digital Visibility Across Tier-Two Suppliers',
      },
      {
        type: 'paragraph',
        text: 'Modern enterprise resource planning teams are pairing port telemetry with supplier capacity ledgers. Instead of waiting for weekly spreadsheet updates, procurement desks now track container dwell times, customs clearance queues, and energy grid reliability across component clusters.',
      },
      {
        type: 'list',
        items: [
          'Dual-sourcing critical fasteners and power electronics across distinct customs unions.',
          'Standardizing packaging dimensions to simplify intermodal rail-to-truck handoffs.',
          'Auditing tier-two subcontractors for regional energy and water resilience.',
        ],
      },
      {
        type: 'heading',
        id: 'outlook-for-mid-market-exporters',
        level: 2,
        text: 'Outlook for Mid-Market Exporters',
      },
      {
        type: 'paragraph',
        text: 'Smaller exporters rarely have the balance sheet to build dedicated factories on three continents, yet shared third-party fulfillment cooperatives are narrowing the gap. By pooling container volume on predictable weekly sailings, regional trade associations give specialist manufacturers access to enterprise-grade freight predictability.',
      },
    ],
  },
  {
    id: 'art-bus-2',
    slug: 'mid-sized-manufacturers-adopt-modular-energy-contracts',
    title: 'Why Mid-Sized Manufacturers Are Adopting Modular Energy Contracts',
    excerpt:
      'Fixed-band power agreements paired with on-site battery storage are helping industrial plants stabilize operating expenses through peak tariff windows.',
    categorySlug: 'business',
    tagSlugs: ['clean-energy', 'global-markets'],
    authorSlug: 'claire-bennett',
    publishedAt: '2026-11-23T11:30:00Z',
    coverImage: {
      id: 'img-bus-2',
      url: '/images/articles/business-2.jpg',
      fallbackUrl: FALLBACK,
      alt: 'Corporate boardroom overlooking an industrial commercial district',
      width: 1200,
      height: 800,
    },
    flags: { isTrending: true },
    content: [
      {
        type: 'paragraph',
        text: 'Energy volatility used to sit largely outside the control of mid-market factory managers, appearing only as an unpredictable utility surcharge at quarter-end. Today, treasury teams are structuring layered power procurement agreements that combine baseline grid supply with localized storage.',
      },
      {
        type: 'heading',
        id: 'peak-shaving-economics',
        level: 2,
        text: 'The Economics of Peak Shaving',
      },
      {
        type: 'paragraph',
        text: 'Industrial tariffs frequently spike during narrow four-hour afternoon windows. By shifting energy-intensive curing, milling, or cold-storage pre-cooling ahead of peak pricing—and discharging lithium-iron-phosphate battery banks during surcharge hours—facilities cut demand charges substantially without slowing output.',
      },
      {
        type: 'heading',
        id: 'boardroom-governance-and-payback',
        level: 2,
        text: 'Boardroom Governance and Payback Horizons',
      },
      {
        type: 'paragraph',
        text: 'Chief financial officers evaluate these contracts using conservative five-year payback models. Even without subsidies, predictable power bands simplify multi-year customer pricing bids and strengthen debt-service coverage ratios.',
      },
    ],
  },
  {
    id: 'art-bus-3',
    slug: 'quiet-reinvention-of-corporate-treasury-operations',
    title: 'The Quiet Reinvention of Corporate Treasury Operations',
    excerpt:
      'Real-time cash positioning and automated foreign-exchange hedging are turning back-office finance teams into strategic operating partners.',
    categorySlug: 'business',
    tagSlugs: ['global-markets', 'digital-finance'],
    authorSlug: 'david-okafor',
    publishedAt: '2026-11-18T14:15:00Z',
    coverImage: {
      id: 'img-bus-3',
      url: '/images/articles/business-1.jpg',
      fallbackUrl: FALLBACK,
      alt: 'Commercial towers housing corporate finance teams',
      width: 1200,
      height: 800,
    },
    flags: {},
    content: [
      {
        type: 'paragraph',
        text: 'For decades, corporate treasury operated on end-of-day batch reconciliations and manual bank portal exports. Modern API-connected banking rails now give treasurers near-continuous visibility into subsidiary balances across currencies.',
      },
      {
        type: 'heading',
        id: 'liquidity-pooling-across-borders',
        level: 2,
        text: 'Liquidity Pooling Across Borders',
      },
      {
        type: 'paragraph',
        text: 'Automated sweeping arrangements allow multinational subsidiaries to offset overdrafts in one market with surplus working capital in another, reducing external credit line utilization.',
      },
      {
        type: 'heading',
        id: 'risk-controls-and-audit-trails',
        level: 2,
        text: 'Risk Controls and Audit Trails',
      },
      {
        type: 'paragraph',
        text: 'Every automated rule still operates inside strict dual-approval thresholds. Internal auditors emphasize that speed must never bypass segregation of duties or counterparty concentration caps.',
      },
    ],
  },
  {
    id: 'art-bus-4',
    slug: 'how-independent-retailers-build-profitable-local-loyalty',
    title: 'How Independent Retailers Build Profitable Local Loyalty',
    excerpt:
      'Neighborhood merchants are pairing curated inventory with straightforward membership perks rather than margin-eroding seasonal discounting.',
    categorySlug: 'business',
    tagSlugs: ['workplace-culture', 'global-markets'],
    authorSlug: 'claire-bennett',
    publishedAt: '2026-11-12T08:45:00Z',
    coverImage: {
      id: 'img-bus-4',
      url: '/images/articles/business-2.jpg',
      fallbackUrl: FALLBACK,
      alt: 'Retail leadership reviewing quarterly store performance',
      width: 1200,
      height: 800,
    },
    flags: {},
    content: [
      {
        type: 'paragraph',
        text: 'Independent bookstores, specialty grocers, and hardware outfitters face intense price transparency online. Yet thriving operators demonstrate that reliable curation, repair services, and knowledgeable staff outperform generic coupon blasts.',
      },
      {
        type: 'heading',
        id: 'service-as-a-margin-moat',
        level: 2,
        text: 'Service as a Margin Moat',
      },
      {
        type: 'paragraph',
        text: 'Stores that host workshops, tool lending, or custom fitting sessions convert casual foot traffic into repeat patrons who value expertise over one-click convenience.',
      },
    ],
  },

  // ================= TECH (4) =================
  {
    id: 'art-tech-1',
    slug: 'next-generation-packaging-drives-semiconductor-efficiency',
    title: 'How Advanced Chiplet Packaging Is Driving Semiconductor Efficiency',
    excerpt:
      'As single-die scaling grows costlier, modular silicon interconnects are unlocking lower latency and higher thermal efficiency for enterprise compute.',
    categorySlug: 'tech',
    tagSlugs: ['semiconductors', 'data-infrastructure'],
    authorSlug: 'marcus-chen',
    publishedAt: '2026-11-25T16:00:00Z',
    coverImage: {
      id: 'img-tech-1',
      url: '/images/articles/tech-1.jpg',
      fallbackUrl: FALLBACK,
      alt: 'Precision semiconductor circuit architecture under studio light',
      width: 1200,
      height: 800,
    },
    flags: { isFeatured: true, isEditorsPick: true },
    content: [
      {
        type: 'paragraph',
        text: 'For half a century, microprocessor gains relied primarily on shrinking transistors on monolithic pieces of silicon. Today, advanced 2.5D and 3D chiplet packaging sits at the center of hardware roadmaps, enabling engineers to combine specialized compute, memory, and I/O dies inside a single package.',
      },
      {
        type: 'heading',
        id: 'why-monolithic-dies-hit-economic-limits',
        level: 2,
        text: 'Why Monolithic Dies Hit Economic Limits',
      },
      {
        type: 'paragraph',
        text: 'Larger monolithic wafers suffer disproportionately from manufacturing defects: a single microscopic flaw can ruin an entire flagship processor. Splitting designs into smaller chiplets dramatically raises yield while allowing analog and I/O components to stay on mature, cost-effective process nodes.',
      },
      {
        type: 'quote',
        text: 'Packaging has moved from an afterthought at the end of fabrication to the primary architectural canvas for system performance.',
        attribution: 'Marcus Chen, Chief Technology Correspondent',
      },
      {
        type: 'heading',
        id: 'thermal-and-interconnect-challenges',
        level: 2,
        text: 'Thermal and Interconnect Challenges',
      },
      {
        type: 'paragraph',
        text: 'Stacking silicon vertically shortens signal paths and slashes energy per bit moved, yet concentrating heat across stacked layers demands liquid cold-plate cooling and careful thermal simulation early in design.',
      },
    ],
  },
  {
    id: 'art-tech-2',
    slug: 'zero-trust-architecture-practical-roadmap-for-teams',
    title: 'Zero-Trust Architecture: A Practical Roadmap for Engineering Teams',
    excerpt:
      'Moving beyond perimeter firewalls requires short-lived workload identities, hardware-backed authentication, and continuous policy verification.',
    categorySlug: 'tech',
    tagSlugs: ['cybersecurity', 'data-infrastructure'],
    authorSlug: 'marcus-chen',
    publishedAt: '2026-11-21T10:20:00Z',
    coverImage: {
      id: 'img-tech-2',
      url: '/images/articles/tech-2.jpg',
      fallbackUrl: FALLBACK,
      alt: 'Enterprise server racks and fiber interconnects in a data center',
      width: 1200,
      height: 800,
    },
    flags: { isBreaking: true },
    content: [
      {
        type: 'paragraph',
        text: 'Enterprise networks no longer have a tidy boundary where trusted traffic lives inside and untrusted traffic stays outside. Distributed cloud workloads and remote engineering teams require identity-aware verification at every service hop.',
      },
      {
        type: 'heading',
        id: 'ephemeral-credentials-over-static-keys',
        level: 2,
        text: 'Ephemeral Credentials Over Static Keys',
      },
      {
        type: 'paragraph',
        text: 'Replacing long-lived API secrets with short-lived cryptographic workload tokens narrows the blast radius of compromised containers and simplifies rotation audits.',
      },
      {
        type: 'list',
        items: [
          'Enforce phishing-resistant FIDO2 security keys for administrative consoles.',
          'Segment internal microservices with mutual TLS policies.',
          'Continuously log policy denials without disrupting developer workflows.',
        ],
      },
    ],
  },
  {
    id: 'art-tech-3',
    slug: 'data-center-cooling-shifts-toward-direct-liquid-loops',
    title: 'Data Center Cooling Shifts Toward Direct-to-Chip Liquid Loops',
    excerpt:
      'High-density compute racks are outgrowing traditional air conditioning, prompting operators to adopt closed-loop heat recovery.',
    categorySlug: 'tech',
    tagSlugs: ['data-infrastructure', 'clean-energy'],
    authorSlug: 'marcus-chen',
    publishedAt: '2026-11-16T09:10:00Z',
    coverImage: {
      id: 'img-tech-2',
      url: '/images/articles/tech-2.jpg',
      fallbackUrl: FALLBACK,
      alt: 'High-density compute aisles inside a modern facility',
      width: 1200,
      height: 800,
    },
    flags: {},
    content: [
      {
        type: 'paragraph',
        text: 'As rack power densities climb past forty kilowatts, moving chilled air across server aisles becomes energetically expensive. Direct-to-chip liquid cooling captures heat right at the processor cold plate using a closed coolant loop.',
      },
      {
        type: 'heading',
        id: 'district-heating-partnerships',
        level: 2,
        text: 'District Heating Partnerships',
      },
      {
        type: 'paragraph',
        text: 'Several Nordic and Western European facilities now pipe captured warm water into municipal district heating networks, turning waste thermal energy into residential heating.',
      },
    ],
  },
  {
    id: 'art-tech-4',
    slug: 'open-source-observability-standards-mature-across-cloud',
    title: 'How Open Observability Standards Matured Across Cloud Platforms',
    excerpt:
      'Unified tracing, metrics, and log schemas are reducing vendor lock-in while helping reliability engineers diagnose latency spikes faster.',
    categorySlug: 'tech',
    tagSlugs: ['data-infrastructure', 'cybersecurity'],
    authorSlug: 'marcus-chen',
    publishedAt: '2026-11-09T13:00:00Z',
    coverImage: {
      id: 'img-tech-1',
      url: '/images/articles/tech-1.jpg',
      fallbackUrl: FALLBACK,
      alt: 'Microprocessor diagnostics and telemetry circuitry',
      width: 1200,
      height: 800,
    },
    flags: {},
    content: [
      {
        type: 'paragraph',
        text: 'Engineering teams used to instrument applications separately for every monitoring vendor they trialed. Standardized telemetry collectors now separate instrumentation from storage backends, giving organizations freedom to route traces cleanly.',
      },
      {
        type: 'heading',
        id: 'cardinality-discipline',
        level: 2,
        text: 'Cardinality Discipline',
      },
      {
        type: 'paragraph',
        text: 'Better schemas also teach teams restraint: sampling high-volume health checks while preserving full traces on slow or failing user journeys keeps observability budgets predictable.',
      },
    ],
  },

  // ================= ARTIFICIAL INTELLIGENCE (3) =================
  {
    id: 'art-ai-1',
    slug: 'enterprise-ai-shifts-from-chat-pilots-to-verified-workflows',
    title: 'How Enterprise AI Is Moving From Chat Pilots to Verified Workflows',
    excerpt:
      'Organizations are trading open-ended demos for tightly scoped retrieval pipelines, human review checkpoints, and measurable accuracy benchmarks.',
    categorySlug: 'artificial-intelligence',
    tagSlugs: ['machine-learning', 'data-infrastructure'],
    authorSlug: 'marcus-chen',
    publishedAt: '2026-11-24T12:00:00Z',
    coverImage: {
      id: 'img-ai-1',
      url: '/images/articles/artificial-intelligence-1.jpg',
      fallbackUrl: FALLBACK,
      alt: 'Robotic systems and precision automation research laboratory',
      width: 1200,
      height: 800,
    },
    flags: { isFeatured: true, isTrending: true },
    content: [
      {
        type: 'paragraph',
        text: 'Early enthusiasm for general-purpose conversational interfaces quickly ran into operational reality: regulated businesses cannot ship unverified outputs to customers or auditors. The most durable deployments today embed models inside deterministic software guardrails.',
      },
      {
        type: 'heading',
        id: 'evaluation-harnesses-before-deployment',
        level: 2,
        text: 'Evaluation Harnesses Before Deployment',
      },
      {
        type: 'paragraph',
        text: 'Engineering teams now maintain curated golden datasets of edge cases, policy citations, and formatting rules. Every prompt adjustment or model swap runs through automated regression suites before reaching production.',
      },
      {
        type: 'heading',
        id: 'smaller-domain-models-gain-ground',
        level: 2,
        text: 'Smaller Domain Models Gain Ground',
      },
      {
        type: 'paragraph',
        text: 'Rather than routing every document classification task to massive frontier weights, firms increasingly pair compact fine-tuned models with structured schemas, slashing inference latency and compute bills.',
      },
    ],
  },
  {
    id: 'art-ai-2',
    slug: 'why-data-provenance-matters-for-regulated-ai-governance',
    title: 'Why Data Provenance Anchors Responsible AI Governance',
    excerpt:
      'Clear lineage records for training corpora and retrieval indices are becoming essential for legal compliance and customer trust.',
    categorySlug: 'artificial-intelligence',
    tagSlugs: ['machine-learning', 'public-policy'],
    authorSlug: 'marcus-chen',
    publishedAt: '2026-11-19T15:30:00Z',
    coverImage: {
      id: 'img-ai-2',
      url: '/images/articles/artificial-intelligence-2.jpg',
      fallbackUrl: FALLBACK,
      alt: 'High-performance compute cluster supporting machine learning research',
      width: 1200,
      height: 800,
    },
    flags: { isEditorsPick: true },
    content: [
      {
        type: 'paragraph',
        text: 'Governance frameworks across healthcare, finance, and public administration share a foundational requirement: institutions must be able to explain which source documents informed an automated recommendation.',
      },
      {
        type: 'heading',
        id: 'auditable-retrieval-citations',
        level: 2,
        text: 'Auditable Retrieval Citations',
      },
      {
        type: 'paragraph',
        text: 'Linking generated summaries directly to versioned internal policy clauses allows domain reviewers to verify accuracy in seconds instead of re-reading entire manuals.',
      },
    ],
  },
  {
    id: 'art-ai-3',
    slug: 'synthetic-data-benchmarks-and-clinical-research-validation',
    title: 'Synthetic Data Benchmarks in Clinical Research Validation',
    excerpt:
      'Biomedical teams are exploring privacy-preserving synthetic cohorts to stress-test diagnostic algorithms before hospital trials.',
    categorySlug: 'artificial-intelligence',
    tagSlugs: ['machine-learning', 'preventive-care'],
    authorSlug: 'sophia-alvarez',
    publishedAt: '2026-11-11T10:00:00Z',
    coverImage: {
      id: 'img-ai-1',
      url: '/images/articles/artificial-intelligence-1.jpg',
      fallbackUrl: FALLBACK,
      alt: 'Automated laboratory instrumentation for medical modeling',
      width: 1200,
      height: 800,
    },
    flags: {},
    content: [
      {
        type: 'paragraph',
        text: 'Sharing raw patient records across research hospitals carries strict privacy obligations. Carefully calibrated synthetic datasets allow researchers to validate software pipelines while keeping real patient identifiers isolated.',
      },
      {
        type: 'heading',
        id: 'limits-of-synthetic-distributions',
        level: 2,
        text: 'Limits of Synthetic Distributions',
      },
      {
        type: 'paragraph',
        text: 'Statisticians caution that synthetic cohorts cannot replace prospective clinical validation; rare comorbidities remain hardest to model accurately.',
      },
    ],
  },

  // ================= CRYPTO (3) =================
  {
    id: 'art-crypto-1',
    slug: 'fixed-price-execution-in-institutional-digital-asset-desks',
    title: 'Fixed-Price Execution Gains Ground on Institutional Digital Asset Desks',
    excerpt:
      'Treasury managers executing block digital-asset transfers increasingly favor request-for-quote desks over fragmented public order books.',
    categorySlug: 'crypto',
    tagSlugs: ['digital-finance', 'global-markets'],
    authorSlug: 'david-okafor',
    publishedAt: '2026-11-22T11:00:00Z',
    coverImage: {
      id: 'img-crypto-1',
      url: '/images/articles/crypto-1.jpg',
      fallbackUrl: FALLBACK,
      alt: 'Financial market monitoring screens on an institutional trading desk',
      width: 1200,
      height: 800,
    },
    flags: { isFeatured: true },
    content: [
      {
        type: 'paragraph',
        text: 'Large-ticket execution on public order books exposes institutional participants to slippage and information leakage. Request-for-quote over-the-counter settlement offers pre-agreed pricing across regulated custodians.',
      },
      {
        type: 'heading',
        id: 'settlement-finality-and-custody',
        level: 2,
        text: 'Settlement Finality and Custody Controls',
      },
      {
        type: 'paragraph',
        text: 'Separating trade execution from qualified custody has become standard practice for audit committees evaluating digital balance-sheet allocations.',
      },
    ],
  },
  {
    id: 'art-crypto-2',
    slug: 'tokenized-treasury-bills-and-cross-border-settlement',
    title: 'Tokenized Treasury Bills and the Evolution of Cross-Border Settlement',
    excerpt:
      'Pilot programs at clearing institutions examine whether programmable ledgers can compress multi-day settlement windows.',
    categorySlug: 'crypto',
    tagSlugs: ['digital-finance', 'public-policy'],
    authorSlug: 'david-okafor',
    publishedAt: '2026-11-15T13:40:00Z',
    coverImage: {
      id: 'img-crypto-2',
      url: '/images/articles/tech-2.jpg',
      fallbackUrl: FALLBACK,
      alt: 'Optical network cables representing modern settlement infrastructure',
      width: 1200,
      height: 800,
    },
    flags: {},
    content: [
      {
        type: 'paragraph',
        text: 'Traditional cross-border securities settlement still navigates time-zone cutoffs and layered correspondent banks. Tokenized money-market instruments attempt to synchronize cash and asset legs atomically.',
      },
      {
        type: 'heading',
        id: 'interoperability-hurdles',
        level: 2,
        text: 'Interoperability Hurdles',
      },
      {
        type: 'paragraph',
        text: 'Legal clarity on finality, know-your-customer registries, and collateral mobility remains the decisive factor in moving pilots into everyday market volume.',
      },
    ],
  },
  {
    id: 'art-crypto-3',
    slug: 'hardware-key-management-best-practices-for-organizations',
    title: 'Hardware Key Management Standards for Digital Custodians',
    excerpt:
      'Multi-party computation and geographically distributed quorum policies reduce single points of failure in institutional key custody.',
    categorySlug: 'crypto',
    tagSlugs: ['cybersecurity', 'digital-finance'],
    authorSlug: 'david-okafor',
    publishedAt: '2026-11-06T09:30:00Z',
    coverImage: {
      id: 'img-crypto-1',
      url: '/images/articles/crypto-1.jpg',
      fallbackUrl: FALLBACK,
      alt: 'Institutional risk desk reviewing security policies',
      width: 1200,
      height: 800,
    },
    flags: {},
    content: [
      {
        type: 'paragraph',
        text: 'Custody failures historically stemmed from operational shortcuts rather than broken cryptography. Modern key ceremonies combine hardware security modules with strict policy quorums.',
      },
      {
        type: 'heading',
        id: 'disaster-recovery-drills',
        level: 2,
        text: 'Quarterly Recovery Drills',
      },
      {
        type: 'paragraph',
        text: 'Security teams test backup shard reconstruction regularly under auditor observation so recovery procedures never depend on undocumented tribal knowledge.',
      },
    ],
  },

  // ================= NEWS (4) =================
  {
    id: 'art-news-1',
    slug: 'municipal-water-grids-turn-to-acoustic-leak-sensors',
    title: 'How Municipal Water Utilities Use Acoustic Sensors to Cut Grid Losses',
    excerpt:
      'Aging urban pipe networks are deploying low-power listening nodes to pinpoint subterranean leaks weeks before street surfaces buckle.',
    categorySlug: 'news',
    tagSlugs: ['public-policy', 'urban-planning'],
    authorSlug: 'julian-ward',
    publishedAt: '2026-11-26T07:30:00Z',
    coverImage: {
      id: 'img-news-1',
      url: '/images/articles/news-1.jpg',
      fallbackUrl: FALLBACK,
      alt: 'Urban civic infrastructure and newspaper journalism archives',
      width: 1200,
      height: 800,
    },
    flags: { isBreaking: true, isTrending: true },
    content: [
      {
        type: 'paragraph',
        text: 'In older metropolitan districts, utilities routinely lose fifteen to twenty-five percent of treated drinking water through unseen hairline fractures underground. Continuous acoustic monitoring is changing maintenance from reactive excavation to targeted repair.',
      },
      {
        type: 'heading',
        id: 'listening-during-quiet-night-hours',
        level: 2,
        text: 'Listening During Quiet Night Hours',
      },
      {
        type: 'paragraph',
        text: 'Magnetic valve sensors record pipe vibration frequencies between two and four in the morning, when ambient traffic noise drops and pressurized leaks stand out clearly on spectral logs.',
      },
      {
        type: 'heading',
        id: 'budget-savings-for-mid-sized-cities',
        level: 2,
        text: 'Budget Savings for Mid-Sized Cities',
      },
      {
        type: 'paragraph',
        text: 'Public works departments report that preventing a single winter main break often offsets the annual deployment cost of an entire neighborhood sensor cluster.',
      },
    ],
  },
  {
    id: 'art-news-2',
    slug: 'regional-rail-modernization-targets-freight-bottlenecks',
    title: 'Regional Rail Modernization Targets Cross-Border Freight Bottlenecks',
    excerpt:
      'Signaling upgrades and standardized locomotive power systems aim to shift short-haul cargo from congested highways back onto rail.',
    categorySlug: 'news',
    tagSlugs: ['public-policy', 'supply-chain'],
    authorSlug: 'henrik-lindqvist',
    publishedAt: '2026-11-20T08:15:00Z',
    coverImage: {
      id: 'img-news-2',
      url: '/images/articles/real-estate-1.jpg',
      fallbackUrl: FALLBACK,
      alt: 'Civic parliament and public policy building facade',
      width: 1200,
      height: 800,
    },
    flags: {},
    content: [
      {
        type: 'paragraph',
        text: 'Freight trains crossing legacy national borders still frequently swap locomotives or crews because of incompatible signaling protocols. Harmonized digital cab signaling seeks to eliminate multi-hour border halts.',
      },
      {
        type: 'heading',
        id: 'intermodal-yard-automation',
        level: 2,
        text: 'Intermodal Yard Automation',
      },
      {
        type: 'paragraph',
        text: 'Faster crane turnarounds at inland rail terminals allow shippers to treat rail as a dependable schedule option for routes under six hundred kilometers.',
      },
    ],
  },
  {
    id: 'art-news-3',
    slug: 'public-libraries-expand-civic-digital-archive-initiatives',
    title: 'Public Libraries Expand Civic Digital Archive Initiatives',
    excerpt:
      'Municipal archives are digitizing century-old local newspapers, zoning maps, and oral histories for free public research.',
    categorySlug: 'news',
    tagSlugs: ['public-policy', 'higher-education'],
    authorSlug: 'julian-ward',
    publishedAt: '2026-11-14T10:45:00Z',
    coverImage: {
      id: 'img-news-1',
      url: '/images/articles/news-1.jpg',
      fallbackUrl: FALLBACK,
      alt: 'Historic print press and municipal newspaper collection',
      width: 1200,
      height: 800,
    },
    flags: {},
    content: [
      {
        type: 'paragraph',
        text: 'Beyond lending books, municipal library networks increasingly serve as stewards of local historical records that might otherwise deteriorate on fragile microfilm.',
      },
      {
        type: 'heading',
        id: 'searchable-optical-archives',
        level: 2,
        text: 'Searchable Optical Archives',
      },
      {
        type: 'paragraph',
        text: 'Open-access optical character recognition pipelines make historic city council minutes and neighborhood periodicals searchable by students and urban planners alike.',
      },
    ],
  },
  {
    id: 'art-news-4',
    slug: 'coastal-ports-invest-in-shore-power-grid-interconnects',
    title: 'Coastal Ports Invest in High-Voltage Shore Power Interconnects',
    excerpt:
      'Plug-in berth infrastructure lets docked cargo vessels shut down auxiliary diesel engines while loading and unloading.',
    categorySlug: 'news',
    tagSlugs: ['clean-energy', 'urban-planning'],
    authorSlug: 'claire-bennett',
    publishedAt: '2026-11-05T12:20:00Z',
    coverImage: {
      id: 'img-news-2',
      url: '/images/articles/real-estate-1.jpg',
      fallbackUrl: FALLBACK,
      alt: 'Civic institutional waterfront planning',
      width: 1200,
      height: 800,
    },
    flags: {},
    content: [
      {
        type: 'paragraph',
        text: 'Port neighborhoods often carry heavy air-quality burdens from idling maritime generators. High-voltage shore power stations allow vessels to draw clean grid electricity at berth.',
      },
      {
        type: 'heading',
        id: 'substation-coordination',
        level: 2,
        text: 'Grid Substation Coordination',
      },
      {
        type: 'paragraph',
        text: 'Port authorities coordinate closely with regional grid operators to ensure multiple container ships plugging in simultaneously do not strain local feeder lines.',
      },
    ],
  },
];
