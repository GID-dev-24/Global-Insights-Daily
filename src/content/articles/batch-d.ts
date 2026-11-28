import type { Article } from '@/types/editorial';

const FALLBACK = '/images/fallback-editorial.svg';

export const articlesBatchD: Article[] = [
  // ================= DIGITAL MARKETING (3 published) =================
  {
    id: 'art-dm-1',
    slug: 'technical-seo-audits-for-editorial-publications',
    title: 'Technical SEO Audits for Editorial Publications: A Practical Checklist',
    excerpt:
      'Clean URL hierarchies, accurate XML sitemaps, structured breadcrumbs, and fast Core Web Vitals keep large content archives discoverable.',
    categoryId: 'cat-digital-marketing',
    subcategoryId: 'sub-digital-marketing__seo',
    authorId: 'auth-nadia-osei',
    tagSlugs: ['data-infrastructure', 'editorial-notes'],
    publishedAt: '2026-11-26T08:15:00Z',
    coverImage: {
      id: 'img-dm-1',
      url: '/images/articles/blog-1.jpg',
      fallbackUrl: FALLBACK,
      alt: 'Editorial publication layout and search architecture blueprint',
      width: 1200,
      height: 800,
    },
    flags: { isFeatured: true, isTrending: true },
    editorialStatus: 'published',
    content: [
      {
        type: 'paragraph',
        text: 'As digital magazines grow past dozens of categories and hundreds of archived articles, crawl efficiency depends on disciplined site architecture rather than short-term tricks.',
      },
      {
        type: 'heading',
        id: 'canonical-and-sitemap-hygiene',
        level: 2,
        text: 'Canonical URL and Sitemap Hygiene',
      },
      {
        type: 'paragraph',
        text: 'Every indexable article and category archive should expose a self-referencing canonical link when hosted in production, while thin search result pages and internal tools remain excluded from XML sitemaps.',
      },
      {
        type: 'list',
        items: [
          'Include only substantive, published URLs inside sitemap.xml.',
          'Use permanent 301 redirects when consolidating retired categories.',
          'Validate structured BreadcrumbList and Article schema against visible page text.',
        ],
      },
    ],
  },
  {
    id: 'art-dm-2',
    slug: 'building-first-party-newsletter-retention-loops',
    title: 'Building First-Party Newsletter Retention Loops Without Clickbait',
    excerpt:
      'Consistent weekly digests, clear subject lines, and respectful unsubscribe options outperform aggressive popups over twelve-month cohorts.',
    categoryId: 'cat-digital-marketing',
    subcategoryId: 'sub-digital-marketing__email-marketing',
    authorId: 'auth-nadia-osei',
    tagSlugs: ['editorial-notes', 'workplace-culture'],
    publishedAt: '2026-11-20T12:15:00Z',
    coverImage: {
      id: 'img-dm-2',
      url: '/images/articles/business-2.jpg',
      fallbackUrl: FALLBACK,
      alt: 'Editorial strategy team reviewing reader engagement metrics',
      width: 1200,
      height: 800,
    },
    flags: {},
    editorialStatus: 'published',
    content: [
      {
        type: 'paragraph',
        text: 'Independent publishers increasingly rely on direct reader newsletters to insulate traffic from social algorithm swings. Retention improves when readers know precisely what a weekly briefing delivers.',
      },
      {
        type: 'heading',
        id: 'clarity-over-artificial-urgency',
        level: 2,
        text: 'Clarity Over Artificial Urgency',
      },
      {
        type: 'paragraph',
        text: 'Plain-language subject lines that summarize the lead story earn steadier open rates across quarters than sensational phrasing.',
      },
    ],
  },
  {
    id: 'art-dm-3',
    slug: 'measuring-editorial-conversion-rate-optimization-ethically',
    title: 'Measuring Content Conversion Paths Without Dark Patterns',
    excerpt:
      'Clear navigation, fast mobile page loads, and transparent calls to action raise reader engagement while protecting long-term trust.',
    categoryId: 'cat-digital-marketing',
    subcategoryId: 'sub-digital-marketing__conversion-rate-optimization',
    authorId: 'auth-nadia-osei',
    tagSlugs: ['data-infrastructure', 'craftsmanship'],
    publishedAt: '2026-11-12T15:10:00Z',
    coverImage: {
      id: 'img-dm-3',
      url: '/images/articles/crypto-1.jpg',
      fallbackUrl: FALLBACK,
      alt: 'Clean analytical charts displaying conversion flow trends',
      width: 1200,
      height: 800,
    },
    flags: {},
    editorialStatus: 'published',
    content: [
      {
        type: 'paragraph',
        text: 'Conversion optimization for content sites begins with removing friction: readable fonts, minimal layout shift, and honest button labels outperform deceptive overlays.',
      },
      {
        type: 'heading',
        id: 'mobile-first-navigation-clarity',
        level: 2,
        text: 'Mobile-First Navigation Clarity',
      },
      {
        type: 'paragraph',
        text: 'When smartphone readers can scan subheadings and reach related guides in one tap, session depth rises organically.',
      },
    ],
  },

  // ================= FOOD & RECIPE (3 published) =================
  {
    id: 'art-food-1',
    slug: 'mediterranean-whole-grain-bowls-for-weeknight-meal-planning',
    title: 'Mediterranean Whole-Grain Bowls for Simple Weeknight Meal Planning',
    excerpt:
      'Batch-cooked farro, roasted seasonal vegetables, olive oil dressings, and crisp greens turn thirty-minute dinners into balanced staples.',
    categoryId: 'cat-food-recipe',
    subcategoryId: 'sub-food-recipe__healthy-recipes',
    authorId: 'auth-camille-laurent',
    tagSlugs: ['wellness', 'preventive-care'],
    publishedAt: '2026-11-25T11:20:00Z',
    coverImage: {
      id: 'img-food-1',
      url: '/images/articles/health-1.jpg',
      fallbackUrl: FALLBACK,
      alt: 'Fresh greens, olives, tomatoes, whole grains, and olive oil on stone table',
      width: 1200,
      height: 800,
    },
    flags: { isBreaking: true, isTrending: true },
    editorialStatus: 'published',
    content: [
      {
        type: 'paragraph',
        text: 'Weeknight cooking becomes far easier when grains, legumes, and bright herb dressings are prepped on Sunday so assembly takes less than ten minutes after work.',
      },
      {
        type: 'heading',
        id: 'balancing-texture-and-acidity',
        level: 2,
        text: 'Balancing Texture and Acidity',
      },
      {
        type: 'paragraph',
        text: 'Pairing chewy whole grains like farro or barley with toasted walnuts, lemon zest, and crisp leafy greens keeps leftovers vibrant through Thursday.',
      },
      {
        type: 'list',
        items: [
          'Simmer two cups of rinsed farro in lightly salted water until tender yet firm.',
          'Whisk extra-virgin olive oil with fresh lemon juice, garlic, and dried oregano.',
          'Store greens separately from warm grains until ready to plate.',
        ],
      },
    ],
  },
  {
    id: 'art-food-2',
    slug: 'sunday-batch-prep-framework-for-busy-households',
    title: 'A Two-Hour Sunday Batch-Prep Framework for Busy Households',
    excerpt:
      'Roasting two sheet pans of vegetables alongside one versatile soup base cuts weekday food waste and takeout reliance.',
    categoryId: 'cat-food-recipe',
    subcategoryId: 'sub-food-recipe__meal-planning',
    authorId: 'auth-camille-laurent',
    tagSlugs: ['wellness', 'sustainable-design'],
    publishedAt: '2026-11-18T10:40:00Z',
    coverImage: {
      id: 'img-food-2',
      url: '/images/articles/health-1.jpg',
      fallbackUrl: FALLBACK,
      alt: 'Fresh Mediterranean produce prepped for weekly cooking',
      width: 1200,
      height: 800,
    },
    flags: {},
    editorialStatus: 'published',
    content: [
      {
        type: 'paragraph',
        text: 'Effective meal planning does not require eating identical lunches five days in a row. Preparing modular building blocks lets home cooks mix flavors effortlessly.',
      },
      {
        type: 'heading',
        id: 'modular-ingredients-over-rigid-menus',
        level: 2,
        text: 'Modular Ingredients Over Rigid Menus',
      },
      {
        type: 'paragraph',
        text: 'Roasted root vegetables work equally well tucked into warm grain bowls on Tuesday or folded into quick omelets on Thursday morning.',
      },
    ],
  },
  {
    id: 'art-food-3',
    slug: 'essential-cast-iron-and-stainless-skillet-care-guide',
    title: 'Essential Cast-Iron and Stainless-Steel Skillet Care for Home Cooks',
    excerpt:
      'Simple heat control, deglazing habits, and thin oil seasoning keep durable uncoated cookware nonstick for generations.',
    categoryId: 'cat-food-recipe',
    subcategoryId: 'sub-food-recipe__cooking-tips',
    authorId: 'auth-camille-laurent',
    tagSlugs: ['craftsmanship', 'sustainable-design'],
    publishedAt: '2026-11-09T14:20:00Z',
    coverImage: {
      id: 'img-food-3',
      url: '/images/articles/lifestyle-1.jpg',
      fallbackUrl: FALLBACK,
      alt: 'Warm home kitchen and dining setting',
      width: 1200,
      height: 800,
    },
    flags: {},
    editorialStatus: 'published',
    content: [
      {
        type: 'paragraph',
        text: 'Unlike disposable coated pans that degrade after two years of high heat, heavy cast-iron and clad stainless skillets improve with straightforward daily technique.',
      },
      {
        type: 'heading',
        id: 'preheating-before-adding-oil',
        level: 2,
        text: 'Preheating Before Adding Oil',
      },
      {
        type: 'paragraph',
        text: 'Giving a stainless skillet two minutes on medium heat before swirling in oil prevents proteins from sticking and produces clean pan sauces.',
      },
    ],
  },
];
