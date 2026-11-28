import type { Article } from '@/types/editorial';

const FALLBACK = '/images/fallback-editorial.svg';

export const articlesBatchB: Article[] = [
  // ================= MIGRATED ENTERTAINMENT & CELEBRITY =================
  {
    id: 'art-ent-1',
    slug: 'independent-cinemas-revive-repertory-programming',
    title: 'How Independent Cinemas Are Reviving Curated Repertory Programming',
    excerpt:
      'Neighborhood film houses are pairing 35mm restorations with director Q&As and themed retrospectives to turn screening nights into civic events.',
    categoryId: 'cat-lifestyle',
    subcategoryId: 'sub-lifestyle__personal-development',
    authorId: 'auth-henrik-lindqvist',
    tagSlugs: ['independent-film', 'streaming-media'],
    publishedAt: '2026-11-24T17:00:00Z',
    coverImage: {
      id: 'img-ent-1',
      url: '/images/articles/entertainment-1.jpg',
      fallbackUrl: FALLBACK,
      alt: 'Historic theater auditorium illuminated before a live screening',
      width: 1200,
      height: 800,
    },
    flags: {},
    editorialStatus: 'needs_review',
    reviewNote: 'Archived from removed Entertainment category; awaiting Lifestyle or Business reassignment.',
    content: [
      {
        type: 'paragraph',
        text: 'Even as home projection systems grow sharper, neighborhood art-house cinemas continue experimenting with curated repertory series and shared evening events.',
      },
      {
        type: 'heading',
        id: 'archival-prints-and-live-introductions',
        level: 2,
        text: 'Archival Prints and Live Introductions',
      },
      {
        type: 'paragraph',
        text: 'Partnering with regional film archives allows independent operators to pair lesser-seen international restorations with local historians and filmmakers.',
      },
    ],
  },
  {
    id: 'art-ent-2',
    slug: 'acoustic-design-renaissance-in-mid-sized-concert-halls',
    title: 'The Acoustic Design Renaissance in Mid-Sized Concert Venues',
    excerpt:
      'Timber diffusers and adjustable ceiling canopies are helping 1,200-seat halls host chamber ensembles and touring bands alike.',
    categoryId: 'cat-real-estate',
    subcategoryId: 'sub-real-estate__architecture',
    authorId: 'auth-arthur-vance',
    tagSlugs: ['architecture', 'craftsmanship'],
    publishedAt: '2026-11-17T14:00:00Z',
    coverImage: {
      id: 'img-ent-2',
      url: '/images/articles/celebrity-1.jpg',
      fallbackUrl: FALLBACK,
      alt: 'Warm timber acoustic paneling inside a modern performance hall',
      width: 1200,
      height: 800,
    },
    flags: {},
    editorialStatus: 'published',
    content: [
      {
        type: 'paragraph',
        text: 'Historically, mid-sized civic auditoriums struggled to bridge unamplified orchestral repertoire and amplified contemporary concerts. Modern motorized acoustic banners let architects and acousticians tune reverberation time in minutes.',
      },
      {
        type: 'heading',
        id: 'intimacy-without-muddy-low-end',
        level: 2,
        text: 'Clarity Without Muddy Low Frequencies',
      },
      {
        type: 'paragraph',
        text: 'Carefully angled balcony fronts eliminate slap-back echoes while keeping sightlines generous even from upper side tiers.',
      },
    ],
  },
  {
    id: 'art-ent-3',
    slug: 'serialized-audio-drama-finds-dedicated-subscriber-base',
    title: 'Serialized Audio Drama Finds a Loyal Direct-Supported Audience',
    excerpt:
      'Independent sound designers and playwrights are building sustainable multi-season fiction series outside ad-heavy podcast networks.',
    categoryId: 'cat-digital-marketing',
    subcategoryId: 'sub-digital-marketing__content-marketing',
    authorId: 'auth-nadia-osei',
    tagSlugs: ['streaming-media', 'independent-film'],
    publishedAt: '2026-11-08T11:15:00Z',
    coverImage: {
      id: 'img-ent-3',
      url: '/images/articles/entertainment-1.jpg',
      fallbackUrl: FALLBACK,
      alt: 'Stage production lighting during a recorded ensemble reading',
      width: 1200,
      height: 800,
    },
    flags: {},
    editorialStatus: 'needs_review',
    reviewNote: 'Archived from removed Entertainment category; awaiting review.',
    content: [
      {
        type: 'paragraph',
        text: 'Boutique audio studios are producing tightly edited six-episode seasons funded by listener memberships and live table-read tours.',
      },
      {
        type: 'heading',
        id: 'binaural-foley-and-pacing',
        level: 2,
        text: 'Location Foley and Scene Pacing',
      },
      {
        type: 'paragraph',
        text: 'Recording dialogue on location lends ambient texture that distinguishes scripted audio from standard interview shows.',
      },
    ],
  },
  {
    id: 'art-cel-1',
    slug: 'why-screen-actors-are-returning-to-repertory-theater-stages',
    title: 'Why Screen Veterans Are Returning to Limited-Run Theater Stages',
    excerpt:
      'Twelve-week stage residencies offer ensemble rehearsal rigor and immediate audience feedback away from franchise production schedules.',
    categoryId: 'cat-lifestyle',
    subcategoryId: 'sub-lifestyle__personal-development',
    authorId: 'auth-henrik-lindqvist',
    tagSlugs: ['independent-film', 'longform-profile'],
    publishedAt: '2026-11-23T18:30:00Z',
    coverImage: {
      id: 'img-cel-1',
      url: '/images/articles/celebrity-1.jpg',
      fallbackUrl: FALLBACK,
      alt: 'Theatrical stage spotlight illuminating a dramatic performance space',
      width: 1200,
      height: 800,
    },
    flags: {},
    editorialStatus: 'needs_review',
    reviewNote: 'Archived from removed Celebrity category.',
    content: [
      {
        type: 'paragraph',
        text: 'Seasoned performers often carve out autumn windows for hundred-day theater runs to recalibrate vocal pacing and ensemble timing.',
      },
      {
        type: 'heading',
        id: 'rehearsal-rooms-over-green-screens',
        level: 2,
        text: 'Rehearsal Rooms Over Green Screens',
      },
      {
        type: 'paragraph',
        text: 'Six weeks around a rehearsal table lets cast members map a character arc chronologically from opening line to curtain call.',
      },
    ],
  },
  {
    id: 'art-cel-2',
    slug: 'composer-collectives-rethink-film-scoring-collaborations',
    title: 'How Composer Collectives Are Rethinking Modern Film Scoring',
    excerpt:
      'Boutique scoring teams combine acoustic soloists with custom analog synthesis to give mid-budget features distinctive sonic signatures.',
    categoryId: 'cat-lifestyle',
    subcategoryId: 'sub-lifestyle__personal-development',
    authorId: 'auth-henrik-lindqvist',
    tagSlugs: ['independent-film', 'craftsmanship'],
    publishedAt: '2026-11-16T15:00:00Z',
    coverImage: {
      id: 'img-cel-2',
      url: '/images/articles/entertainment-1.jpg',
      fallbackUrl: FALLBACK,
      alt: 'Cinema auditorium and acoustic space',
      width: 1200,
      height: 800,
    },
    flags: {},
    editorialStatus: 'needs_review',
    reviewNote: 'Archived from removed Celebrity category.',
    content: [
      {
        type: 'paragraph',
        text: 'Directors arriving at autumn festivals increasingly credit small composer collectives early in pre-production.',
      },
      {
        type: 'heading',
        id: 'shared-instrument-workshops',
        level: 2,
        text: 'Shared Instrument Workshops',
      },
      {
        type: 'paragraph',
        text: 'Building bespoke percussive rigs gives smaller productions distinctive sonic texture.',
      },
    ],
  },
  {
    id: 'art-cel-3',
    slug: 'behind-the-curtain-of-literary-festival-book-tours',
    title: 'Inside the Resurgence of Long-Form Literary Festival Conversations',
    excerpt:
      'Unscripted hour-long onstage interviews are replacing rushed press junkets for authors, filmmakers, and cultural critics.',
    categoryId: 'cat-education',
    subcategoryId: 'sub-education__student-resources',
    authorId: 'auth-priya-nair',
    tagSlugs: ['longform-profile', 'editorial-notes'],
    publishedAt: '2026-11-10T10:30:00Z',
    coverImage: {
      id: 'img-cel-3',
      url: '/images/articles/celebrity-1.jpg',
      fallbackUrl: FALLBACK,
      alt: 'Auditorium stage prepared for an evening conversation',
      width: 1200,
      height: 800,
    },
    flags: {},
    editorialStatus: 'needs_review',
    reviewNote: 'Archived from removed Celebrity category.',
    content: [
      {
        type: 'paragraph',
        text: 'Readers weary of three-minute promotional soundbites are filling regional auditoriums for unhurried craft conversations moderated by fellow writers and editors.',
      },
    ],
  },

  // ================= FASHION (3 published) =================
  {
    id: 'art-fash-1',
    slug: 'tailored-wool-outerwear-and-quiet-durability-in-menswear',
    title: 'Tailored Wool Outerwear and the Return of Quiet Durability',
    excerpt:
      'Independent mills and small-batch tailors are leaning into heavyweight heritage weaves engineered to age gracefully across decades.',
    categoryId: 'cat-fashion',
    subcategoryId: 'sub-fashion__mens-fashion',
    authorId: 'auth-elena-rostova',
    tagSlugs: ['craftsmanship', 'sustainable-design'],
    publishedAt: '2026-11-25T10:00:00Z',
    coverImage: {
      id: 'img-fash-1',
      url: '/images/articles/fashion-1.jpg',
      fallbackUrl: FALLBACK,
      alt: 'Minimalist tailored wool coat displayed in an editorial studio',
      width: 1200,
      height: 800,
    },
    flags: { isEditorsPick: true },
    editorialStatus: 'published',
    content: [
      {
        type: 'paragraph',
        text: 'After years of synthetic technical shells dominating winter outerwear, discerning buyers are returning to tightly spun virgin wool, horn buttons, and generous seam allowances built for alteration.',
      },
      {
        type: 'heading',
        id: 'fabric-weight-and-drape',
        level: 2,
        text: 'Fabric Weight, Drape, and Repairability',
      },
      {
        type: 'paragraph',
        text: 'A six-hundred-gram melton overcoat resists wind naturally without laminated membranes that peel after four seasons, and local tailors can reline sleeves cleanly.',
      },
    ],
  },
  {
    id: 'art-fash-2',
    slug: 'mechanical-watchmaking-and-compact-case-proportions',
    title: 'Why Mechanical Watchmaking Returned to Compact Case Proportions',
    excerpt:
      'Collectors and first-time buyers alike are gravitating toward 36mm and 38mm dials that balance everyday legibility with understated wrist presence.',
    categoryId: 'cat-fashion',
    subcategoryId: 'sub-fashion__jewelry-accessories',
    authorId: 'auth-elena-rostova',
    tagSlugs: ['craftsmanship', 'editorial-notes'],
    publishedAt: '2026-11-18T12:00:00Z',
    coverImage: {
      id: 'img-fash-2',
      url: '/images/articles/lifestyle-1.jpg',
      fallbackUrl: FALLBACK,
      alt: 'Warm studio desk showcasing minimalist classic accessories',
      width: 1200,
      height: 800,
    },
    flags: {},
    editorialStatus: 'published',
    content: [
      {
        type: 'paragraph',
        text: 'Following a decade of oversized sport cases, independent and heritage watchmakers have re-centered catalogs around slim mid-century proportions that slide cleanly beneath a shirt cuff.',
      },
      {
        type: 'heading',
        id: 'lug-to-lug-ergonomics',
        level: 2,
        text: 'Lug-to-Lug Ergonomics',
      },
      {
        type: 'paragraph',
        text: 'Curved casebacks and tapered bracelets matter more for all-day comfort than millimeter diameter alone.',
      },
    ],
  },
  {
    id: 'art-fash-3',
    slug: 'traceable-natural-dyes-gain-traction-in-atelier-collections',
    title: 'Traceable Natural Dyes Gain Traction in Independent Ateliers',
    excerpt:
      'Small studios are collaborating with botanical dye houses to achieve muted mineral palettes with lower wastewater treatment overhead.',
    categoryId: 'cat-fashion',
    subcategoryId: 'sub-fashion__sustainable-fashion',
    authorId: 'auth-elena-rostova',
    tagSlugs: ['sustainable-design', 'craftsmanship'],
    publishedAt: '2026-11-09T09:00:00Z',
    coverImage: {
      id: 'img-fash-3',
      url: '/images/articles/fashion-1.jpg',
      fallbackUrl: FALLBACK,
      alt: 'Natural-dyed linen and wool textiles draped in studio daylight',
      width: 1200,
      height: 800,
    },
    flags: {},
    editorialStatus: 'published',
    content: [
      {
        type: 'paragraph',
        text: 'Indigo, weld, and iron-mordanted earth tones require careful batch documentation, yet boutique labels find customers appreciate slight tonal individuality across garment runs.',
      },
      {
        type: 'heading',
        id: 'closed-loop-water-filtration',
        level: 2,
        text: 'Closed-Loop Water Filtration',
      },
      {
        type: 'paragraph',
        text: 'Modern artisan dye vats pair traditional plant extracts with membrane filtration so rinse water can be recirculated safely.',
      },
    ],
  },

  // ================= LIFESTYLE (3 published) =================
  {
    id: 'art-life-1',
    slug: 'tactile-home-libraries-and-analog-reading-corners',
    title: 'The Return of Tactile Home Libraries and Distraction-Free Reading Corners',
    excerpt:
      'Interior planners are carving out screen-free alcoves anchored by warm task lighting, solid timber shelving, and acoustic textiles.',
    categoryId: 'cat-lifestyle',
    subcategoryId: 'sub-lifestyle__home-decor',
    authorId: 'auth-henrik-lindqvist',
    tagSlugs: ['architecture', 'wellness'],
    publishedAt: '2026-11-24T09:30:00Z',
    coverImage: {
      id: 'img-life-1',
      url: '/images/articles/lifestyle-1.jpg',
      fallbackUrl: FALLBACK,
      alt: 'Sunlit minimalist living room with timber shelving and warm textiles',
      width: 1200,
      height: 800,
    },
    flags: { isEditorsPick: true },
    editorialStatus: 'published',
    content: [
      {
        type: 'paragraph',
        text: 'Even in compact urban apartments, homeowners are reserving a quiet corner away from televisions and charging docks dedicated solely to print books, correspondence, and morning coffee.',
      },
      {
        type: 'heading',
        id: 'layered-lighting-and-ergonomics',
        level: 2,
        text: 'Layered Lighting and Chair Geometry',
      },
      {
        type: 'paragraph',
        text: 'Warm 2700K directional reading lamps paired with supportive upholstered armchairs make evening reading restorative rather than fatiguing.',
      },
    ],
  },
  {
    id: 'art-life-2',
    slug: 'craft-ceramics-and-the-ritual-of-slow-morning-coffee',
    title: 'Craft Ceramics and the Everyday Ritual of Slow Morning Coffee',
    excerpt:
      'Small-batch potters are shaping stoneware pour-over drippers and thick-walled mugs prized for heat retention and tactile balance.',
    categoryId: 'cat-lifestyle',
    subcategoryId: 'sub-lifestyle__personal-development',
    authorId: 'auth-henrik-lindqvist',
    tagSlugs: ['craftsmanship', 'wellness'],
    publishedAt: '2026-11-16T08:00:00Z',
    coverImage: {
      id: 'img-life-2',
      url: '/images/articles/fashion-1.jpg',
      fallbackUrl: FALLBACK,
      alt: 'Editorial craft objects arranged in morning daylight',
      width: 1200,
      height: 800,
    },
    flags: {},
    editorialStatus: 'published',
    content: [
      {
        type: 'paragraph',
        text: 'A well-balanced ceramic cup turns a rushed caffeine habit into a deliberate five-minute pause before the workday begins.',
      },
      {
        type: 'heading',
        id: 'clay-density-and-glaze-feel',
        level: 2,
        text: 'Clay Density and Lip Geometry',
      },
      {
        type: 'paragraph',
        text: 'Potters balance unglazed stoneware bases with smooth food-safe satin interior glazes that resist staining over years of daily use.',
      },
    ],
  },
  {
    id: 'art-life-3',
    slug: 'designing-calm-home-workspaces-without-clinical-clutter',
    title: 'Designing Calm Home Workspaces Without Clinical Clutter',
    excerpt:
      'Concealed cable channels, natural daylight orientation, and acoustic felt panels let home desks blend seamlessly into living spaces.',
    categoryId: 'cat-lifestyle',
    subcategoryId: 'sub-lifestyle__home-improvement',
    authorId: 'auth-henrik-lindqvist',
    tagSlugs: ['workplace-culture', 'architecture'],
    publishedAt: '2026-11-07T10:15:00Z',
    coverImage: {
      id: 'img-life-3',
      url: '/images/articles/lifestyle-1.jpg',
      fallbackUrl: FALLBACK,
      alt: 'Warm natural-wood interior room with calm desk setup',
      width: 1200,
      height: 800,
    },
    flags: {},
    editorialStatus: 'published',
    content: [
      {
        type: 'paragraph',
        text: 'Hybrid workers have moved past makeshift folding tables toward compact oak desks that visually recede once laptops close at five.',
      },
      {
        type: 'heading',
        id: 'perpendicular-window-placement',
        level: 2,
        text: 'Perpendicular Window Placement',
      },
      {
        type: 'paragraph',
        text: 'Positioning monitors ninety degrees to exterior windows prevents screen glare while preserving natural peripheral daylight.',
      },
    ],
  },

  // ================= HEALTH (3 published) =================
  {
    id: 'art-hlth-1',
    slug: 'personalized-preventive-care-and-community-clinic-models',
    title: 'Modern Trends in Personalized Preventive Care and Community Clinics',
    excerpt:
      'Primary care networks are pairing longitudinal screenings with neighborhood care coordinators to catch chronic risks earlier.',
    categoryId: 'cat-health',
    subcategoryId: 'sub-health__healthcare',
    authorId: 'auth-sophia-alvarez',
    tagSlugs: ['preventive-care', 'wellness'],
    publishedAt: '2026-11-26T06:45:00Z',
    coverImage: {
      id: 'img-hlth-1',
      url: '/images/articles/health-1.jpg',
      fallbackUrl: FALLBACK,
      alt: 'Fresh nutrient-dense whole foods arranged for preventive nutrition guidance',
      width: 1200,
      height: 800,
    },
    flags: { isFeatured: true, isBreaking: true },
    editorialStatus: 'published',
    content: [
      {
        type: 'paragraph',
        text: 'Healthcare systems facing rising chronic disease burdens are investing in multidisciplinary primary care teams that blend routine screenings, nutrition guidance, and accessible neighborhood follow-ups. Informational content here does not replace individualized clinical advice.',
      },
      {
        type: 'heading',
        id: 'continuity-improves-adherence',
        level: 2,
        text: 'Continuity Improves Patient Follow-Through',
      },
      {
        type: 'paragraph',
        text: 'Public health literature notes that patients matched with consistent primary care teams show stronger completion rates for routine blood-pressure checks and physical therapy regimens.',
      },
      {
        type: 'heading',
        id: 'realistic-habit-interventions',
        level: 2,
        text: 'Realistic Habit Adjustments',
      },
      {
        type: 'paragraph',
        text: 'Clinicians increasingly favor gradual daily walking goals and fiber-rich meal swaps over restrictive short-term diet protocols.',
      },
    ],
  },
  {
    id: 'art-hlth-2',
    slug: 'circadian-light-exposure-and-metabolic-sleep-quality',
    title: 'Circadian Light Exposure and the Science of Restorative Sleep',
    excerpt:
      'Sleep researchers highlight how morning outdoor daylight and consistent wake windows anchor evening melatonin onset.',
    categoryId: 'cat-health',
    subcategoryId: 'sub-health__wellness',
    authorId: 'auth-sophia-alvarez',
    tagSlugs: ['preventive-care', 'wellness'],
    publishedAt: '2026-11-18T08:30:00Z',
    coverImage: {
      id: 'img-hlth-2',
      url: '/images/articles/lifestyle-1.jpg',
      fallbackUrl: FALLBACK,
      alt: 'Sunlit morning interior illustrating natural circadian daylight',
      width: 1200,
      height: 800,
    },
    flags: {},
    editorialStatus: 'published',
    content: [
      {
        type: 'paragraph',
        text: 'Chronobiology research shows that twenty minutes of natural morning outdoor light reinforces circadian timing far more potently than standard indoor ceiling fixtures.',
      },
      {
        type: 'heading',
        id: 'evening-screen-dimming',
        level: 2,
        text: 'Evening Brightness Discipline',
      },
      {
        type: 'paragraph',
        text: 'Lowering overhead room illumination ninety minutes before bed supports the natural physiological wind-down needed for deep rest.',
      },
    ],
  },
  {
    id: 'art-hlth-3',
    slug: 'strength-training-for-longevity-and-joint-resilience',
    title: 'Why Progressive Resistance Training Anchors Healthy Aging',
    excerpt:
      'Sports medicine guidance emphasizes twice-weekly compound strength sessions to support bone density, balance, and mobility.',
    categoryId: 'cat-health',
    subcategoryId: 'sub-health__fitness-exercise',
    authorId: 'auth-sophia-alvarez',
    tagSlugs: ['preventive-care', 'athletic-science'],
    publishedAt: '2026-11-10T07:15:00Z',
    coverImage: {
      id: 'img-hlth-3',
      url: '/images/articles/health-1.jpg',
      fallbackUrl: FALLBACK,
      alt: 'Balanced whole-food nutrition supporting physical recovery',
      width: 1200,
      height: 800,
    },
    flags: {},
    editorialStatus: 'published',
    content: [
      {
        type: 'paragraph',
        text: 'Maintaining lean muscle mass through adulthood supports joint stability and functional mobility in later decades. Consult a qualified physician before beginning any new exercise program.',
      },
      {
        type: 'heading',
        id: 'accessible-starting-loads',
        level: 2,
        text: 'Accessible Starting Progressions',
      },
      {
        type: 'paragraph',
        text: 'Controlled bodyweight squats, loaded carries, and resistance bands provide adaptable entry points across fitness levels.',
      },
    ],
  },

  // ================= SPORTS (4 published) =================
  {
    id: 'art-sprt-1',
    slug: 'biomechanics-labs-transform-distance-running-recovery',
    title: 'How Biomechanics Labs Are Transforming Endurance Running Recovery',
    excerpt:
      'Force-plate gait analysis and individualized load monitoring help marathoners reduce overuse injury risk across heavy training blocks.',
    categoryId: 'cat-sports',
    subcategoryId: 'sub-sports__running',
    authorId: 'auth-maya-patel',
    tagSlugs: ['athletic-science', 'wellness'],
    publishedAt: '2026-11-25T13:15:00Z',
    coverImage: {
      id: 'img-sprt-1',
      url: '/images/articles/sports-1.jpg',
      fallbackUrl: FALLBACK,
      alt: 'Track and field stadium oval under clear afternoon light',
      width: 1200,
      height: 800,
    },
    flags: { isTrending: true },
    editorialStatus: 'published',
    content: [
      {
        type: 'paragraph',
        text: 'Distance running programs no longer judge readiness by weekly mileage totals alone. Portable force plates and asymmetric ground-contact sensors flag subtle neuromuscular fatigue before tendon irritation escalates.',
      },
      {
        type: 'heading',
        id: 'polarized-intensity-distribution',
        level: 2,
        text: 'Polarized Intensity Distribution',
      },
      {
        type: 'paragraph',
        text: 'Keeping roughly eighty percent of weekly volume conversational leaves runners fresh enough to execute crisp threshold intervals on key sessions.',
      },
    ],
  },
  {
    id: 'art-sprt-2',
    slug: 'grand-slam-court-surfaces-and-tactical-rally-evolution',
    title: 'Court Surface Speeds and the Tactical Evolution of Modern Racket Sports',
    excerpt:
      'Subtle shifts in acrylic grit and ball felt density have rewarded all-court transition play alongside baseline power.',
    categoryId: 'cat-sports',
    subcategoryId: 'sub-sports__sports-technology',
    authorId: 'auth-maya-patel',
    tagSlugs: ['athletic-science', 'global-markets'],
    publishedAt: '2026-11-19T14:30:00Z',
    coverImage: {
      id: 'img-sprt-2',
      url: '/images/articles/sports-1.jpg',
      fallbackUrl: FALLBACK,
      alt: 'Championship athletics venue prepared for tournament play',
      width: 1200,
      height: 800,
    },
    flags: {},
    editorialStatus: 'published',
    content: [
      {
        type: 'paragraph',
        text: 'Touring players constantly calibrate string tension and footwork patterns to match court pace indices that vary meaningfully between indoor hard courts and coastal venues.',
      },
      {
        type: 'heading',
        id: 'return-position-analytics',
        level: 2,
        text: 'Return Position Analytics',
      },
      {
        type: 'paragraph',
        text: 'Tracking first-strike depth illustrates how stepping forward on second-serve returns compresses opponent recovery windows.',
      },
    ],
  },
  {
    id: 'art-sprt-3',
    slug: 'youth-academy-models-balance-academics-and-sport',
    title: 'How European Youth Academies Balance Classroom Rigor and Sport',
    excerpt:
      'Integrated tutoring schedules and multi-sport sampling reduce early burnout among teenage athletes.',
    categoryId: 'cat-sports',
    subcategoryId: 'sub-sports__fitness-training',
    authorId: 'auth-maya-patel',
    tagSlugs: ['higher-education', 'athletic-science'],
    publishedAt: '2026-11-13T09:50:00Z',
    coverImage: {
      id: 'img-sprt-3',
      url: '/images/articles/sports-1.jpg',
      fallbackUrl: FALLBACK,
      alt: 'Athletic training track beside an academic campus',
      width: 1200,
      height: 800,
    },
    flags: {},
    editorialStatus: 'published',
    content: [
      {
        type: 'paragraph',
        text: 'Modern club academies increasingly emphasize academic graduation milestones alongside technical drills, recognizing that only a narrow fraction of youth prospects sign senior professional contracts.',
      },
      {
        type: 'heading',
        id: 'sleep-and-travel-limits',
        level: 2,
        text: 'Capping Tournament Travel',
      },
      {
        type: 'paragraph',
        text: 'Regional league scheduling preserves school attendance and family time during critical developmental years.',
      },
    ],
  },
  {
    id: 'art-sprt-4',
    slug: 'womens-professional-leagues-draw-landmark-stadium-investment',
    title: 'Dedicated Training Facilities Fuel Growth in Women’s Pro Leagues',
    excerpt:
      'Purpose-built club campuses and long-term broadcast partnerships are elevating matchday standards across global team sports.',
    categoryId: 'cat-sports',
    subcategoryId: 'sub-sports__sports-news',
    authorId: 'auth-maya-patel',
    tagSlugs: ['global-markets', 'athletic-science'],
    publishedAt: '2026-11-04T16:10:00Z',
    coverImage: {
      id: 'img-sprt-4',
      url: '/images/articles/sports-1.jpg',
      fallbackUrl: FALLBACK,
      alt: 'Athletics stadium prepared for international matchday competition',
      width: 1200,
      height: 800,
    },
    flags: {},
    editorialStatus: 'published',
    content: [
      {
        type: 'paragraph',
        text: 'Ownership groups are building standalone sports-science wings, recovery suites, and family-friendly stadiums tailored directly to women’s clubs.',
      },
      {
        type: 'heading',
        id: 'merchandise-and-matchday-economics',
        level: 2,
        text: 'Matchday Revenue Momentum',
      },
      {
        type: 'paragraph',
        text: 'Consistent weekend kickoff slots make it easier for supporters and families to build season-ticket routines.',
      },
    ],
  },
];
