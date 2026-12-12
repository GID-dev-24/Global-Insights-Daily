# Global Insights Daily

A complete, responsive, interactive digital editorial magazine and SEO utilities platform built with **Next.js 16 (App Router + Cache Components)**, **React 19**, **TypeScript**, and **Tailwind CSS v4**.

## Features

- **Editorial Magazine Homepage (`/`)**:
  - Top utility bar with date and interactive **Breaking News** ticker (previous, next, and pause/resume controls)
  - Desktop navigation with category dropdowns (`Business`, `Entertainment`, `Tech`, `Fashion`, `News`, `Tools`, `More`), prominent **Write for Us** CTA, and bottom-aligned header search bar with quick-topic links and live suggestions
  - Responsive mobile navigation drawer with search, primary links, SEO tools, and section directory
  - Asymmetric 4-story Featured Grid, reusable configuration-driven `CategorySection` layouts across all **17 editorial categories**, **Trending Now** sidebar, interactive **Sports** carousel, **Latest Posts** with Load More, **Fashion** sidebar, **Categories** directory with dynamic counts, and an 8-section *Across the Desk* digest
- **Full Editorial Routes**:
  - `/[slug]` — Article detail template with structured content blocks, automatic reading time, anchor table of contents, topic tags, share links + copy-link button, author biography, previous/next navigation, and related articles
  - `/category/[slug]` — Reusable category archive for all 17 categories with newest/oldest sorting and Load More
  - `/author/[slug]` & `/tag/[slug]` — Author profiles and topic tag archives
  - `/search?q=` — Local full-text search across titles, excerpts, categories, tags, and authors
  - `/write-for-us` — Contributor guidelines, accepted topics across all 17 categories, 4-step editorial review process, and accessible pitch submission form with `.pdf`/`.docx` validation (demo-only)
  - `/about-us`, `/contact-us`, `/privacy-policy`, `/terms`, `/sitemap.xml`, `/robots.txt`, and custom `not-found.tsx`
- **Free SEO Tools Hub (`/tools`)**:
  - `/tools/da-pa-checker` — Single & bulk URL checker for simulated Domain Authority, Page Authority, Spam Score, and referring domains with CSV export
  - `/tools/google-index-checker` — Bulk URL Google search diagnostics (Found in Google, Not Found in Search Results, Unable to Verify) with summary counts and CSV export
  - `/tools/website-traffic-checker` — Deterministic monthly visitor estimates, organic vs. paid traffic, traffic sources, top countries, and 6-month trend chart
  - `/tools/xml-sitemap-generator` — Local standards-compliant `sitemap.xml` preview, copy, and download with configurable change frequency, priority, and page limits

## Tech Stack

- **Framework**: Next.js `16.4.6` (App Router, Turbopack, `cacheComponents: true`, `partialPrefetching: true`)
- **UI & Styling**: React `19.3.0`, TypeScript (strict), Tailwind CSS `v4`, self-hosted **Poppins** font via `next/font/local`
- **Media**: Local 3:2 editorial imagery under `public/images/articles/` (documented in `IMAGE_CREDITS.md`)

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Quality Checks & Build

```bash
npx eslint .
npx tsc --noEmit
npm run build
```

### Automated Smoke Tests

From `web/` (with Playwright installed in workspace dependencies):

```bash
npm run build
node tests/smoke.mjs
```

## Project Structure

- `src/app/` — App Router pages, metadata, `sitemap.ts`, `robots.ts`, and `not-found.tsx`
- `src/components/` — Reusable UI primitives (`ui/`), header/footer/navigation (`layout/`), homepage blocks (`home/`), configurable `CategorySection` (`sections/`), article cards & reader (`articles/`), sidebar widgets (`sidebar/`), search (`search/`), and SEO tools (`tools/`)
- `src/config/` — Site settings, navigation config, and homepage layout config
- `src/content/` — Centralized typed datasets (17 categories, 8 authors, 24 tags, 54 editorial articles, Write for Us copy, and SEO tools catalog)
- `src/lib/content/` — CMS-ready asynchronous repository (`repository.ts`) using `'use cache'` + React `cache()`
- `src/lib/tools/` — Deterministic mock SEO service & CSV/XML generators (`seoService.ts`)
- `src/lib/seo/` — Metadata and JSON-LD structured data helpers (`NewsArticle`, `BreadcrumbList`)
- `src/types/` — TypeScript domain interfaces (`editorial.ts`, `tools.ts`)

## Future CMS & API Integration

- **Sanity CMS**: Replace the local dataset lookups inside `src/lib/content/repository.ts` with Sanity GROQ queries returning the existing domain interfaces (`ArticleSummary`, `ArticleDetail`, `CategoryWithCount`, `Author`, `Tag`, `WriteForUsPageContent`), map Portable Text to `ContentBlock[]`, and add `cdn.sanity.io` to `images.remotePatterns` in `next.config.ts`.
- **Live SEO APIs**: Replace the deterministic functions in `src/lib/tools/seoService.ts` with server-side API adapters without modifying any UI components.
- **Production Indexing**: Set `NEXT_PUBLIC_SITE_URL` in production to activate canonical URLs and enable indexing in `src/app/robots.ts`.
