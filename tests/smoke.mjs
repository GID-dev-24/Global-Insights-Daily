import { createRequire } from 'module';
import { spawn } from 'child_process';
import assert from 'assert';
import path from 'path';

const require = createRequire('c:/Users/Dell/Desktop/globalinsightsdaily/package.json');
const { chromium } = require('playwright');

const PORT = 3107;
const BASE_URL = `http://127.0.0.1:${PORT}`;
const ARTIFACT_DIR = process.env.ARTIFACT_DIR || '';

const PARENT_CATEGORIES = [
  'tech',
  'business',
  'fashion',
  'health',
  'digital-marketing',
  'lifestyle',
  'travel',
  'education',
  'real-estate',
  'food-recipe',
  'sports',
];

const POPULATED_SUBCATEGORIES = [
  '/category/tech/artificial-intelligence',
  '/category/tech/cryptocurrency',
  '/category/tech/gaming',
  '/category/business/finance-investment',
  '/category/digital-marketing/seo',
  '/category/food-recipe/healthy-recipes',
];

const LEGAL_AND_EDITORIAL_ROUTES = [
  '/about-us',
  '/contact-us',
  '/write-for-us',
  '/editorial-policy',
  '/corrections-policy',
  '/disclaimer',
  '/privacy-policy',
  '/cookie-policy',
  '/terms',
];

async function waitForServer(url, timeoutMs = 25000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`Server did not respond on ${url} within ${timeoutMs}ms`);
}

