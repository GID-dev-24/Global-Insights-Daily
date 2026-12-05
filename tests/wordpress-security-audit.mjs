import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert';
import { spawn } from 'node:child_process';

const WP_BASE = (process.env.WP_BASE_URL || 'https://young-darkgray-narwhal-56.hostingersite.com').replace(/\/$/, '');
const TEST_PORT = 3119;
const NEXT_BASE = `http://127.0.0.1:${TEST_PORT}`;

async function waitForServer(url, timeoutMs = 25000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.status < 500) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`Next.js server did not start on ${url} within ${timeoutMs}ms`);
}

function scanClientBundles(webDir) {
  const chunksDir = path.join(webDir, '.next', 'static', 'chunks');
  assert(fs.existsSync(chunksDir), 'Missing .next/static/chunks directory (run next build first)');

  const jsFiles = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const fp = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(fp);
      else if (entry.name.endsWith('.js')) jsFiles.push(fp);
    }
  };
  walk(chunksDir);
  assert(jsFiles.length > 0, 'Expected compiled client JS chunks');

  const forbiddenPatterns = [
    /WP_APP_PASSWORD/,
    /WP_USERNAME/,
    /WP_REVALIDATE_SECRET/,
    /wpPrivateRequest/,
    /review_note/,
  ];

  for (const file of jsFiles) {
    const content = fs.readFileSync(file, 'utf8');
    for (const pattern of forbiddenPatterns) {
      assert(
        !pattern.test(content),
        `SECURITY FAILURE: pattern ${pattern} leaked into client bundle ${path.basename(file)}`,
      );
    }
  }
  return jsFiles.length;
}

async function runWordPressDirectSecurityChecks() {
  // 1. Public posts collection only returns published posts and never exposes review_note
  const postsRes = await fetch(`${WP_BASE}/wp-json/wp/v2/posts?per_page=50&_fields=id,slug,status,acf`);
  assert.strictEqual(postsRes.status, 200, 'Public /wp/v2/posts must return 200');
  const posts = await postsRes.json();
  assert(Array.isArray(posts) && posts.length === 50, `Expected 50 published posts, got ${posts.length}`);
  assert(posts.every((p) => p.status === 'publish'), 'Public /wp/v2/posts returned non-publish status');
  assert(!JSON.stringify(posts).includes('review_note'), 'review_note leaked in /wp/v2/posts');

  // 2. acf_format=standard check
  const stdRes = await fetch(`${WP_BASE}/wp-json/wp/v2/posts?per_page=10&acf_format=standard`);
  assert.strictEqual(stdRes.status, 200);
  const stdText = await stdRes.text();
  assert(!stdText.includes('review_note'), 'review_note leaked with acf_format=standard');

  // 3. Pending post direct lookup blocked publicly
  const pendingRes = await fetch(`${WP_BASE}/wp-json/wp/v2/posts/126`);
  assert(
    pendingRes.status === 401 || pendingRes.status === 403,
    `Pending post 126 must return 401/403 publicly, got ${pendingRes.status}`,
  );

  // 4. Custom paginated author endpoint returns only published posts + X-WP-Total headers
  const authPage1Res = await fetch(`${WP_BASE}/wp-json/gid/v1/authors/daniel-brooks/articles?page=1&per_page=12`);
  assert.strictEqual(authPage1Res.status, 200);
  assert.strictEqual(authPage1Res.headers.get('x-wp-total'), '13');
  assert.strictEqual(authPage1Res.headers.get('x-wp-totalpages'), '2');
  const authPage1 = await authPage1Res.json();
  assert.strictEqual(authPage1.length, 12, 'Author page 1 should have 12 items');
  assert(!JSON.stringify(authPage1).includes('review_note'), 'review_note leaked in gid/v1 author endpoint');

  const authPage2Res = await fetch(`${WP_BASE}/wp-json/gid/v1/authors/daniel-brooks/articles?page=2&per_page=12`);
  assert.strictEqual(authPage2Res.status, 200);
  const authPage2 = await authPage2Res.json();
  assert.strictEqual(authPage2.length, 1, 'Author page 2 should have 1 item');
  const allDanielSlugs = [...authPage1, ...authPage2].map((p) => p.slug);
  assert(
    !allDanielSlugs.includes('municipal-water-grids-turn-to-acoustic-leak-sensors'),
    'Pending post leaked into Daniel Brooks public author archive',
  );

  // 5. Public users enumeration blocked
  const usersRes = await fetch(`${WP_BASE}/wp-json/wp/v2/users`);
  assert(
    usersRes.status === 401 || usersRes.status === 403,
    `Public /wp/v2/users should return 401/403, got ${usersRes.status}`,
  );

  // 6. Public writes/mutations rejected
  const writeProbes = [
    { url: `${WP_BASE}/wp-json/wp/v2/posts`, method: 'POST', body: { title: 'Unauthorized' } },
    { url: `${WP_BASE}/wp-json/wp/v2/posts/103`, method: 'DELETE' },
    { url: `${WP_BASE}/wp-json/wp/v2/authors`, method: 'POST', body: { title: 'Unauthorized Author' } },
    { url: `${WP_BASE}/wp-json/gid/v1/authors/daniel-brooks/articles`, method: 'POST', body: {} },
    { url: `${WP_BASE}/wp-json/rankmath/v1/updateMeta`, method: 'POST', body: { objectID: 103 } },
  ];
  for (const probe of writeProbes) {
    const res = await fetch(probe.url, {
      method: probe.method,
      headers: probe.body ? { 'Content-Type': 'application/json' } : undefined,
      body: probe.body ? JSON.stringify(probe.body) : undefined,
    });
    assert(!res.ok, `Unauthenticated ${probe.method} ${probe.url} unexpectedly succeeded (${res.status})`);
  }

  return { publishedCount: posts.length, authorTotal: 13 };
}

