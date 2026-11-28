import type { Category, Subcategory } from '@/types/editorial';

export const categories: Category[] = [
  {
    id: 'cat-tech',
    slug: 'tech',
    name: 'Tech',
    description:
      'In-depth reporting on artificial intelligence, cloud infrastructure, cybersecurity, software platforms, cryptocurrency, and consumer hardware.',
  },
  {
    id: 'cat-business',
    slug: 'business',
    name: 'Business',
    description:
      'Analysis of entrepreneurship, startups, corporate management, finance, FinTech, human resources, and small business operations.',
  },
  {
    id: 'cat-fashion',
    slug: 'fashion',
    name: 'Fashion',
    description:
      'Dispatches on menswear, womenswear, skincare, sustainable textiles, accessories, and contemporary style trends.',
  },
  {
    id: 'cat-health',
    slug: 'health',
    name: 'Health',
    description:
      'Evidence-informed features on mental health, preventive healthcare, nutrition, fitness, medical technology, and daily wellness.',
  },
  {
    id: 'cat-digital-marketing',
    slug: 'digital-marketing',
    name: 'Digital Marketing',
    description:
      'Practical guides to search engine optimization, content marketing, paid acquisition, analytics, branding, and conversion optimization.',
  },
  {
    id: 'cat-lifestyle',
    slug: 'lifestyle',
    name: 'Lifestyle',
    description:
      'Essays and practical guides covering home improvement, personal development, family life, sustainable living, and personal finance.',
  },
  {
    id: 'cat-travel',
    slug: 'travel',
    name: 'Travel',
    description:
      'Destination guides, rail and aviation dispatches, sustainable tourism, hospitality, and practical travel planning advice.',
  },
  {
    id: 'cat-education',
    slug: 'education',
    name: 'Education',
    description:
      'Coverage of higher education, online learning platforms, vocational training, scholarships, language study, and student resources.',
  },
  {
    id: 'cat-real-estate',
    slug: 'real-estate',
    name: 'Real Estate',
    description:
      'Reporting on residential and commercial property, urban architecture, construction, financing, interior design, and PropTech.',
  },
  {
    id: 'cat-food-recipe',
    slug: 'food-recipe',
    name: 'Food & Recipe',
    description:
      'Culinary guides, balanced recipes, plant-forward cooking, meal planning, kitchen equipment, and food industry reporting.',
  },
  {
    id: 'cat-sports',
    slug: 'sports',
    name: 'Sports',
    description:
      'Coverage of football, cricket, basketball, endurance running, athletic science, sports technology, and global competitions.',
  },
];

interface SubcategorySeed {
  parentCategoryId: string;
  parentSlug: string;
  items: Array<[slug: string, name: string]>;
}