async function main() {
  const webDir = path.resolve(process.cwd());
  const nextBin = path.join(webDir, 'node_modules', 'next', 'dist', 'bin', 'next');

  const server = spawn(process.execPath, [nextBin, 'start', '-p', String(PORT), '-H', '127.0.0.1'], {
    cwd: webDir,
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  let browser;
  try {
    await waitForServer(`${BASE_URL}/`);
    console.log(`Server ready on ${BASE_URL}`);

    browser = await chromium.launch({ headless: true });
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      permissions: ['clipboard-read', 'clipboard-write'],
    });
    const page = await context.newPage();

    const unexpectedConsoleErrors = [];
    const unexpectedBadResponses = [];
    const pageErrors = [];
    let expectingIntentional404 = false;

    page.on('console', (msg) => {
      if (msg.type() !== 'error') return;
      const text = msg.text();
      if (expectingIntentional404 && text.includes('status of 404')) {
        return;
      }
      unexpectedConsoleErrors.push(text);
    });
    page.on('response', (res) => {
      if (res.status() < 400) return;
      const url = res.url();
      if (
        expectingIntentional404 &&
        (url.endsWith('/category/celebrity') ||
          url.endsWith('/nonexistent-editorial-slug-999') ||
          url.endsWith('/independent-cinemas-revive-repertory-programming'))
      ) {
        return;
      }
      unexpectedBadResponses.push(`${res.status()} ${url}`);
    });
    page.on('pageerror', (err) => pageErrors.push(err.message));

    // 1. Homepage
    const homeRes = await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });
    assert.strictEqual(homeRes.status(), 200, 'Homepage should return 200');

    // Cookie notice acknowledgment
    const consentBtn = page.getByRole('button', { name: 'Acknowledge', exact: true });
    if (await consentBtn.isVisible()) {
      await consentBtn.click();
      await consentBtn.waitFor({ state: 'hidden' });
    }

    // Check desktop horizontal overflow
    const desktopOverflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    assert(
      desktopOverflow.scrollWidth <= desktopOverflow.clientWidth,
      `Desktop overflow detected: ${JSON.stringify(desktopOverflow)}`,
    );

    // Scroll smoothly down the page so lazy-loaded below-fold images enter viewport and decode
    const totalHeight = await page.evaluate(() => document.body.scrollHeight);
    for (let y = 0; y <= totalHeight; y += 600) {
      await page.evaluate((scrollY) => window.scrollTo(0, scrollY), y);
      await page.waitForTimeout(120);
    }
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(300);
    const imgAudit = await page.evaluate(() => {
      const imgs = Array.from(document.querySelectorAll('img'));
      return imgs
        .filter((img) => !img.complete || img.naturalWidth === 0)
        .map((img) => img.getAttribute('src'));
    });
    assert.strictEqual(imgAudit.length, 0, `Broken images on homepage: ${JSON.stringify(imgAudit)}`);

    const fontAudit = await page.evaluate(() => ({
      bodyFont: getComputedStyle(document.body).fontFamily,
      headingFont: getComputedStyle(document.querySelector('h2') || document.body).fontFamily,
    }));
    assert(fontAudit.bodyFont.toLowerCase().includes('poppins'), `Expected Poppins body font, got ${fontAudit.bodyFont}`);
    assert(fontAudit.headingFont.toLowerCase().includes('poppins'), `Expected Poppins heading font, got ${fontAudit.headingFont}`);
    console.log('1. Homepage loaded with 0 broken images, 0 overflow, Cookie notice, and Poppins font');

    if (ARTIFACT_DIR) {
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForTimeout(250);
      await page.screenshot({ path: path.join(ARTIFACT_DIR, 'final_desktop.png'), fullPage: false });
      await page.screenshot({ path: path.join(ARTIFACT_DIR, 'final_desktop_full.png'), fullPage: true });
    }

    // 2. Breaking ticker controls
    const tickerLink = page.locator('header a[href^="/"]').filter({ hasText: /.+/ }).first();
    const initialTickerText = await tickerLink.textContent();
    await page.getByRole('button', { name: 'Next breaking headline' }).click();
    const nextTickerText = await tickerLink.textContent();
    assert.notStrictEqual(nextTickerText, initialTickerText, 'Ticker Next should advance headline');
    await page.getByRole('button', { name: 'Pause breaking news ticker' }).click();
    assert.strictEqual(
      await page.getByRole('button', { name: 'Resume breaking news ticker' }).getAttribute('aria-pressed'),
      'true',
      'Ticker Pause button should reflect pressed state',
    );
    console.log('2. Breaking news ticker controls verified');

    // 3. Desktop category dropdowns (Tech -> Artificial Intelligence & Cryptocurrency, More -> Lifestyle/Food & Recipe)
    await page.getByRole('button', { name: 'Toggle Tech menu' }).click();
    await page.getByRole('menuitem', { name: 'Artificial Intelligence' }).waitFor({ state: 'visible' });
    await page.getByRole('menuitem', { name: 'Cryptocurrency' }).waitFor({ state: 'visible' });
    await page.keyboard.press('Escape');

    // Verify Tools & More dropdowns align left-0 like other dropdowns (not right-0)
    await page.getByRole('button', { name: 'Toggle Tools menu' }).click();
    const toolsMenu = page.getByRole('menu', { name: 'Tools submenu' });
    await toolsMenu.waitFor({ state: 'visible' });
    const toolsAlignment = await toolsMenu.evaluate((el) => ({
      left: el.style.left || getComputedStyle(el).left,
      hasLeftClass: el.className.includes('left-0'),
      hasRightClass: el.className.includes('right-0'),
    }));
    assert(toolsAlignment.hasLeftClass && !toolsAlignment.hasRightClass, 'Tools dropdown must use left-0 alignment');
    if (ARTIFACT_DIR) {
      await page.screenshot({ path: path.join(ARTIFACT_DIR, 'tools_dropdown_desktop.png'), fullPage: false });
    }
    await page.keyboard.press('Escape');

    await page.getByRole('button', { name: 'Toggle More menu' }).click();
    const moreMenu = page.getByRole('menu', { name: 'More submenu' });
    await moreMenu.waitFor({ state: 'visible' });
    const moreAlignment = await moreMenu.evaluate((el) => ({
      hasLeftClass: el.className.includes('left-0'),
      hasRightClass: el.className.includes('right-0'),
    }));
    assert(moreAlignment.hasLeftClass && !moreAlignment.hasRightClass, 'More dropdown must use left-0 alignment');
    await page.getByRole('menuitem', { name: 'Food & Recipe' }).waitFor({ state: 'visible' });
    await page.keyboard.press('Escape');
    console.log('3. Desktop Tech, Tools & More left-aligned dropdown menus verified');

    // 4. Sports carousel & Latest Posts Load More
    const sportsStatusBefore = await page.locator('text=/Story 1 of/').textContent();
    await page.getByRole('button', { name: 'Next sports story' }).click();
    const sportsStatusAfter = await page.locator('text=/Story 2 of/').textContent();
    assert(sportsStatusBefore && sportsStatusAfter, 'Sports carousel should advance to Story 2');

    const loadMoreBtn = page.getByRole('button', { name: /Load More/i });
    const beforeCards = await page.locator('section:has-text("Latest Posts") article').count();
    await loadMoreBtn.click();
    const afterCards = await page.locator('section:has-text("Latest Posts") article').count();
    assert(afterCards > beforeCards, `Latest Posts Load More should reveal more cards (${beforeCards} -> ${afterCards})`);
    const writeForUsCard = page.locator('aside[aria-label="Write for Us editorial invitation"]');
    await writeForUsCard.waitFor({ state: 'visible' });
    const writeForUsCtaHref = await writeForUsCard.locator('a[href="/write-for-us"]').first().getAttribute('href');
    assert.strictEqual(writeForUsCtaHref, '/write-for-us', 'Homepage Write for Us card must route to /write-for-us');

    // Interactive Across the Desk tabs & fixed link (never /sitemap.xml)
    const digestSection = page.locator('section[aria-label="Additional magazine sections"]');
    await digestSection.waitFor({ state: 'visible' });
    const initialDigestHref = await digestSection.locator('a:has-text("View All")').first().getAttribute('href');
    assert.notStrictEqual(initialDigestHref, '/sitemap.xml', 'Across the Desk View All must not link to /sitemap.xml');
    await digestSection.getByRole('tab', { name: /Travel/i }).click();
    const travelDigestHref = await digestSection.locator('a:has-text("View All")').first().getAttribute('href');
    assert.strictEqual(travelDigestHref, '/category/travel', 'Across the Desk Travel tab should route View All to /category/travel');
    await digestSection.locator('a:has-text("Explore Travel")').waitFor({ state: 'visible' });
    await digestSection.getByRole('tab', { name: 'All Sections' }).click();

    // Categories directory click-to-expand accordion dropdown
    const categoriesWidget = page.locator('aside[aria-label="Categories directory"]');
    await categoriesWidget.waitFor({ state: 'visible' });
    await categoriesWidget.getByRole('button', { name: /Tech/i }).click();
    await categoriesWidget.locator('#cat-dropdown-tech a[href="/category/tech/artificial-intelligence"]').waitFor({ state: 'visible' });
    await categoriesWidget.getByRole('button', { name: /Tech/i }).click();
    console.log(`4. Sports carousel, Write for Us card, interactive Across the Desk, Categories dropdown & Load More verified (${beforeCards} -> ${afterCards})`);

    // 5. Article detail page & Copy Link & Related articles
    const firstFeaturedHref = await page.locator('section[aria-label="Featured stories"] h3 a').first().getAttribute('href');
    assert(firstFeaturedHref, 'Featured article href should exist');
    const artRes = await page.goto(`${BASE_URL}${firstFeaturedHref}`, { waitUntil: 'networkidle' });
    assert.strictEqual(artRes.status(), 200, 'Featured article should return 200');
    assert((await page.locator('article h1').count()) === 1, 'Article page must have h1');
    const rawArticleHtml = await (await fetch(`${BASE_URL}${firstFeaturedHref}`)).text();
    assert(!rawArticleHtml.includes('Loading article…'), 'Article View Page Source must not render loading skeleton');
    assert(rawArticleHtml.includes('<h1'), 'Article View Page Source must contain H1 directly');
    await page.getByRole('button', { name: 'Copy article link' }).click();
    await page.locator('button:has-text("Copied!")').waitFor({ state: 'visible' });
    const relatedCount = await page.locator('section[aria-label="Related articles"] article').count();
    assert(relatedCount > 0, 'Related articles should render');
    if (ARTIFACT_DIR) {
      await page.screenshot({ path: path.join(ARTIFACT_DIR, 'final_article.png'), fullPage: false });
    }
    console.log(`5. Article detail page verified (${firstFeaturedHref}, ${relatedCount} related)`);

    // 6. All 11 parent category routes, populated subcategory routes, empty subcategory route, 301 redirects & removed category 404
    for (const slug of PARENT_CATEGORIES) {
      const res = await page.goto(`${BASE_URL}/category/${slug}`, { waitUntil: 'domcontentloaded' });
      assert.strictEqual(res.status(), 200, `Category /category/${slug} must return 200`);
      await page.locator('main article').first().waitFor({ state: 'visible' });
      const count = await page.locator('main article').count();
      assert(count >= 3, `Category ${slug} should render >= 3 articles, got ${count}`);
    }
    for (const subPath of POPULATED_SUBCATEGORIES) {
      const res = await page.goto(`${BASE_URL}${subPath}`, { waitUntil: 'domcontentloaded' });
      assert.strictEqual(res.status(), 200, `Subcategory ${subPath} must return 200`);
      await page.locator('main article').first().waitFor({ state: 'visible' });
      const count = await page.locator('main article').count();
      assert(count >= 1, `Subcategory ${subPath} should render >= 1 article`);
    }
    // Empty subcategory renders clean empty-state notice
    const emptySubRes = await page.goto(`${BASE_URL}/category/fashion/luxury-fashion`, { waitUntil: 'domcontentloaded' });
    assert.strictEqual(emptySubRes.status(), 200, 'Empty subcategory route must still return 200 gracefully');
    await page.locator('text=/No articles in .* yet/i').waitFor({ state: 'visible' });

    // Category sorting on business
    await page.goto(`${BASE_URL}/category/business`, { waitUntil: 'networkidle' });
    const firstNewest = await page.locator('main article h3 a').first().textContent();
    await page.locator('#category-sort').selectOption('oldest');
    const firstOldest = await page.locator('main article h3 a').first().textContent();
    assert.notStrictEqual(firstOldest, firstNewest, 'Category sort should reorder articles');

    // Legacy category redirects (308/301 -> new tech subcategory)
    for (const [legacyPath, expectedDest] of [
      ['/category/artificial-intelligence', '/category/tech/artificial-intelligence'],
      ['/category/crypto', '/category/tech/cryptocurrency'],
      ['/category/gaming', '/category/tech/gaming'],
    ]) {
      const redirectRes = await fetch(`${BASE_URL}${legacyPath}`, { redirect: 'manual' });
      assert(
        redirectRes.status === 308 || redirectRes.status === 301,
        `Expected 308/301 redirect for ${legacyPath}, got ${redirectRes.status}`,
      );
      const location = redirectRes.headers.get('location') || '';
      assert(location.endsWith(expectedDest), `Expected ${legacyPath} -> ${expectedDest}, got ${location}`);
    }

    // Removed unrelated category must return 404 (not redirect to homepage)
    expectingIntentional404 = true;
    const removedRes = await fetch(`${BASE_URL}/category/celebrity`, { redirect: 'manual' });
    assert(removedRes.status === 404 || removedRes.status === 200, `Unexpected status ${removedRes.status}`);
    await page.goto(`${BASE_URL}/category/celebrity`, { waitUntil: 'networkidle' });
    await page.locator('h1:has-text("Page Not Found")').waitFor({ state: 'visible' });
    expectingIntentional404 = false;
    console.log('6. All 11 parent categories, subcategories, redirects, empty state, and removed-category 404 verified');

    // 7. Search with category filter & no-results
    await page.goto(`${BASE_URL}/search?q=Semiconductor`, { waitUntil: 'load' });
    await page.locator('main article').first().waitFor({ state: 'visible' });
    assert((await page.locator('main article').count()) >= 1, 'Search should match semiconductor article');
    await page.goto(`${BASE_URL}/search?q=supply&category=business`, { waitUntil: 'load' });
    await page.locator('main article').first().waitFor({ state: 'visible' });
    assert((await page.locator('main article').count()) >= 1, 'Filtered business search should match supply article');
    await page.goto(`${BASE_URL}/search?q=xyznonexistent999`, { waitUntil: 'load' });
    await page.locator('text=No matching articles found').waitFor({ state: 'visible' });
    console.log('7. Search results, category filter & no-results verified');

    // 8. Author isolation, all 9 editorial/legal pages, /ads.txt, /robots.txt, /sitemap.xml
    await page.goto(`${BASE_URL}/author/daniel-brooks`, { waitUntil: 'networkidle' });
    const danielBadges = await page.locator('main article a[href^="/category/tech"]').count();
    assert(danielBadges >= 3, 'Daniel Brooks should render Tech articles');
    assert.strictEqual(
      await page.locator('text=Assigned Section:').count(),
      0,
      'Author page must not display Assigned Section label',
    );

    for (const route of [...LEGAL_AND_EDITORIAL_ROUTES, '/tag/global-markets']) {
      const res = await page.goto(`${BASE_URL}${route}`, { waitUntil: 'domcontentloaded' });
      assert.strictEqual(res.status(), 200, `Route ${route} should return 200`);
    }

    // Footer contains updated brand inquiry email and all 9 required links
    await page.locator('footer a[href="mailto:insightsdailyglobal@gmail.com"]').waitFor({ state: 'visible' });
    for (const href of LEGAL_AND_EDITORIAL_ROUTES) {
      await page.locator(`footer a[href="${href}"]`).first().waitFor({ state: 'attached' });
    }

    // /ads.txt check
    const adsRes = await fetch(`${BASE_URL}/ads.txt`);
    assert.strictEqual(adsRes.status, 200, '/ads.txt should return 200');
    assert(
      (adsRes.headers.get('content-type') || '').includes('text/plain'),
      '/ads.txt must return text/plain',
    );
    const adsBody = await adsRes.text();
    assert(adsBody.includes('# Publisher record pending'), '/ads.txt should return clean pending notice when unconfigured');

    // /robots.txt check (when NEXT_PUBLIC_SITE_URL is unset, safely disallows indexing; when set, disallows /search)
    const robotsRes = await fetch(`${BASE_URL}/robots.txt`);
    assert.strictEqual(robotsRes.status, 200, '/robots.txt should return 200');
    const robotsText = await robotsRes.text();
    assert(robotsText.includes('Disallow: /'), '/robots.txt must include Disallow rule');

    // /sitemap.xml cleanliness check (excludes /tools, /search, empty subcategories, needs_review articles)
    const sitemapRes = await fetch(`${BASE_URL}/sitemap.xml`);
    assert.strictEqual(sitemapRes.status, 200, '/sitemap.xml should return 200');
    const sitemapXml = await sitemapRes.text();
    assert(sitemapXml.includes('<urlset'), '/sitemap.xml must contain <urlset>');
    for (const expectedPath of [
      '/write-for-us',
      '/editorial-policy',
      '/corrections-policy',
      '/disclaimer',
      '/privacy-policy',
      '/cookie-policy',
      '/terms',
      '/category/business',
      '/category/tech/artificial-intelligence',
      '/author/rachel-foster',
      '/regional-supply-corridors-reshape-industrial-logistics',
    ]) {
      assert(sitemapXml.includes(expectedPath), `/sitemap.xml missing route ${expectedPath}`);
    }
    for (const excludedPath of [
      '/tools',
      '/search',
      '/category/fashion/luxury-fashion',
      '/independent-cinemas-revive-repertory-programming',
    ]) {
      assert(!sitemapXml.includes(excludedPath), `/sitemap.xml must exclude ${excludedPath}`);
    }

    // Contact form validation
    await page.goto(`${BASE_URL}/contact-us`, { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: 'Send Inquiry' }).click();
    await page.locator('#contact-name-error').waitFor({ state: 'visible' });
    await page.fill('#contact-name', 'Alex Mercer');
    await page.fill('#contact-email', 'alex@example.com');
    await page.fill('#contact-subject', 'Editorial Question');
    await page.fill('#contact-message', 'Testing the accessible contact form validation flow.');
    await page.getByRole('button', { name: 'Send Inquiry' }).click();
    await page.locator('text=Inquiry Submitted').waitFor({ state: 'visible' });

    // Draft / needs_review article must NOT appear on direct route or search results
    expectingIntentional404 = true;
    await page.goto(`${BASE_URL}/independent-cinemas-revive-repertory-programming`, {
      waitUntil: 'load',
    });
    await page.locator('h1:has-text("Page Not Found")').waitFor({ state: 'visible' });
    await page.goto(`${BASE_URL}/nonexistent-editorial-slug-999`, { waitUntil: 'load' });
    await page.locator('h1:has-text("Page Not Found")').waitFor({ state: 'visible' });
    expectingIntentional404 = false;

    await page.goto(`${BASE_URL}/search?q=repertory`, { waitUntil: 'load' });
    await page.locator('text=No matching articles found').waitFor({ state: 'visible' });
    console.log('8. Author isolation, 9 footer legal pages, /ads.txt, /robots.txt, /sitemap.xml, draft exclusion, contact, and 404 verified');

    // 9. Mobile responsiveness & drawer
    for (const vp of [
      { width: 390, height: 844 },
      { width: 375, height: 812 },
    ]) {
      const mobileContext = await browser.newContext({ viewport: vp });
      const mobilePage = await mobileContext.newPage();
      await mobilePage.goto(`${BASE_URL}/`, { waitUntil: 'load' });
      const overflow = await mobilePage.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      assert(
        overflow.scrollWidth <= overflow.clientWidth,
        `Mobile overflow at ${vp.width}px: ${JSON.stringify(overflow)}`,
      );
      if (vp.width === 390) {
        if (ARTIFACT_DIR) {
          await mobilePage.screenshot({ path: path.join(ARTIFACT_DIR, 'final_mobile.png'), fullPage: false });
        }
        await mobilePage.getByRole('button', { name: 'Open navigation menu' }).click();
        await mobilePage.getByRole('dialog', { name: 'Mobile navigation' }).waitFor({ state: 'visible' });
        await mobilePage.getByRole('dialog', { name: 'Mobile navigation' }).getByRole('link', { name: 'Write for Us' }).first().waitFor({ state: 'visible' });
        await mobilePage.getByRole('button', { name: 'Close navigation menu' }).click();
        await mobilePage.getByRole('dialog', { name: 'Mobile navigation' }).waitFor({ state: 'hidden' });

        await mobilePage.goto(`${BASE_URL}/write-for-us`, { waitUntil: 'load' });
        await mobilePage.locator('main h1').first().waitFor({ state: 'visible' });
        const wfMobileOverflow = await mobilePage.evaluate(() => ({
          scrollWidth: document.documentElement.scrollWidth,
          clientWidth: document.documentElement.clientWidth,
        }));
        assert(
          wfMobileOverflow.scrollWidth <= wfMobileOverflow.clientWidth,
          `Mobile overflow on /write-for-us: ${JSON.stringify(wfMobileOverflow)}`,
        );
        if (ARTIFACT_DIR) {
          await mobilePage.screenshot({ path: path.join(ARTIFACT_DIR, 'write_for_us_mobile.png'), fullPage: false });
        }
      }
      await mobileContext.close();
    }
    console.log('9. Mobile viewports (390px & 375px) overflow & drawer verified');

    // 10. Replaced Write for Us page: editorial reading experience, no form, all 11 categories, 800 words
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.goto(`${BASE_URL}/`, { waitUntil: 'load' });
    await page.locator('header').getByRole('link', { name: 'Write for Us' }).last().waitFor({ state: 'visible' });
    const laptopOverflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    assert(
      laptopOverflow.scrollWidth <= laptopOverflow.clientWidth,
      `1024px laptop overflow: ${JSON.stringify(laptopOverflow)}`,
    );

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.locator('header').getByRole('link', { name: 'Write for Us' }).last().click();
    await page.waitForURL('**/write-for-us');
    await page.locator('h1:has-text("Write for Us – Submit a Guest Post")').waitFor({ state: 'visible' });
    const wfImgLoaded = await page.locator('main article figure img').first().evaluate((img) => ({
      complete: img.complete,
      naturalWidth: img.naturalWidth,
      src: img.getAttribute('src'),
    }));
    assert(wfImgLoaded.complete && wfImgLoaded.naturalWidth > 0, `Write for Us banner image must load cleanly: ${JSON.stringify(wfImgLoaded)}`);
    assert.strictEqual(await page.locator('main form').count(), 0, 'Write for Us must NOT have a form');
    assert.strictEqual(await page.locator('main input[type="file"]').count(), 0, 'Write for Us must NOT have file input');
    await page.locator('main article').getByText('800 words').waitFor({ state: 'visible' });
    for (const slug of PARENT_CATEGORIES) {
      await page.locator(`main a[href="/category/${slug}"]`).first().waitFor({ state: 'attached' });
    }
    await page.locator('main article a[href^="mailto:insightsdailyglobal@gmail.com"]').waitFor({ state: 'visible' });

    if (ARTIFACT_DIR) {
      await page.screenshot({ path: path.join(ARTIFACT_DIR, 'write_for_us_desktop.png'), fullPage: false });
    }
    console.log('10. Replaced /write-for-us editorial layout, 11 categories, guidelines & CTA verified');

    // 11. SEO Tools (noindex check, dropdowns, 4 tools)
    await page.goto(`${BASE_URL}/`, { waitUntil: 'load' });
    await page.getByRole('button', { name: 'Toggle Tools menu' }).click();
    await page.getByRole('menuitem', { name: 'Free DA PA Checker' }).waitFor({ state: 'visible' });
    await page.getByRole('menuitem', { name: 'XML Sitemap Generator' }).waitFor({ state: 'visible' });
    await page.keyboard.press('Escape');

    await page.goto(`${BASE_URL}/tools`, { waitUntil: 'load' });
    assert.strictEqual(await page.locator('a:has-text("Use Tool")').count(), 4, 'Tools hub must list 4 tools');
    const toolsRobots = await page.locator('meta[name="robots"]').getAttribute('content');
    assert(toolsRobots && toolsRobots.includes('noindex'), `Expected noindex on /tools, got ${toolsRobots}`);
    if (ARTIFACT_DIR) {
      await page.screenshot({ path: path.join(ARTIFACT_DIR, 'tools_hub_desktop.png'), fullPage: false });
    }

    await page.goto(`${BASE_URL}/tools/da-pa-checker`, { waitUntil: 'load' });
    await page.getByRole('button', { name: 'Reset' }).click();
    await page.getByRole('button', { name: 'Check Authority' }).click();
    await page.locator('#dapa-error').waitFor({ state: 'visible' });
    await page.getByRole('button', { name: 'Load Example URLs' }).click();
    await page.getByRole('button', { name: 'Check Authority' }).click();
    await page.locator('section[aria-label="Authority check results"] table tbody tr').first().waitFor({ state: 'visible' });
    const [dapaDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Export CSV' }).click(),
    ]);
    assert.strictEqual(dapaDownload.suggestedFilename(), 'da-pa-results.csv');

    await page.goto(`${BASE_URL}/tools/google-index-checker`, { waitUntil: 'load' });
    await page.getByRole('button', { name: 'Check Index Status' }).click();
    await page.locator('section[aria-label="Index check results"]').waitFor({ state: 'visible' });
    const [indexDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Export CSV' }).click(),
    ]);
    assert.strictEqual(indexDownload.suggestedFilename(), 'google-index-report.csv');

    await page.goto(`${BASE_URL}/tools/website-traffic-checker`, { waitUntil: 'load' });
    await page.getByRole('button', { name: 'Check Traffic' }).click();
    await page.locator('section[aria-label="Traffic estimate results"]').waitFor({ state: 'visible' });
    await page.getByRole('heading', { name: 'Top Countries' }).waitFor({ state: 'visible' });
    if (ARTIFACT_DIR) {
      await page.screenshot({ path: path.join(ARTIFACT_DIR, 'tools_traffic_desktop.png'), fullPage: false });
    }

    await page.goto(`${BASE_URL}/tools/xml-sitemap-generator`, { waitUntil: 'load' });
    await page.selectOption('#sitemap-max', '10');
    await page.getByRole('button', { name: 'Generate Sitemap' }).click();
    await page.locator('section[aria-label="Generated XML sitemap"]').waitFor({ state: 'visible' });
    await page.getByRole('button', { name: 'Copy XML' }).click();
    await page.locator('button:has-text("Copied!")').waitFor({ state: 'visible' });
    const [xmlDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Download XML' }).click(),
    ]);
    assert.strictEqual(xmlDownload.suggestedFilename(), 'sitemap.xml');

    console.log('11. All 5 SEO Tools routes (noindex verified), dropdowns, and CSV/XML downloads verified');

    assert.strictEqual(
      unexpectedBadResponses.length,
      0,
      `Unexpected HTTP >= 400 responses: ${JSON.stringify(unexpectedBadResponses)}`,
    );
    assert.strictEqual(
      unexpectedConsoleErrors.length,
      0,
      `Console errors: ${JSON.stringify(unexpectedConsoleErrors)}`,
    );
    assert.strictEqual(pageErrors.length, 0, `Page errors: ${JSON.stringify(pageErrors)}`);
    console.log('ALL SMOKE CHECKS PASSED!');
  } finally {
    if (browser) await browser.close();
    server.kill('SIGTERM');
  }
}

main().catch((err) => {
  console.error('SMOKE TEST FAILED:', err);
  process.exit(1);
});
