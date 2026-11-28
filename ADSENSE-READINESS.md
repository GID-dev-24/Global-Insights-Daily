# Google AdSense Technical Readiness & Editorial Review Guide

This document explains the technical AdSense scaffolding implemented in `web/`, what remains disabled by default, and what the site owner must configure with real production credentials and original editorial content before applying for Google AdSense review.

> **Important**: Technical readiness does **not** guarantee Google AdSense approval. Google reviews live production domains for original high-value content, real editorial authorship, clear user value, traffic/policy compliance, and valid consent management.

---

## 1. Environment Configuration (`web/.env.example`)

Copy `web/.env.example` to `web/.env.local` (or configure the environment variables on your hosting provider):

```env
NEXT_PUBLIC_SITE_URL=https://globalinsightsdaily.com
NEXT_PUBLIC_EDITORIAL_EMAIL=editorial@globalinsightsdaily.com
NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION=
NEXT_PUBLIC_ADSENSE_PUBLISHER_ID=
NEXT_PUBLIC_ADSENSE_CONSENT_READY=false
```

### Variable Behavior

- **`NEXT_PUBLIC_SITE_URL`**: Sets canonical URLs, Open Graph URLs, `/robots.txt` sitemap URL, and `/sitemap.xml` links.
- **`NEXT_PUBLIC_EDITORIAL_EMAIL`**: When set, `/write-for-us` and `/contact-us` display the live editorial submission `mailto:` link. When unset, no fake email address is invented; visitors see an honest availability notice directing them to the contact page.
- **`NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION`**: Emits `<meta name="google-site-verification" ...>` in `<head>` when populated.
- **`NEXT_PUBLIC_ADSENSE_PUBLISHER_ID`** (e.g., `ca-pub-1234567890123456`):
  - Populates `<meta name="google-adsense-account" ...>` in `<head>` when set.
  - Populates `web/src/app/ads.txt/route.ts` with `google.com, pub-1234567890123456, DIRECT, f08c47fec0942fa0`.
  - When left blank, `/ads.txt` serves a clean `200 OK` (`text/plain; charset=utf-8`) placeholder comment (`# Publisher record pending configuration`) so bots receive no 404 or fabricated publisher ID.
- **`NEXT_PUBLIC_ADSENSE_CONSENT_READY`**:
  - Must stay `false` until a **Google-certified Consent Management Platform (CMP)** (supporting IAB TCF v2.2 for EEA, UK, and Switzerland users) is integrated.
  - While `false`, `<AdSlot />` renders `null` (no empty gray ad placeholders, no Google ad script injected, no layout shift).

---

## 2. Consent Management & EEA/UK/Switzerland Compliance

`src/components/layout/CookieConsentBanner.tsx` provides a lightweight informational notice (`localStorage`) explaining cookies and linking to `/privacy-policy` and `/cookie-policy`. It explicitly does **not** claim to be a Google-certified CMP.

Before serving personalized or non-personalized AdSense ads to visitors in the EEA, UK, or Switzerland:
1. Enable **Google Privacy & Messaging** inside your AdSense dashboard (or integrate a Google-certified third-party TCF v2.2 CMP).
2. Load the certified CMP script before AdSense ad tags fire.
3. Only then set `NEXT_PUBLIC_ADSENSE_CONSENT_READY=true` and `NEXT_PUBLIC_ADSENSE_PUBLISHER_ID=ca-pub-...`.

---

## 3. Technical SEO & Crawler Architecture

- **Category Taxonomy**: `11` parent categories and `129` subcategories defined in `src/content/categories.ts` and dynamically served via `/category/[slug]` and `/category/[slug]/[subcategorySlug]`.
- **Legacy Redirects**: `next.config.ts` permanently redirects replaced slugs:
  - `/category/artificial-intelligence` -> `/category/tech/artificial-intelligence`
  - `/category/crypto` -> `/category/tech/cryptocurrency`
  - `/category/gaming` -> `/category/tech/gaming`
- **Excluded / Removed Categories**: Unrelated obsolete categories (`/category/celebrity`, `/category/entertainment`, `/category/biography`, `/category/news`, etc.) return HTTP `404` rather than misleading soft-redirects to `/`.
- **Robots & Sitemap Hygiene**:
  - `/robots.txt` allows crawling public editorial pages and blocks `/api/` and `/search` query variants while advertising `Sitemap: <siteUrl>/sitemap.xml`.
  - `/sitemap.xml` includes only live published content routes: homepage, substantive static editorial/legal pages (`/about-us`, `/contact-us`, `/write-for-us`, `/editorial-policy`, `/corrections-policy`, `/disclaimer`, `/privacy-policy`, `/cookie-policy`, `/terms`), active non-empty parent category archives, non-empty subcategory archives, active author archives, and `published` articles.
  - `/tools/*` (demo SEO utilities) are marked `<meta name="robots" content="noindex, nofollow">` and excluded from `/sitemap.xml` so thin simulated tool pages do not dilute crawl budget or trigger thin-content flags during AdSense review.

---

## 4. Honest Content & Editorial Audit (Current MVP State)

Before submitting a live domain for Google AdSense review, address the following known demo-content items:

1. **Sample / Demo Editorial Catalog**:
   - Currently `48` articles are marked `editorialStatus: 'published'` across the `11` parent categories, and `13` uncategorizable articles from obsolete beats remain marked `editorialStatus: 'needs_review'` (excluded from public listings, search, and sitemap).
   - Several subcategories (`129` total) currently have `0` published articles; they render gracefully with an empty-state notice and are excluded from `/sitemap.xml`. Populate priority subcategories with substantial original reporting (ideally `1,000+` words each) or limit navigation links to populated beats before domain submission.
2. **Demo Author Profiles**:
   - `11` distinct demo author profiles (`isDemoProfile: true`, one isolated strictly per parent category) exist in `src/content/authors.ts`. Replace these with verified real contributors, real headshots, and genuine editorial credentials before going live.
3. **Contact & Guest Submission Email**:
   - Configure `NEXT_PUBLIC_EDITORIAL_EMAIL` with a working, monitored domain email (e.g., `editorial@globalinsightsdaily.com`) and verify inbound delivery on `/contact-us` and `/write-for-us`.
4. **Demo Interactive Tools (`/tools/*`)**:
   - The four SEO tools currently use simulated local data and are clearly labeled as Demo Tools (`noindex`). Either replace them with genuine server/API implementations or remove them prior to monetization review if you prefer a pure publication footprint.

---

## 5. Pre-Submission Verification Checklist

Run these checks locally before deployment:

```bash
cd web
npm run validate:content
npx next typegen
npx eslint .
npx tsc --noEmit
npm run build
```

Verify live endpoints on your production domain:
- `GET /ads.txt` returns `200 OK` with `text/plain` and your real `pub-...` ID.
- `GET /robots.txt` returns `200 OK` pointing to your production `/sitemap.xml`.
- `GET /sitemap.xml` lists only real, indexable `200 OK` pages (no `404`s, no `noindex` tool routes, no empty subcategories).
- Footer links work for all `9` required pages: `/about-us`, `/contact-us`, `/write-for-us`, `/editorial-policy`, `/corrections-policy`, `/disclaimer`, `/privacy-policy`, `/cookie-policy`, and `/terms`.