const subcategorySeeds: SubcategorySeed[] = [
  {
    parentCategoryId: 'cat-tech',
    parentSlug: 'tech',
    items: [
      ['artificial-intelligence', 'Artificial Intelligence (AI)'],
      ['saas-software', 'SaaS & Software'],
      ['technology', 'Technology'],
      ['cybersecurity', 'Cybersecurity'],
      ['blockchain-web3', 'Blockchain & Web3'],
      ['cryptocurrency', 'Cryptocurrency'],
      ['apps-mobile-technology', 'Apps & Mobile Technology'],
      ['gadgets-electronics', 'Gadgets & Electronics'],
      ['cloud-computing', 'Cloud Computing'],
      ['gaming', 'Gaming'],
      ['data-science', 'Data Science'],
      ['it-services', 'IT Services'],
    ],
  },
  {
    parentCategoryId: 'cat-business',
    parentSlug: 'business',
    items: [
      ['entrepreneurship', 'Entrepreneurship'],
      ['startups', 'Startups'],
      ['finance-investment', 'Finance & Investment'],
      ['fintech', 'FinTech'],
      ['accounting-tax', 'Accounting & Tax'],
      ['insurance', 'Insurance'],
      ['business-management', 'Business Management'],
      ['human-resources', 'Human Resources (HR)'],
      ['leadership', 'Leadership'],
      ['small-business', 'Small Business'],
      ['b2b-services', 'B2B Services'],
      ['legal-services', 'Legal Services'],
    ],
  },
  {
    parentCategoryId: 'cat-fashion',
    parentSlug: 'fashion',
    items: [
      ['mens-fashion', "Men's Fashion"],
      ['womens-fashion', "Women's Fashion"],
      ['beauty-cosmetics', 'Beauty & Cosmetics'],
      ['skincare', 'Skincare'],
      ['haircare', 'Haircare'],
      ['luxury-fashion', 'Luxury Fashion'],
      ['jewelry-accessories', 'Jewelry & Accessories'],
      ['streetwear', 'Streetwear'],
      ['fashion-trends', 'Fashion Trends'],
      ['sustainable-fashion', 'Sustainable Fashion'],
    ],
  },
  {
    parentCategoryId: 'cat-health',
    parentSlug: 'health',
    items: [
      ['mental-health', 'Mental Health'],
      ['fitness-exercise', 'Fitness & Exercise'],
      ['nutrition-diet', 'Nutrition & Diet'],
      ['weight-loss', 'Weight Loss'],
      ['dental-health', 'Dental Health'],
      ['healthcare', 'Healthcare'],
      ['medical-technology', 'Medical Technology'],
      ['supplements', 'Supplements'],
      ['womens-health', "Women's Health"],
      ['mens-health', "Men's Health"],
      ['healthy-lifestyle', 'Healthy Lifestyle'],
      ['wellness', 'Wellness'],
    ],
  },
  {
    parentCategoryId: 'cat-digital-marketing',
    parentSlug: 'digital-marketing',
    items: [
      ['seo', 'Search Engine Optimization (SEO)'],
      ['ppc', 'Pay-Per-Click (PPC)'],
      ['social-media-marketing', 'Social Media Marketing'],
      ['content-marketing', 'Content Marketing'],
      ['email-marketing', 'Email Marketing'],
      ['affiliate-marketing', 'Affiliate Marketing'],
      ['influencer-marketing', 'Influencer Marketing'],
      ['online-advertising', 'Online Advertising'],
      ['ecommerce-marketing', 'E-commerce Marketing'],
      ['marketing-automation', 'Marketing Automation'],
      ['branding', 'Branding'],
      ['lead-generation', 'Lead Generation'],
      ['conversion-rate-optimization', 'Conversion Rate Optimization (CRO)'],
      ['local-seo', 'Local SEO'],
    ],
  },
  {
    parentCategoryId: 'cat-lifestyle',
    parentSlug: 'lifestyle',
    items: [
      ['home-improvement', 'Home Improvement'],
      ['home-decor', 'Home Decor'],
      ['relationships', 'Relationships'],
      ['parenting', 'Parenting'],
      ['personal-development', 'Personal Development'],
      ['self-improvement', 'Self Improvement'],
      ['pets-animals', 'Pets & Animals'],
      ['gardening', 'Gardening'],
      ['weddings', 'Weddings'],
      ['luxury-lifestyle', 'Luxury Lifestyle'],
      ['sustainable-living', 'Sustainable Living'],
      ['personal-finance', 'Personal Finance'],
    ],
  },
  {
    parentCategoryId: 'cat-travel',
    parentSlug: 'travel',
    items: [
      ['travel-guides', 'Travel Guides'],
      ['adventure-travel', 'Adventure Travel'],
      ['luxury-travel', 'Luxury Travel'],
      ['budget-travel', 'Budget Travel'],
      ['hotels-resorts', 'Hotels & Resorts'],
      ['airlines-aviation', 'Airlines & Aviation'],
      ['travel-tips', 'Travel Tips'],
      ['solo-travel', 'Solo Travel'],
      ['family-travel', 'Family Travel'],
      ['tourism', 'Tourism'],
      ['destination-guides', 'Destination Guides'],
      ['car-rentals', 'Car Rentals'],
    ],
  },
  {
    parentCategoryId: 'cat-education',
    parentSlug: 'education',
    items: [
      ['online-education', 'Online Education'],
      ['e-learning', 'E-learning'],
      ['higher-education', 'Higher Education'],
      ['study-abroad', 'Study Abroad'],
      ['career-development', 'Career Development'],
      ['professional-training', 'Professional Training'],
      ['educational-technology', 'Educational Technology'],
      ['scholarships', 'Scholarships'],
      ['language-learning', 'Language Learning'],
      ['student-resources', 'Student Resources'],
      ['online-courses', 'Online Courses'],
    ],
  },
  {
    parentCategoryId: 'cat-real-estate',
    parentSlug: 'real-estate',
    items: [
      ['residential-real-estate', 'Residential Real Estate'],
      ['commercial-real-estate', 'Commercial Real Estate'],
      ['property-investment', 'Property Investment'],
      ['property-management', 'Property Management'],
      ['real-estate-marketing', 'Real Estate Marketing'],
      ['mortgage-loans', 'Mortgage & Loans'],
      ['interior-design', 'Interior Design'],
      ['architecture', 'Architecture'],
      ['construction', 'Construction'],
      ['home-buying-selling', 'Home Buying & Selling'],
      ['proptech', 'Property Technology (PropTech)'],
    ],
  },
  {
    parentCategoryId: 'cat-food-recipe',
    parentSlug: 'food-recipe',
    items: [
      ['healthy-recipes', 'Healthy Recipes'],
      ['vegan-vegetarian', 'Vegan & Vegetarian'],
      ['food-nutrition', 'Food & Nutrition'],
      ['baking-desserts', 'Baking & Desserts'],
      ['restaurant-business', 'Restaurant Business'],
      ['cooking-tips', 'Cooking Tips'],
      ['kitchen-appliances', 'Kitchen Appliances'],
      ['food-reviews', 'Food Reviews'],
      ['drinks-beverages', 'Drinks & Beverages'],
      ['meal-planning', 'Meal Planning'],
      ['organic-food', 'Organic Food'],
    ],
  },
  {
    parentCategoryId: 'cat-sports',
    parentSlug: 'sports',
    items: [
      ['football', 'Football'],
      ['cricket', 'Cricket'],
      ['basketball', 'Basketball'],
      ['fitness-training', 'Fitness & Training'],
      ['sports-nutrition', 'Sports Nutrition'],
      ['sports-technology', 'Sports Technology'],
      ['sports-news', 'Sports News'],
      ['outdoor-sports', 'Outdoor Sports'],
      ['cycling', 'Cycling'],
      ['running', 'Running'],
      ['martial-arts', 'Martial Arts'],
      ['sports-equipment', 'Sports Equipment'],
    ],
  },
];

const parentNameById = new Map(categories.map((c) => [c.id, c.name]));

export const subcategories: Subcategory[] = subcategorySeeds.flatMap((group) => {
  const parentName = parentNameById.get(group.parentCategoryId) ?? group.parentSlug;
  return group.items.map(([slug, name]) => ({
    id: `sub-${group.parentSlug}__${slug}`,
    parentCategoryId: group.parentCategoryId,
    slug,
    name,
    description: `Articles, practical guides, and editorial coverage on ${name} within the ${parentName} section.`,
  }));
});
