import type { Article } from '@/types/editorial';

const FALLBACK = '/images/fallback-editorial.svg';

export const articlesBatchC: Article[] = [
  // ================= TRAVEL (3 published) =================
  {
    id: 'art-trv-1',
    slug: 'scenic-alpine-rail-corridors-for-slow-autumn-travel',
    title: 'Why Scenic Alpine Rail Corridors Lead the Slow-Travel Revival',
    excerpt:
      'Panoramic mountain routes connect historic spa towns and timber villages without airport transfers or highway fatigue.',
    categoryId: 'cat-travel',
    subcategoryId: 'sub-travel__travel-guides',
    authorId: 'auth-tomas-herrera',
    tagSlugs: ['slow-travel', 'sustainable-design'],
    publishedAt: '2026-11-24T08:00:00Z',
    coverImage: {
      id: 'img-trv-1',
      url: '/images/articles/travel-1.jpg',
      fallbackUrl: FALLBACK,
      alt: 'Scenic mountain railway winding through alpine peaks',
      width: 1200,
      height: 800,
    },
    flags: { isEditorsPick: true },
    editorialStatus: 'published',
    content: [
      {
        type: 'paragraph',
        text: 'Travelers increasingly trade rushed multi-city flights for three-day regional rail passes that let landscapes unfold gradually outside wide carriage windows.',
      },
      {
        type: 'heading',
        id: 'off-peak-shoulder-season-advantages',
        level: 2,
        text: 'Shoulder-Season Clarity',
      },
      {
        type: 'paragraph',
        text: 'Traveling in late autumn brings crisp valley visibility, uncrowded museum hours, and direct conversations with local innkeepers.',
      },
    ],
  },
  {
    id: 'art-trv-2',
    slug: 'mediterranean-coastal-towns-manage-seasonal-preservation',
    title: 'How Mediterranean Coastal Towns Balance Heritage and Visitor Flow',
    excerpt:
      'Timed harbor shuttles and historic guesthouse restorations are protecting fragile cliffside neighborhoods from peak-summer strain.',
    categoryId: 'cat-travel',
    subcategoryId: 'sub-travel__destination-guides',
    authorId: 'auth-tomas-herrera',
    tagSlugs: ['slow-travel', 'urban-planning'],
    publishedAt: '2026-11-15T10:00:00Z',
    coverImage: {
      id: 'img-trv-2',
      url: '/images/articles/travel-1.jpg',
      fallbackUrl: FALLBACK,
      alt: 'Scenic coastal mountain transit corridor',
      width: 1200,
      height: 800,
    },
    flags: {},
    editorialStatus: 'published',
    content: [
      {
        type: 'paragraph',
        text: 'Coastal municipalities are capping tour-bus entry onto narrow hillside roads while expanding electric ferry links between neighboring coves.',
      },
      {
        type: 'heading',
        id: 'supporting-year-round-artisans',
        level: 2,
        text: 'Supporting Year-Round Artisans',
      },
      {
        type: 'paragraph',
        text: 'Promoting spring and autumn culinary festivals helps bakers, boatbuilders, and family bakeries thrive beyond a ten-week summer surge.',
      },
    ],
  },
  {
    id: 'art-trv-3',
    slug: 'packing-systems-for-two-week-carry-on-itineraries',
    title: 'Modular Packing Systems for Two-Week Carry-On Itineraries',
    excerpt:
      'Neutral merino layers, compression cubes, and repairable soft-sided packs eliminate checked-bag delays on multi-leg trips.',
    categoryId: 'cat-travel',
    subcategoryId: 'sub-travel__travel-tips',
    authorId: 'auth-tomas-herrera',
    tagSlugs: ['slow-travel', 'craftsmanship'],
    publishedAt: '2026-11-05T09:00:00Z',
    coverImage: {
      id: 'img-trv-3',
      url: '/images/articles/travel-1.jpg',
      fallbackUrl: FALLBACK,
      alt: 'Mountain landscape framed for light carry-on travel',
      width: 1200,
      height: 800,
    },
    flags: {},
    editorialStatus: 'published',
    content: [
      {
        type: 'paragraph',
        text: 'Traveling with a single thirty-five-liter pack makes spontaneous train connections effortless and removes baggage carousel waits.',
      },
      {
        type: 'heading',
        id: 'three-shoe-cap-rule',
        level: 2,
        text: 'The Two-Shoe Discipline',
      },
      {
        type: 'paragraph',
        text: 'Limiting footwear to one weatherproof walking shoe and one packable evening pair frees nearly a third of bag volume.',
      },
    ],
  },

  // ================= REAL ESTATE (3 published) =================
  {
    id: 'art-re-1',
    slug: 'adaptive-reuse-turns-vacant-office-towers-into-housing',
    title: 'Adaptive Reuse Turns Mid-Century Office Towers Into Urban Housing',
    excerpt:
      'Architects are carving sunlit lightwells into deep commercial floorplates to convert underused downtown offices into residential lofts.',
    categoryId: 'cat-real-estate',
    subcategoryId: 'sub-real-estate__commercial-real-estate',
    authorId: 'auth-arthur-vance',
    tagSlugs: ['architecture', 'urban-planning'],
    publishedAt: '2026-11-22T09:00:00Z',
    coverImage: {
      id: 'img-re-1',
      url: '/images/articles/business-1.jpg',
      fallbackUrl: FALLBACK,
      alt: 'Urban office towers slated for residential adaptive reuse',
      width: 1200,
      height: 800,
    },
    flags: {},
    editorialStatus: 'published',
    content: [
      {
        type: 'paragraph',
        text: 'Not every commercial tower suits residential conversion—ultra-wide glass floorplates pose daylighting and plumbing challenges—yet narrow pre-1975 buildings offer ideal proportions for downtown apartments.',
      },
      {
        type: 'heading',
        id: 'zoning-fast-tracks-and-tax-incentives',
        level: 2,
        text: 'Permitting Fast-Tracks',
      },
      {
        type: 'paragraph',
        text: 'Cities that streamline change-of-use reviews and pair conversions with ground-floor retail revitalization are turning quiet business districts into lively neighborhoods.',
      },
    ],
  },
  {
    id: 'art-re-2',
    slug: 'passive-envelope-retrofits-cut-residential-heating-loads',
    title: 'Passive Envelope Retrofits Slash Residential Heating Demand',
    excerpt:
      'Triple-pane window upgrades, continuous exterior insulation, and heat-recovery ventilation transform older masonry homes.',
    categoryId: 'cat-real-estate',
    subcategoryId: 'sub-real-estate__construction',
    authorId: 'auth-arthur-vance',
    tagSlugs: ['sustainable-design', 'architecture'],
    publishedAt: '2026-11-14T11:45:00Z',
    coverImage: {
      id: 'img-re-2',
      url: '/images/articles/real-estate-1.jpg',
      fallbackUrl: FALLBACK,
      alt: 'Modern energy-efficient residential house exterior',
      width: 1200,
      height: 800,
    },
    flags: {},
    editorialStatus: 'published',
    content: [
      {
        type: 'paragraph',
        text: 'Before sizing a heat pump, building-science auditors advise sealing air leaks and upgrading attic and window assemblies first so mechanical systems stay compact and quiet.',
      },
      {
        type: 'heading',
        id: 'indoor-air-quality-gains',
        level: 2,
        text: 'Filtered Fresh Air Year-Round',
      },
      {
        type: 'paragraph',
        text: 'Balanced heat-recovery ventilators supply filtered outdoor air without cold drafts, reducing indoor humidity swings and winter condensation.',
      },
    ],
  },
  {
    id: 'art-re-3',
    slug: 'mass-timber-mid-rise-apartments-gain-municipal-approval',
    title: 'Cross-Laminated Timber Mid-Rise Housing Gains Municipal Momentum',
    excerpt:
      'Prefabricated engineered wood panels speed up urban infill construction while sequestering carbon across six-to-ten-story blocks.',
    categoryId: 'cat-real-estate',
    subcategoryId: 'sub-real-estate__architecture',
    authorId: 'auth-arthur-vance',
    tagSlugs: ['architecture', 'clean-energy'],
    publishedAt: '2026-11-03T10:20:00Z',
    coverImage: {
      id: 'img-re-3',
      url: '/images/articles/real-estate-1.jpg',
      fallbackUrl: FALLBACK,
      alt: 'Contemporary timber and glass residential architecture',
      width: 1200,
      height: 800,
    },
    flags: {},
    editorialStatus: 'published',
    content: [
      {
        type: 'paragraph',
        text: 'Precision CNC-milled timber components arrive on constrained urban job sites ready for crane placement, cutting neighborhood noise and structural framing timelines.',
      },
      {
        type: 'heading',
        id: 'fire-rating-and-code-updates',
        level: 2,
        text: 'Updated Building Codes',
      },
      {
        type: 'paragraph',
        text: 'Revised building standards recognize the predictable charring behavior of heavy mass timber, opening new infill sites near transit stations.',
      },
    ],
  },

  // ================= EDUCATION (3 published) =================
  {
    id: 'art-edu-1',
    slug: 'technical-apprenticeships-bridge-advanced-manufacturing-skills-gap',
    title: 'Paid Technical Apprenticeships Bridge the Advanced Manufacturing Gap',
    excerpt:
      'Community colleges and regional employers are co-designing paid four-year tracks in mechatronics, metrology, and grid maintenance.',
    categoryId: 'cat-education',
    subcategoryId: 'sub-education__professional-training',
    authorId: 'auth-priya-nair',
    tagSlugs: ['higher-education', 'workplace-culture'],
    publishedAt: '2026-11-21T09:15:00Z',
    coverImage: {
      id: 'img-edu-1',
      url: '/images/articles/education-1.jpg',
      fallbackUrl: FALLBACK,
      alt: 'Students studying in a sunlit university library hall',
      width: 1200,
      height: 800,
    },
    flags: {},
    editorialStatus: 'published',
    content: [
      {
        type: 'paragraph',
        text: 'Earn-and-learn apprenticeships allow students to master programmable logic controllers and precision machining on live factory floors without accumulating heavy tuition debt.',
      },
      {
        type: 'heading',
        id: 'stackable-academic-credentials',
        level: 2,
        text: 'Stackable Academic Credits',
      },
      {
        type: 'paragraph',
        text: 'Many programs map workshop hours directly toward accredited engineering technology degrees so graduates retain full career mobility.',
      },
    ],
  },
  {
    id: 'art-edu-2',
    slug: 'seminar-style-writing-courses-adapt-to-oral-assessments',
    title: 'How Humanities Departments Are Reintroducing Oral Seminar Defenses',
    excerpt:
      'Faculty are pairing written research papers with structured twenty-minute faculty-student colloquies to strengthen critical reasoning.',
    categoryId: 'cat-education',
    subcategoryId: 'sub-education__higher-education',
    authorId: 'auth-priya-nair',
    tagSlugs: ['higher-education', 'editorial-notes'],
    publishedAt: '2026-11-12T13:30:00Z',
    coverImage: {
      id: 'img-edu-2',
      url: '/images/articles/biography-1.jpg',
      fallbackUrl: FALLBACK,
      alt: 'Academic desk with manuscript pages and reading lamp',
      width: 1200,
      height: 800,
    },
    flags: {},
    editorialStatus: 'published',
    content: [
      {
        type: 'paragraph',
        text: 'Instructors seeking deeper engagement with primary texts are reviving tutorial check-ins where students defend their thesis evidence aloud.',
      },
      {
        type: 'heading',
        id: 'authentic-intellectual-ownership',
        level: 2,
        text: 'Building Intellectual Ownership',
      },
      {
        type: 'paragraph',
        text: 'Conversational follow-up questions reveal genuine comprehension and coach students to articulate nuanced counterarguments clearly.',
      },
    ],
  },
  {
    id: 'art-edu-3',
    slug: 'open-textbook-consortia-lower-undergraduate-course-costs',
    title: 'Open Textbook Consortia Lower Undergraduate Course Material Costs',
    excerpt:
      'Peer-reviewed digital-first textbooks authored by faculty networks save students hundreds of dollars per semester in introductory STEM.',
    categoryId: 'cat-education',
    subcategoryId: 'sub-education__student-resources',
    authorId: 'auth-priya-nair',
    tagSlugs: ['higher-education', 'public-policy'],
    publishedAt: '2026-11-02T11:00:00Z',
    coverImage: {
      id: 'img-edu-3',
      url: '/images/articles/education-1.jpg',
      fallbackUrl: FALLBACK,
      alt: 'Academic reference stacks inside a campus reading room',
      width: 1200,
      height: 800,
    },
    flags: {},
    editorialStatus: 'published',
    content: [
      {
        type: 'paragraph',
        text: 'University library grants fund faculty authors to release Creative Commons calculus, statistics, and chemistry texts free online with low-cost print-on-demand options.',
      },
      {
        type: 'heading',
        id: 'day-one-access-equity',
        level: 2,
        text: 'Day-One Classroom Equity',
      },
      {
        type: 'paragraph',
        text: 'Removing paywalled homework codes ensures every enrolled student starts week one with identical problem sets and lab manuals.',
      },
    ],
  },

  // ================= ARCHIVED BIOGRAPHY (3 needs_review) =================
  {
    id: 'art-bio-1',
    slug: 'margaret-halstead-cartographer-who-mapped-coastal-watersheds',
    title: 'The Quiet Legacy of Margaret Halstead, Who Mapped Coastal Watersheds',
    excerpt:
      'Over four decades of hand-drafted hydrological surveys, Halstead reshaped how regional planners protect tidal wetlands.',
    categoryId: 'cat-real-estate',
    subcategoryId: 'sub-real-estate__architecture',
    authorId: 'auth-arthur-vance',
    tagSlugs: ['longform-profile', 'urban-planning'],
    publishedAt: '2026-11-20T14:00:00Z',
    coverImage: {
      id: 'img-bio-1',
      url: '/images/articles/biography-1.jpg',
      fallbackUrl: FALLBACK,
      alt: 'Historic oak reading room housing archival survey folios',
      width: 1200,
      height: 800,
    },
    flags: {},
    editorialStatus: 'needs_review',
    reviewNote: 'Archived from removed Biography category; fictionalized demo profile held for editorial review.',
    content: [
      {
        type: 'paragraph',
        text: 'Demo long-form profile exploring hand-drafted hydrological coastal surveys and wetland protection practices.',
      },
    ],
  },
  {
    id: 'art-bio-2',
    slug: 'kenji-takahashi-and-the-craft-of-typographic-book-design',
    title: 'Kenji Takahashi and Fifty Years of Precision Book Typography',
    excerpt:
      'From lead-type composing rooms to open-source digital fonts, the master typographer treated every margin as architecture.',
    categoryId: 'cat-digital-marketing',
    subcategoryId: 'sub-digital-marketing__branding',
    authorId: 'auth-nadia-osei',
    tagSlugs: ['longform-profile', 'craftsmanship'],
    publishedAt: '2026-11-11T16:00:00Z',
    coverImage: {
      id: 'img-bio-2',
      url: '/images/articles/blog-1.jpg',
      fallbackUrl: FALLBACK,
      alt: 'Editorial print broadsheet and typography grid',
      width: 1200,
      height: 800,
    },
    flags: {},
    editorialStatus: 'needs_review',
    reviewNote: 'Archived from removed Biography category; fictionalized demo profile held for editorial review.',
    content: [
      {
        type: 'paragraph',
        text: 'Demo essay on proportional leading, optical kerning, and the transition from print composing rooms to digital publication typography.',
      },
    ],
  },
  {
    id: 'art-bio-3',
    slug: 'nadia-koury-pioneer-of-acoustic-concert-restoration',
    title: 'Nadia Koury: The Engineer Who Rescued Civic Concert Halls',
    excerpt:
      'Armed with miniature scale models and patience, Koury saved seventeen historic halls from demolition through acoustic retrofits.',
    categoryId: 'cat-real-estate',
    subcategoryId: 'sub-real-estate__architecture',
    authorId: 'auth-arthur-vance',
    tagSlugs: ['longform-profile', 'architecture'],
    publishedAt: '2026-11-01T12:00:00Z',
    coverImage: {
      id: 'img-bio-3',
      url: '/images/articles/biography-1.jpg',
      fallbackUrl: FALLBACK,
      alt: 'Archival architectural blueprints stored in a reading room',
      width: 1200,
      height: 800,
    },
    flags: {},
    editorialStatus: 'needs_review',
    reviewNote: 'Archived from removed Biography category; fictionalized demo profile held for editorial review.',
    content: [
      {
        type: 'paragraph',
        text: 'Demo profile illustrating historical acoustic scale-model testing and ornamental plaster preservation.',
      },
    ],
  },

  // ================= GAMING -> TECH / GAMING (3 published) =================
  {
    id: 'art-gam-1',
    slug: 'game-preservation-archives-save-classic-source-assets',
    title: 'How Independent Preservation Archives Save Classic Game Source Assets',
    excerpt:
      'Museums and engineering volunteers are imaging deteriorating optical discs and documenting legacy console toolchains before hardware vanishes.',
    categoryId: 'cat-tech',
    subcategoryId: 'sub-tech__gaming',
    authorId: 'auth-marcus-chen',
    tagSlugs: ['esports', 'data-infrastructure'],
    publishedAt: '2026-11-22T15:00:00Z',
    coverImage: {
      id: 'img-gam-1',
      url: '/images/articles/gaming-1.jpg',
      fallbackUrl: FALLBACK,
      alt: 'Competitive gaming stage monitors lit inside an esports arena',
      width: 1200,
      height: 800,
    },
    flags: {},
    editorialStatus: 'published',
    content: [
      {
        type: 'paragraph',
        text: 'Interactive media ages faster than celluloid film: proprietary devkits, expired server authenticators, and bit-rotting magnetic tapes threaten entire eras of studio craft.',
      },
      {
        type: 'heading',
        id: 'clean-room-hardware-documentation',
        level: 2,
        text: 'Hardware Documentation for Future Emulation',
      },
      {
        type: 'paragraph',
        text: 'Preservationists pair raw ROM checksums with scanned design bibles and display shader notes so future historians experience accurate timing.',
      },
    ],
  },
  {
    id: 'art-gam-2',
    slug: 'tactical-team-esports-adopt-sports-psychology-coaching',
    title: 'Tactical Esports Rosters Adopt Traditional Sports Psychology',
    excerpt:
      'Structured sleep hygiene, wrist ergonomics, and calm comms protocols are replacing marathon late-night scrimmages.',
    categoryId: 'cat-tech',
    subcategoryId: 'sub-tech__gaming',
    authorId: 'auth-marcus-chen',
    tagSlugs: ['esports', 'athletic-science'],
    publishedAt: '2026-11-13T17:20:00Z',
    coverImage: {
      id: 'img-gam-2',
      url: '/images/articles/tech-1.jpg',
      fallbackUrl: FALLBACK,
      alt: 'High-precision hardware components used in competitive gaming systems',
      width: 1200,
      height: 800,
    },
    flags: {},
    editorialStatus: 'published',
    content: [
      {
        type: 'paragraph',
        text: 'Championship squads now treat reaction consistency like precision athletics: hydration, posture checks, and concise voice-channel discipline outweigh sixteen-hour grind sessions.',
      },
      {
        type: 'heading',
        id: 'ergonomic-longevity',
        level: 2,
        text: 'Extending Player Careers',
      },
      {
        type: 'paragraph',
        text: 'Physical therapists embedded at team facilities monitor tendon load early so promising players avoid career-shortening repetitive strain.',
      },
    ],
  },
  {
    id: 'art-gam-3',
    slug: 'small-indie-studios-prioritize-tight-ten-hour-campaigns',
    title: 'Why Small Indie Studios Prioritize Focused Ten-Hour Campaigns',
    excerpt:
      'Players fatigued by sprawling checklists are rewarding handcrafted puzzle-adventure games with memorable pacing.',
    categoryId: 'cat-tech',
    subcategoryId: 'sub-tech__gaming',
    authorId: 'auth-marcus-chen',
    tagSlugs: ['esports', 'craftsmanship'],
    publishedAt: '2026-11-04T12:40:00Z',
    coverImage: {
      id: 'img-gam-3',
      url: '/images/articles/gaming-1.jpg',
      fallbackUrl: FALLBACK,
      alt: 'Tournament display screens showcasing tactical indie gameplay',
      width: 1200,
      height: 800,
    },
    flags: {},
    editorialStatus: 'published',
    content: [
      {
        type: 'paragraph',
        text: 'Tightly scoped six-to-ten-hour campaigns let five-person teams polish every room, sound cue, and narrative beat instead of padding maps with repetitive errands.',
      },
      {
        type: 'heading',
        id: 'sustainable-production-cycles',
        level: 2,
        text: 'Sustainable Studio Budgets',
      },
      {
        type: 'paragraph',
        text: 'Modest budgets lower break-even thresholds, allowing studios to experiment thoughtfully with art direction and mechanics.',
      },
    ],
  },

  // ================= BLOG -> CONTENT MARKETING / NEEDS_REVIEW =================
  {
    id: 'art-blog-1',
    slug: 'editors-desk-how-we-verify-technical-and-market-reporting',
    title: 'From the Editor’s Desk: How We Verify Technical and Market Reporting',
    excerpt:
      'A transparent look at Global Insight Daily’s source-checking standards, primary-document citations, and correction policies.',
    categoryId: 'cat-digital-marketing',
    subcategoryId: 'sub-digital-marketing__content-marketing',
    authorId: 'auth-nadia-osei',
    tagSlugs: ['editorial-notes', 'public-policy'],
    publishedAt: '2026-11-25T07:00:00Z',
    coverImage: {
      id: 'img-blog-1',
      url: '/images/articles/blog-1.jpg',
      fallbackUrl: FALLBACK,
      alt: 'Editorial broadsheet layout and verification notes',
      width: 1200,
      height: 800,
    },
    flags: {},
    editorialStatus: 'needs_review',
    reviewNote: 'Archived from removed Blog category; superseded by dedicated /editorial-policy page.',
    content: [
      {
        type: 'paragraph',
        text: 'Editorial note on primary-document citations and source verification workflows.',
      },
    ],
  },
  {
    id: 'art-blog-2',
    slug: 'why-print-inspired-typography-still-wins-on-digital-screens',
    title: 'Why Print-Inspired Typography Still Wins on Digital Screens',
    excerpt:
      'Measured line lengths, restrained accent colors, and clear section hierarchies help readers stay engaged with long-form journalism.',
    categoryId: 'cat-digital-marketing',
    subcategoryId: 'sub-digital-marketing__content-marketing',
    authorId: 'auth-nadia-osei',
    tagSlugs: ['editorial-notes', 'craftsmanship'],
    publishedAt: '2026-11-17T08:30:00Z',
    coverImage: {
      id: 'img-blog-2',
      url: '/images/articles/blog-1.jpg',
      fallbackUrl: FALLBACK,
      alt: 'Editorial broadsheet layout demonstrating readable column spacing',
      width: 1200,
      height: 800,
    },
    flags: {},
    editorialStatus: 'published',
    content: [
      {
        type: 'paragraph',
        text: 'Centuries of newspaper and magazine layout taught publishers a practical lesson: generous whitespace around sixty-five-character prose columns reduces visual fatigue and keeps readers moving smoothly through long-form guides.',
      },
      {
        type: 'heading',
        id: 'calm-surfaces-for-serious-reading',
        level: 2,
        text: 'Calm Surfaces for Serious Reading',
      },
      {
        type: 'paragraph',
        text: 'Limiting decorative gradients and keeping navigation predictable lets photography and headlines carry the page naturally.',
      },
    ],
  },
  {
    id: 'art-blog-3',
    slug: 'reader-letters-and-autumn-coverage-priorities',
    title: 'Reader Letters: What Subscribers Asked Us to Cover Next',
    excerpt:
      'Highlights from reader feedback requesting deeper reporting on municipal infrastructure, vocational education, and digital privacy.',
    categoryId: 'cat-digital-marketing',
    subcategoryId: 'sub-digital-marketing__content-marketing',
    authorId: 'auth-nadia-osei',
    tagSlugs: ['editorial-notes', 'public-policy'],
    publishedAt: '2026-11-08T09:00:00Z',
    coverImage: {
      id: 'img-blog-3',
      url: '/images/articles/blog-1.jpg',
      fallbackUrl: FALLBACK,
      alt: 'Editorial print digest page',
      width: 1200,
      height: 800,
    },
    flags: {},
    editorialStatus: 'needs_review',
    reviewNote: 'Archived from removed Blog category; demo reader letter placeholder.',
    content: [
      {
        type: 'paragraph',
        text: 'Demo reader feedback digest from the removed Blog category.',
      },
    ],
  },
];