async function runNextServerChecks(webDir) {
  const testSecret = 'gid-test-revalidate-secret-verification-only';
  const nextBin = path.join(webDir, 'node_modules', 'next', 'dist', 'bin', 'next');

  const server = spawn(process.execPath, [nextBin, 'start', '-p', String(TEST_PORT), '-H', '127.0.0.1'], {
    cwd: webDir,
    env: {
      ...process.env,
      WP_BASE_URL: WP_BASE,
      WP_REVALIDATE_SECRET: testSecret,
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  try {
    await waitForServer(`${NEXT_BASE}/`);

    // 1. Webhook security checks
    const getReval = await fetch(`${NEXT_BASE}/api/revalidate`);
    assert.strictEqual(getReval.status, 405, 'GET /api/revalidate must return 405');

    const noSig = await fetch(`${NEXT_BASE}/api/revalidate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event: 'post.updated', objectId: 103 }),
    });
    assert.strictEqual(noSig.status, 401, 'Missing signature headers must return 401');

    const nowSec = Math.floor(Date.now() / 1000);
    const bodyObj = {
      event: 'post.updated',
      objectType: 'post',
      objectId: 103,
      slug: 'enterprise-ai-shifts-from-chat-pilots-to-verified-workflows',
      categorySlugs: ['tech'],
      subcategorySlugs: ['artificial-intelligence'],
      tagSlugs: ['machine-learning'],
      authorSlug: 'daniel-brooks',
      timestamp: nowSec,
    };
    const rawBody = JSON.stringify(bodyObj);

    // Stale timestamp rejected
    const staleTs = String(nowSec - 600);
    const staleSig = crypto.createHmac('sha256', testSecret).update(`${staleTs}.${rawBody}`).digest('hex');
    const staleRes = await fetch(`${NEXT_BASE}/api/revalidate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-GID-Timestamp': staleTs,
        'X-GID-Delivery': 'test-stale-1',
        'X-GID-Signature': `sha256=${staleSig}`,
      },
      body: rawBody,
    });
    assert.strictEqual(staleRes.status, 401, 'Stale timestamp must return 401');

    // Invalid signature rejected
    const validTs = String(nowSec);
    const badSigRes = await fetch(`${NEXT_BASE}/api/revalidate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-GID-Timestamp': validTs,
        'X-GID-Delivery': 'test-bad-1',
        'X-GID-Signature': `sha256=${'0'.repeat(64)}`,
      },
      body: rawBody,
    });
    assert.strictEqual(badSigRes.status, 401, 'Bad HMAC signature must return 401');

    // Valid signed webhook succeeds
    const deliveryId = `test-valid-${crypto.randomUUID()}`;
    const validSig = crypto.createHmac('sha256', testSecret).update(`${validTs}.${rawBody}`).digest('hex');
    const okRes = await fetch(`${NEXT_BASE}/api/revalidate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-GID-Timestamp': validTs,
        'X-GID-Delivery': deliveryId,
        'X-GID-Signature': `sha256=${validSig}`,
      },
      body: rawBody,
    });
    assert.strictEqual(okRes.status, 200, 'Valid signed webhook must return 200');
    const okJson = await okRes.json();
    assert.strictEqual(okJson.ok, true);
    assert(okJson.revalidatedTags.includes('wp:article:enterprise-ai-shifts-from-chat-pilots-to-verified-workflows'));
    assert(okJson.revalidatedTags.includes('wp:author:daniel-brooks'));

    // Replay rejected with 409
    const replayRes = await fetch(`${NEXT_BASE}/api/revalidate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-GID-Timestamp': validTs,
        'X-GID-Delivery': deliveryId,
        'X-GID-Signature': `sha256=${validSig}`,
      },
      body: rawBody,
    });
    assert.strictEqual(replayRes.status, 409, 'Replayed webhook must return 409');

    // 2. Public Next.js SSR & Pagination verification
    for (const p of [
      '/',
      '/enterprise-ai-shifts-from-chat-pilots-to-verified-workflows',
      '/category/business',
      '/author/daniel-brooks',
      '/author/daniel-brooks?page=2',
      '/contact-us',
      '/tools/da-pa-checker',
      '/sitemap.xml',
    ]) {
      const r = await fetch(`${NEXT_BASE}${p}`);
      assert.strictEqual(r.status, 200, `Next route ${p} expected 200, got ${r.status}`);
      const html = await r.text();
      assert(!html.includes('review_note'), `Route ${p} exposed review_note`);
      assert(!html.includes('Archived from removed'), `Route ${p} exposed internal reviewNote text`);
    }

    const normalizeHtml = (s) => s.replace(/<!--[\s\S]*?-->/g, '');
    const authorP1Html = normalizeHtml(await (await fetch(`${NEXT_BASE}/author/daniel-brooks`)).text());
    assert(authorP1Html.includes('Page 1 of 2 (13 articles)'), 'Author page 1 should show pagination (Page 1 of 2)');
    const authorP2Html = normalizeHtml(await (await fetch(`${NEXT_BASE}/author/daniel-brooks?page=2`)).text());
    assert(authorP2Html.includes('Page 2 of 2 (13 articles)'), 'Author page 2 should show pagination (Page 2 of 2)');

    // Pending article must resolve to Page Not Found in Next.js without leaking title/content/review_note
    const pendingNextRes = await fetch(`${NEXT_BASE}/independent-cinemas-revive-repertory-programming`);
    const pendingNextHtml = normalizeHtml(await pendingNextRes.text());
    assert(
      pendingNextRes.status === 404 ||
        (pendingNextRes.status === 200 && pendingNextHtml.includes('Page Not Found')),
      `Pending article must render Page Not Found (got status ${pendingNextRes.status})`,
    );
    assert(
      !pendingNextHtml.includes('Curated Repertory Programming') &&
        !pendingNextHtml.includes('review_note') &&
        !pendingNextHtml.includes('Archived from removed Entertainment'),
      'Pending article leaked title, body, or review_note in Next.js response',
    );

    return { webhookTagsCount: okJson.revalidatedTags.length };
  } finally {
    server.kill();
  }
}

async function main() {
  const webDir = path.resolve(process.cwd());
  const wpChecks = await runWordPressDirectSecurityChecks();
  const clientChunksCount = scanClientBundles(webDir);
  const nextChecks = await runNextServerChecks(webDir);

  console.log(
    JSON.stringify(
      {
        ok: true,
        wpChecks,
        clientChunksScanned: clientChunksCount,
        nextChecks,
      },
      null,
      2,
    ),
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
