import { createRequire } from 'module';
import { spawn } from 'child_process';
import assert from 'assert';
import path from 'path';

const require = createRequire('c:/Users/Dell/Desktop/globalinsightsdaily/package.json');
const { chromium } = require('playwright');

const PORT = 3107;
const BASE_URL = `http://127.0.0.1:${PORT}`;
const ARTIFACT_DIR = process.env.ARTIFACT_DIR || '';

const ALL_CATEGORIES = [
  'blog',
  'business',
  'tech',
  'lifestyle',
  'biography',
  'health',
  'celebrity',
  'fashion',
  'real-estate',
  'news',
  'education',
  'travel',
  'entertainment',
  'artificial-intelligence',
  'sports',
  'crypto',
  'gaming',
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

    const consoleErrors = [];
    const pageErrors = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => pageErrors.push(err.message));

    // 1. Homepage
    const homeRes = await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });
    assert.strictEqual(homeRes.status(), 200, 'Homepage should return 200');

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
    await page.waitForTimeout(400);
    const imgAudit = await page.evaluate(() => {
      const imgs = Array.from(document.querySelectorAll('img'));
      return imgs
        .filter((img) => !img.complete || img.naturalWidth === 0)
        .map((img) => img.getAttribute('src'));
    });
    assert.strictEqual(imgAudit.length, 0, `Broken images on homepage: ${JSON.stringify(imgAudit)}`);
    // Check computed font families (Poppins across headings and body)
    const fontAudit = await page.evaluate(() => ({
      bodyFont: getComputedStyle(document.body).fontFamily,
      headingFont: getComputedStyle(document.querySelector('h2') || document.body).fontFamily,
    }));
    assert(fontAudit.bodyFont.toLowerCase().includes('poppins'), `Expected Poppins body font, got ${fontAudit.bodyFont}`);
    assert(fontAudit.headingFont.toLowerCase().includes('poppins'), `Expected Poppins heading font, got ${fontAudit.headingFont}`);
    console.log('1. Homepage loaded with 0 broken images, 0 overflow, and Poppins font');

    if (ARTIFACT_DIR) {
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForTimeout(300);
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

    // 3. Desktop category dropdown
    await page.getByRole('button', { name: 'Toggle More menu' }).click();
    await page.getByRole('menuitem', { name: 'Artificial Intelligence' }).waitFor({ state: 'visible' });
    await page.keyboard.press('Escape');
    console.log('3. Desktop category dropdown verified');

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
    console.log(`4. Sports carousel & Load More verified (${beforeCards} -> ${afterCards})`);

    // 5. Article detail page & Copy Link & Related articles
    const firstFeaturedHref = await page.locator('section[aria-label="Featured stories"] h3 a').first().getAttribute('href');
    assert(firstFeaturedHref, 'Featured article href should exist');
    const artRes = await page.goto(`${BASE_URL}${firstFeaturedHref}`, { waitUntil: 'networkidle' });
    assert.strictEqual(artRes.status(), 200, 'Featured article should return 200');
    assert((await page.locator('article h1').count()) === 1, 'Article page must have h1');
    await page.getByRole('button', { name: 'Copy article link' }).click();
    await page.locator('button:has-text("Copied!")').waitFor({ state: 'visible' });
    const relatedCount = await page.locator('section[aria-label="Related articles"] article').count();
    assert(relatedCount > 0, 'Related articles should render');
    if (ARTIFACT_DIR) {
      await page.screenshot({ path: path.join(ARTIFACT_DIR, 'final_article.png'), fullPage: false });
    }
    console.log(`5. Article detail page verified (${firstFeaturedHref}, ${relatedCount} related)`);

    // 6. All 17 category routes
    for (const slug of ALL_CATEGORIES) {
      const res = await page.goto(`${BASE_URL}/category/${slug}`, { waitUntil: 'domcontentloaded' });
      assert.strictEqual(res.status(), 200, `Category /category/${slug} must return 200`);
      const count = await page.locator('main article').count();
      assert(count >= 3, `Category ${slug} should render >= 3 articles, got ${count}`);
    }
    // Verify sorting on business category
    await page.goto(`${BASE_URL}/category/business`, { waitUntil: 'networkidle' });
    const firstNewest = await page.locator('main article h3 a').first().textContent();
    await page.locator('#category-sort').selectOption('oldest');
    const firstOldest = await page.locator('main article h3 a').first().textContent();
    assert.notStrictEqual(firstOldest, firstNewest, 'Category sort should reorder articles');
    console.log('6. All 17 category routes + sorting verified');

    // 7. Search (results + no-results)
    await page.goto(`${BASE_URL}/search?q=Semiconductor`, { waitUntil: 'networkidle' });
    assert((await page.locator('main article').count()) >= 1, 'Search should match semiconductor article');
    await page.goto(`${BASE_URL}/search?q=xyznonexistent999`, { waitUntil: 'networkidle' });
    await page.locator('text=No matching articles found').waitFor({ state: 'visible' });
    console.log('7. Search results & no-results state verified');

    // 8. Author, Tag, Static pages, Sitemap, Robots, 404
    for (const route of [
      '/author/claire-bennett',
      '/tag/global-markets',
      '/about-us',
      '/privacy-policy',
      '/terms',
      '/sitemap',
      '/sitemap.xml',
      '/robots.txt',
    ]) {
      const res = await page.goto(`${BASE_URL}${route}`, { waitUntil: 'domcontentloaded' });
      assert.strictEqual(res.status(), 200, `Route ${route} should return 200`);
    }

    // Contact form validation
    await page.goto(`${BASE_URL}/contact-us`, { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: 'Validate Demo Inquiry' }).click();
    await page.locator('#contact-name-error').waitFor({ state: 'visible' });
    await page.fill('#contact-name', 'Alex Mercer');
    await page.fill('#contact-email', 'alex@example.com');
    await page.fill('#contact-subject', 'Editorial Question');
    await page.fill('#contact-message', 'Testing the accessible contact form validation flow.');
    await page.getByRole('button', { name: 'Validate Demo Inquiry' }).click();
    await page.locator('text=Demo Inquiry Validated').waitFor({ state: 'visible' });

    // Custom not-found page for unknown article slug (PPR streaming shell returns 200 or 404 with noindex + NotFound UI)
    const notFoundRes = await page.goto(`${BASE_URL}/nonexistent-editorial-slug-999`, {
      waitUntil: 'networkidle',
    });
    assert(
      notFoundRes.status() === 404 || notFoundRes.status() === 200,
      `Unexpected status for unknown slug: ${notFoundRes.status()}`,
    );
    await page.locator('h1:has-text("Page Not Found")').waitFor({ state: 'visible' });
    await page.locator('a:has-text("Return to Homepage")').waitFor({ state: 'visible' });
    console.log(`8. Author, tag, info pages, contact validation, sitemap, robots, and not-found verified (status ${notFoundRes.status()})`);

    // 9. Mobile responsiveness & mobile menu drawer
    for (const vp of [
      { width: 390, height: 844 },
      { width: 375, height: 812 },
    ]) {
      const mobileContext = await browser.newContext({ viewport: vp });
      const mobilePage = await mobileContext.newPage();
      await mobilePage.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });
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

        await mobilePage.goto(`${BASE_URL}/write-for-us`, { waitUntil: 'networkidle' });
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

    // 10. Write for Us route, nav CTA, 1024px desktop nav fit, footer link, and form validation
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });
    const laptopOverflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    assert(
      laptopOverflow.scrollWidth <= laptopOverflow.clientWidth,
      `1024px laptop overflow: ${JSON.stringify(laptopOverflow)}`,
    );
    await page.locator('footer').getByRole('link', { name: 'Write for Us' }).waitFor({ state: 'visible' });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.locator('header').getByRole('link', { name: 'Write for Us' }).last().click();
    await page.waitForURL('**/write-for-us');
    await page.locator('h1:has-text("Write for Us")').waitFor({ state: 'visible' });

    // Verify all 17 categories listed in Accepted Topics
    for (const slug of ALL_CATEGORIES) {
      await page.locator(`main a[href="/category/${slug}"]`).first().waitFor({ state: 'attached' });
    }

    if (ARTIFACT_DIR) {
      await page.screenshot({ path: path.join(ARTIFACT_DIR, 'write_for_us_desktop.png'), fullPage: false });
    }

    // Verify CTA scrolls toward form
    await page.getByRole('link', { name: /Submit Your Article/i }).click();
    await page.waitForTimeout(300);

    // Validation on empty submit
    await page.getByRole('button', { name: 'Submit Article Pitch' }).click();
    await page.locator('#wf-fullName-error').waitFor({ state: 'visible' });
    await page.locator('#wf-email-error').waitFor({ state: 'visible' });
    await page.locator('#wf-categorySlug-error').waitFor({ state: 'visible' });
    await page.locator('#wf-agreed-error').waitFor({ state: 'visible' });

    // Valid submission
    await page.fill('#wf-fullName', 'Jordan Ellis');
    await page.fill('#wf-email', 'jordan@example.com');
    await page.fill('#wf-websiteUrl', 'https://jordan.example.com');
    await page.selectOption('#wf-categorySlug', 'tech');
    await page.fill('#wf-articleTitle', 'Practical Grid Observability for Distributed Systems');
    await page.fill(
      '#wf-summary',
      'An evidence-based guide to keeping distributed telemetry pipelines predictable and low-overhead.',
    );
    await page.fill(
      '#wf-authorBio',
      'Jordan Ellis is a systems engineer writing on infrastructure reliability and observability.',
    );
    await page.check('#wf-agreed');
    await page.getByRole('button', { name: 'Submit Article Pitch' }).click();
    await page.locator('text=Demo Submission Validated').waitFor({ state: 'visible' });
    console.log('10. /write-for-us nav CTA, 1024px fit, 17 topics, and form validation verified');

    // 11. SEO Tools hub & all 4 interactive tools
    await page.goto(`${BASE_URL}/`, { waitUntil: 'load' });
    await page.getByRole('button', { name: 'Toggle Tools menu' }).click();
    await page.getByRole('menuitem', { name: 'Free DA PA Checker' }).waitFor({ state: 'visible' });
    await page.getByRole('menuitem', { name: 'XML Sitemap Generator' }).waitFor({ state: 'visible' });
    await page.keyboard.press('Escape');

    await page.locator('footer').getByRole('link', { name: 'All SEO Tools' }).waitFor({ state: 'visible' });
    await page.goto(`${BASE_URL}/tools`, { waitUntil: 'load' });
    assert.strictEqual(await page.locator('a:has-text("Use Tool")').count(), 4, 'Tools hub must list 4 tools');
    if (ARTIFACT_DIR) {
      await page.screenshot({ path: path.join(ARTIFACT_DIR, 'tools_hub_desktop.png'), fullPage: false });
    }

    // 11a. Free DA PA Checker
    await page.goto(`${BASE_URL}/tools/da-pa-checker`, { waitUntil: 'load' });
    await page.getByRole('button', { name: 'Reset' }).click();
    await page.getByRole('button', { name: 'Check Authority' }).click();
    await page.locator('#dapa-error').waitFor({ state: 'visible' });
    await page.getByRole('button', { name: 'Load Sample URLs' }).click();
    await page.getByRole('button', { name: 'Check Authority' }).click();
    await page.locator('section[aria-label="Authority check results"] table tbody tr').first().waitFor({ state: 'visible' });
    const [dapaDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Export CSV' }).click(),
    ]);
    assert.strictEqual(dapaDownload.suggestedFilename(), 'da-pa-demo-results.csv');

    // 11b. Google Index Checker
    await page.goto(`${BASE_URL}/tools/google-index-checker`, { waitUntil: 'load' });
    await page.getByRole('button', { name: 'Check Index Status' }).click();
    await page.locator('section[aria-label="Index check results"]').waitFor({ state: 'visible' });
    const [indexDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Export CSV' }).click(),
    ]);
    assert.strictEqual(indexDownload.suggestedFilename(), 'google-index-demo-report.csv');

    // 11c. Website Traffic Checker
    await page.goto(`${BASE_URL}/tools/website-traffic-checker`, { waitUntil: 'load' });
    await page.getByRole('button', { name: 'Check Traffic' }).click();
    await page.locator('section[aria-label="Traffic estimate results"]').waitFor({ state: 'visible' });
    await page.getByRole('heading', { name: 'Top Countries' }).waitFor({ state: 'visible' });
    if (ARTIFACT_DIR) {
      await page.screenshot({ path: path.join(ARTIFACT_DIR, 'tools_traffic_desktop.png'), fullPage: false });
    }

    // 11d. XML Sitemap Generator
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

    // Mobile check on /tools/website-traffic-checker
    const mobileToolsCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const mobileToolsPage = await mobileToolsCtx.newPage();
    await mobileToolsPage.goto(`${BASE_URL}/tools/website-traffic-checker`, { waitUntil: 'load' });
    const toolsMobileOverflow = await mobileToolsPage.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    assert(
      toolsMobileOverflow.scrollWidth <= toolsMobileOverflow.clientWidth,
      `Mobile overflow on /tools/website-traffic-checker: ${JSON.stringify(toolsMobileOverflow)}`,
    );
    await mobileToolsCtx.close();
    console.log('11. All 5 SEO Tools routes, dropdowns, CSV/XML downloads, and mobile layout verified');

    assert.strictEqual(consoleErrors.length, 0, `Console errors: ${JSON.stringify(consoleErrors)}`);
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
