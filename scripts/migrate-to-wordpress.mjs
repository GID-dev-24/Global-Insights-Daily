import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';

const DEFAULT_DRY_RUN_WP_URL = 'https://young-darkgray-narwhal-56.hostingersite.com';
const HTTP_TIMEOUT_MS = 45_000;

const DEFAULT_PILOT_SLUGS = [
  'enterprise-ai-shifts-from-chat-pilots-to-verified-workflows',
  'regional-supply-corridors-reshape-industrial-logistics',
  'sustainable-fashion-conscious-wardrobe',
  'technical-seo-audits-for-editorial-publications',
  'personalized-preventive-care-and-community-clinic-models',
];

const STATUS_MAPPING = {
  published: 'publish',
  draft: 'draft',
  needs_review: 'pending',
  review: 'pending',
};

const CONTACT_FORM_DEFAULTS = {
  form_heading: 'Send a Message to the Editorial Desk',
  form_description:
    'Direct reader inquiries, factual correction reports, and editorial questions can be submitted using the form below.',
  name_field: {
    label: 'Full Name',
    placeholder: 'Jane Doe…',
    validation_message: 'Please enter your full name (at least 2 characters).',
  },
  email_field: {
    label: 'Email Address',
    placeholder: 'reader@example.com…',
    validation_message: 'Please enter a valid email address (for example, name@example.com).',
  },
  subject_field: {
    label: 'Subject',
    placeholder: 'Editorial tip, correction, or inquiry…',
    validation_message: 'Please enter a subject (at least 4 characters).',
  },
  message_field: {
    label: 'Message',
    placeholder: 'Share your feedback or question with the editorial desk…',
    validation_message: 'Please enter a message of at least 15 characters.',
  },
  submit_button_text: 'Send Inquiry',
  success_heading: 'Inquiry Submitted',
  success_message:
    'Thank you, {name}. Your message regarding "{subject}" has been validated. For direct correspondence, you may also write to {email}.',
  error_message: 'Please review the highlighted fields and try again.',
};

const TOOL_LABEL_DEFAULTS = {
  tools: {
    short_name: '',
    badge_label: 'Editorial Utilities',
    cta_label: 'Use Tool',
  },
  'da-pa-checker': {
    short_name: 'DA PA Checker',
    badge_label: 'Editorial Utilities',
    cta_label: 'Use Tool',
  },
  'google-index-checker': {
    short_name: 'Google Index Checker',
    badge_label: 'Editorial Utilities',
    cta_label: 'Use Tool',
  },
  'website-traffic-checker': {
    short_name: 'Website Traffic Checker',
    badge_label: 'Editorial Utilities',
    cta_label: 'Use Tool',
  },
  'xml-sitemap-generator': {
    short_name: 'XML Sitemap Generator',
    badge_label: 'Editorial Utilities',
    cta_label: 'Use Tool',
  },
};

const MIME_BY_EXT = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
};

function resolveWebRoot() {
  const cwd = process.cwd();
  if (fs.existsSync(path.join(cwd, 'content'))) return cwd;
  const nested = path.join(cwd, 'web');
  if (fs.existsSync(path.join(nested, 'content'))) return nested;
  throw new Error('Could not locate web/content directory from cwd: ' + cwd);
}

function parseCliArgs(argv) {
  const args = {
    dryRun: true,
    execute: false,
    pilot: false,
    all: false,
    updateExisting: false,
    pilotSlugs: [...DEFAULT_PILOT_SLUGS],
    noNetwork: false,
  };

  for (const token of argv) {
    if (token === '--execute') {
      args.execute = true;
      args.dryRun = false;
    } else if (token === '--dry-run') {
      args.dryRun = true;
      args.execute = false;
    } else if (token === '--pilot') {
      args.pilot = true;
      args.all = false;
    } else if (token === '--all') {
      args.all = true;
      args.pilot = false;
    } else if (token === '--update-existing') {
      args.updateExisting = true;
    } else if (token === '--no-network') {
      args.noNetwork = true;
    } else if (token.startsWith('--pilot-slugs=')) {
      const list = token
        .slice('--pilot-slugs='.length)
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      if (list.length > 0) {
        args.pilotSlugs = list;
        args.pilot = true;
      }
    }
  }

  return args;
}

function cleanStr(val) {
  return typeof val === 'string' ? val.trim() : '';
}

function slugify(val) {
  return String(val || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function normalizeMediaFilename(filenameOrUrl) {
  let rawName = String(filenameOrUrl || '');
  try {
    if (/^https?:\/\//i.test(rawName)) {
      rawName = path.basename(new URL(rawName).pathname);
    } else {
      rawName = path.basename(rawName);
    }
  } catch {
    rawName = path.basename(rawName);
  }
  const lower = rawName.toLowerCase();
  const ext = path.extname(lower);
  let base = path.basename(lower, ext);
  // Strip WordPress derivative suffixes without stripping intentional trailing numbers like "-1"
  base = base.replace(/(?:-\d+x\d+|-(?:scaled|rotated|edited)|-e\d{10,})+$/gi, '');
  return { rawFilename: lower, base, ext, normalizedFilename: `${base}${ext}` };
}

function parseSafeIsoDate(val) {
  if (val instanceof Date && !Number.isNaN(val.getTime())) {
    return val.toISOString();
  }
  if (typeof val !== 'string') return undefined;
  const trimmed = val.trim();
  if (!trimmed) return undefined;

  const dmy = trimmed.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (dmy) {
    const [, dd, mm, yyyy] = dmy;
    const parsed = new Date(`${yyyy}-${mm}-${dd}T00:00:00Z`);
    if (!Number.isNaN(parsed.getTime())) return parsed.toISOString();
  }

  if (/^\d{4}-\d{2}-\d{2}[\sT]\d{2}:\d{2}(:\d{2})?$/.test(trimmed)) {
    const normalized = new Date(`${trimmed.replace(/\s+/, 'T')}Z`);
    if (!Number.isNaN(normalized.getTime())) return normalized.toISOString();
  }

  const direct = new Date(trimmed);
  if (!Number.isNaN(direct.getTime())) return direct.toISOString();
  return undefined;
}

function toWpGmtDate(isoString) {
  if (!isoString) return undefined;
  return isoString.replace(/\.\d{3}Z$/, '').replace(/Z$/, '');
}

function readJsonDir(dirPath) {
  if (!fs.existsSync(dirPath)) return [];
  return fs
    .readdirSync(dirPath)
    .filter((f) => f.endsWith('.json'))
    .sort()
    .map((file) => JSON.parse(fs.readFileSync(path.join(dirPath, file), 'utf8')));
}

const CHECKPOINT_BUCKETS = ['categories', 'subcategories', 'tags', 'media', 'authors', 'pages', 'articles'];
const SLEEP_BUFFER = new Int32Array(new SharedArrayBuffer(4));
let atomicTempCounter = 0;

function sleepSyncMs(ms) {
  if (ms <= 0) return;
  Atomics.wait(SLEEP_BUFFER, 0, 0, ms);
}

function isTransientFsError(err) {
  const code = err && typeof err === 'object' ? err.code : '';
  return code === 'EPERM' || code === 'EBUSY' || code === 'EACCES' || code === 'ENOTEMPTY';
}

function retryFsSync(fn, { retries = 6, baseDelayMs = 15 } = {}) {
  let lastErr;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      return fn();
    } catch (err) {
      lastErr = err;
      if (!isTransientFsError(err) || attempt === retries) {
        throw err;
      }
      sleepSyncMs(baseDelayMs * Math.pow(2, attempt));
    }
  }
  throw lastErr;
}

function readJsonSafe(filePath, fallback) {
  if (!fs.existsSync(filePath)) return fallback;
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return fallback;
  }
}

function isValidJsonFile(filePath) {
  if (!fs.existsSync(filePath)) return false;
  try {
    JSON.parse(fs.readFileSync(filePath, 'utf8'));
    return true;
  } catch {
    return false;
  }
}

function countIdMapEntries(mapObj) {
  if (!mapObj || typeof mapObj !== 'object') return 0;
  let total = 0;
  for (const bucket of CHECKPOINT_BUCKETS) {
    if (mapObj[bucket] && typeof mapObj[bucket] === 'object') {
      total += Object.keys(mapObj[bucket]).length;
    }
  }
  return total;
}

function mergeIdMaps(baseMap, newerMap) {
  const merged = {
    generatedAt: newerMap?.generatedAt || baseMap?.generatedAt || new Date().toISOString(),
  };
  const baseTs = Date.parse(baseMap?.generatedAt || '') || 0;
  const newerTs = Date.parse(newerMap?.generatedAt || '') || 0;
  if (baseTs > newerTs && baseMap?.generatedAt) {
    merged.generatedAt = baseMap.generatedAt;
  }
  for (const bucket of CHECKPOINT_BUCKETS) {
    merged[bucket] = {
      ...(baseMap?.[bucket] && typeof baseMap[bucket] === 'object' ? baseMap[bucket] : {}),
      ...(newerMap?.[bucket] && typeof newerMap[bucket] === 'object' ? newerMap[bucket] : {}),
    };
  }
  return merged;
}

function cleanupStaleTempFiles(targetFilePath, { maxAgeMs = 60_000 } = {}) {
  const dir = path.dirname(targetFilePath);
  const baseName = path.basename(targetFilePath);
  if (!fs.existsSync(dir)) return;
  const now = Date.now();
  let entries = [];
  try {
    entries = fs.readdirSync(dir);
  } catch {
    return;
  }
  for (const name of entries) {
    if (name === `${baseName}.tmp` || name.startsWith(`${baseName}.tmp.`)) {
      const candidate = path.join(dir, name);
      try {
        const st = fs.statSync(candidate);
        if (now - st.mtimeMs >= maxAgeMs || name === `${baseName}.tmp`) {
          fs.unlinkSync(candidate);
        }
      } catch {
        // Ignore transient locks on stale temp files; next flush will clean them.
      }
    }
  }
}

function loadRecoverableIdMap(logDir, { allowPromote = false } = {}) {
  const idMapPath = path.join(logDir, 'id-map.json');
  const candidateNames = ['id-map.json', 'id-map.json.bak', 'id-map.json.tmp'];
  if (fs.existsSync(logDir)) {
    try {
      for (const name of fs.readdirSync(logDir)) {
        if (name.startsWith('id-map.json.tmp.') && !candidateNames.includes(name)) {
          candidateNames.push(name);
        }
      }
    } catch {
      // Ignore directory listing errors and fall back to known filenames.
    }
  }

  const parsedCandidates = [];
  for (const name of candidateNames) {
    const fp = path.join(logDir, name);
    if (!fs.existsSync(fp)) continue;
    const parsed = readJsonSafe(fp, null);
    if (!parsed || typeof parsed !== 'object') continue;
    let mtimeMs = 0;
    try {
      mtimeMs = fs.statSync(fp).mtimeMs;
    } catch {
      mtimeMs = 0;
    }
    parsedCandidates.push({
      name,
      filePath: fp,
      data: parsed,
      entries: countIdMapEntries(parsed),
      generatedAtMs: Date.parse(parsed.generatedAt || '') || 0,
      mtimeMs,
    });
  }

  if (parsedCandidates.length === 0) {
    return {};
  }

  // Sort oldest/smallest first so mergeIdMaps overlays newer & richer checkpoints last without losing IDs.
  parsedCandidates.sort((a, b) => {
    if (a.generatedAtMs !== b.generatedAtMs) return a.generatedAtMs - b.generatedAtMs;
    if (a.entries !== b.entries) return a.entries - b.entries;
    return a.mtimeMs - b.mtimeMs;
  });

  let combined = {};
  for (const cand of parsedCandidates) {
    combined = mergeIdMaps(combined, cand.data);
  }

  const mainCandidate = parsedCandidates.find((c) => c.name === 'id-map.json') || null;
  const combinedCount = countIdMapEntries(combined);
  const mainCount = mainCandidate ? mainCandidate.entries : 0;
  const mainTs = mainCandidate ? mainCandidate.generatedAtMs : 0;
  const combinedTs = Date.parse(combined.generatedAt || '') || 0;

  if (allowPromote && (!mainCandidate || combinedCount > mainCount || combinedTs > mainTs)) {
    writeJsonAtomic(idMapPath, combined);
  }

  if (allowPromote) {
    cleanupStaleTempFiles(idMapPath, { maxAgeMs: 0 });
    cleanupStaleTempFiles(path.join(logDir, 'migration-run-latest.json'), { maxAgeMs: 0 });
  }

  return combined;
}

function writeJsonAtomic(filePath, data) {
  const dir = path.dirname(filePath);
  fs.mkdirSync(dir, { recursive: true });
  const payload = JSON.stringify(data, null, 2);
  atomicTempCounter += 1;
  const tmpPath = `${filePath}.tmp.${process.pid}.${Date.now()}.${atomicTempCounter}`;
  const backupPath = `${filePath}.bak`;

  cleanupStaleTempFiles(filePath, { maxAgeMs: 60_000 });

  retryFsSync(() => fs.writeFileSync(tmpPath, payload, 'utf8'));
  if (!isValidJsonFile(tmpPath)) {
    throw new Error(`Refusing checkpoint replacement: temporary file validation failed (${tmpPath})`);
  }

  try {
    retryFsSync(() => fs.renameSync(tmpPath, filePath), { retries: 6, baseDelayMs: 15 });
  } catch (renameErr) {
    if (!isTransientFsError(renameErr)) {
      throw renameErr;
    }

    // Never remove or overwrite existing valid checkpoint without saving a verified backup first.
    if (isValidJsonFile(filePath)) {
      retryFsSync(() => fs.copyFileSync(filePath, backupPath), { retries: 4, baseDelayMs: 25 });
    }

    try {
      retryFsSync(() => fs.copyFileSync(tmpPath, filePath), { retries: 6, baseDelayMs: 25 });
    } catch (copyErr) {
      if (!isValidJsonFile(filePath) && isValidJsonFile(backupPath)) {
        try {
          fs.copyFileSync(backupPath, filePath);
        } catch {
          // Leave .bak intact for recovery.
        }
      }
      throw copyErr;
    }

    try {
      fs.unlinkSync(tmpPath);
    } catch {
      // Stale temp file will be removed safely on next flush or startup.
    }
  }
}

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function inlineMarkdownToHtml(text) {
  return escapeHtml(text)
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, url) => `<a href="${escapeHtml(url)}">${label}</a>`)
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*]+)\*/g, '$1<em>$2</em>')
    .replace(/`([^`]+)`/g, '<code>$1</code>');
}

function extractInlineImages(markdown) {
  const matches = [];
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  for (const raw of lines) {
    const trimmed = raw.trim();
    const m = trimmed.match(/^!\[([^\]]*)\]\((\S+?)(?:\s+"([^"]*)")?\)\s*$/);
    if (m) {
      matches.push({ url: m[2], alt: m[1] || 'Editorial image', caption: m[3] || '' });
    }
  }
  return matches;
}

function markdownToGutenbergHtml(markdown, mediaUrlMap = new Map()) {
  const lines = markdown.replace(/\r\n/g, '\n').trim().split('\n');
  const blocks = [];
  let i = 0;

  while (i < lines.length) {
    const trimmed = lines[i].trim();
    if (!trimmed) {
      i += 1;
      continue;
    }

    const hMatch = trimmed.match(/^(#{1,3})\s+(.+)$/);
    if (hMatch) {
      const level = hMatch[1].length >= 3 ? 3 : 2;
      blocks.push(
        `<!-- wp:heading {"level":${level}} -->\n<h${level} class="wp-block-heading">${inlineMarkdownToHtml(hMatch[2].trim())}</h${level}>\n<!-- /wp:heading -->`,
      );
      i += 1;
      continue;
    }

    const imgMatch = trimmed.match(/^!\[([^\]]*)\]\((\S+?)(?:\s+"([^"]*)")?\)\s*$/);
    if (imgMatch) {
      const src = mediaUrlMap.get(imgMatch[2]) || imgMatch[2];
      const alt = escapeHtml(imgMatch[1] || 'Editorial illustration');
      const caption = imgMatch[3] ? `<figcaption class="wp-element-caption">${escapeHtml(imgMatch[3])}</figcaption>` : '';
      blocks.push(
        `<!-- wp:image -->\n<figure class="wp-block-image"><img src="${escapeHtml(src)}" alt="${alt}"/>${caption}</figure>\n<!-- /wp:image -->`,
      );
      i += 1;
      continue;
    }

    if (trimmed.startsWith('>')) {
      const quoteLines = [];
      let cite = '';
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        const inner = lines[i].trim().replace(/^>\s?/, '').trim();
        const attrMatch = inner.match(/^(?:—|--)\s*(.+)$/);
        if (attrMatch && quoteLines.length > 0) {
          cite = attrMatch[1].trim();
        } else if (inner) {
          quoteLines.push(inner);
        }
        i += 1;
      }
      const citeHtml = cite ? `<cite>${inlineMarkdownToHtml(cite)}</cite>` : '';
      blocks.push(
        `<!-- wp:quote -->\n<blockquote class="wp-block-quote"><p>${inlineMarkdownToHtml(quoteLines.join(' '))}</p>${citeHtml}</blockquote>\n<!-- /wp:quote -->`,
      );
      continue;
    }

    if (/^[-*+]\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^[-*+]\s+/.test(lines[i].trim())) {
        items.push(`<!-- wp:list-item --><li>${inlineMarkdownToHtml(lines[i].trim().replace(/^[-*+]\s+/, ''))}</li><!-- /wp:list-item -->`);
        i += 1;
      }
      blocks.push(`<!-- wp:list -->\n<ul class="wp-block-list">${items.join('\n')}</ul>\n<!-- /wp:list -->`);
      continue;
    }

    if (/^\d+\.\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(`<!-- wp:list-item --><li>${inlineMarkdownToHtml(lines[i].trim().replace(/^\d+\.\s+/, ''))}</li><!-- /wp:list-item -->`);
        i += 1;
      }
      blocks.push(`<!-- wp:list {"ordered":true} -->\n<ol class="wp-block-list">${items.join('\n')}</ol>\n<!-- /wp:list -->`);
      continue;
    }

    const paraLines = [];
    while (i < lines.length) {
      const cur = lines[i].trim();
      if (
        !cur ||
        /^#{1,3}\s+/.test(cur) ||
        cur.startsWith('>') ||
        /^[-*+]\s+/.test(cur) ||
        /^\d+\.\s+/.test(cur) ||
        /^!\[([^\]]*)\]\(/.test(cur)
      ) {
        break;
      }
      paraLines.push(cur);
      i += 1;
    }
    blocks.push(`<!-- wp:paragraph -->\n<p>${inlineMarkdownToHtml(paraLines.join(' '))}</p>\n<!-- /wp:paragraph -->`);
  }

  return blocks.join('\n\n');
}

function loadLocalCatalog(webRoot) {
  const contentDir = path.join(webRoot, 'content');

  const categories = readJsonDir(path.join(contentDir, 'categories')).sort(
    (a, b) => (a.order ?? 999) - (b.order ?? 999),
  );
  const categoryById = new Map(categories.map((c) => [c.id, c]));

  const subcategories = readJsonDir(path.join(contentDir, 'subcategories')).map((s) => ({
    ...s,
    parentCategorySlug: categoryById.get(s.parentCategoryId)?.slug || '',
  }));

  const tagsFile = JSON.parse(fs.readFileSync(path.join(contentDir, 'tags.json'), 'utf8'));
  const tags = Array.isArray(tagsFile.tags) ? [...tagsFile.tags] : [];
  const tagBySlug = new Map(tags.map((t) => [t.slug, t]));
  const tagByLowerName = new Map(tags.map((t) => [t.name.toLowerCase(), t]));

  const authors = readJsonDir(path.join(contentDir, 'authors')).map((a) => ({
    ...a,
    categorySlug: categoryById.get(a.categoryId)?.slug || '',
  }));

  const articlesDir = path.join(contentDir, 'articles');
  const articleFiles = fs
    .readdirSync(articlesDir)
    .filter((f) => f.endsWith('.md') || f.endsWith('.mdx'))
    .sort();

  const articles = articleFiles.map((file) => {
    const raw = fs.readFileSync(path.join(articlesDir, file), 'utf8');
    const parsed = matter(raw);
    const data = parsed.data;
    const slug = cleanStr(data.slug) || path.basename(file, path.extname(file));
    const rawTags = Array.isArray(data.tags) ? data.tags : [];

    const resolvedTagSlugs = rawTags
      .map((rawTag) => {
        const str = cleanStr(String(rawTag));
        if (!str) return null;
        const bySlug = tagBySlug.get(str);
        if (bySlug) return bySlug.slug;
        const byName = tagByLowerName.get(str.toLowerCase());
        if (byName) return byName.slug;
        const derivedSlug = slugify(str);
        if (!tagBySlug.has(derivedSlug)) {
          const extraTag = { id: `tag-${derivedSlug}`, slug: derivedSlug, name: str };
          tags.push(extraTag);
          tagBySlug.set(derivedSlug, extraTag);
          tagByLowerName.set(str.toLowerCase(), extraTag);
        }
        return derivedSlug;
      })
      .filter(Boolean);

    return {
      sourceFile: file,
      id: cleanStr(data.id) || `art-${slug}`,
      slug,
      title: cleanStr(data.title) || slug,
      excerpt: cleanStr(data.excerpt),
      editorialStatus: cleanStr(data.editorialStatus) || 'draft',
      wpStatus: STATUS_MAPPING[cleanStr(data.editorialStatus)] || 'draft',
      categoryId: cleanStr(data.category || data.categoryId),
      subcategoryId: cleanStr(data.subcategory || data.subcategoryId),
      authorId: cleanStr(data.author || data.authorId),
      tagSlugs: resolvedTagSlugs,
      publishedAt: parseSafeIsoDate(data.publishedAt),
      updatedAt: parseSafeIsoDate(data.updatedAt),
      coverImage: data.coverImage || null,
      inlineImages: extractInlineImages(parsed.content),
      markdownBody: parsed.content,
      flags: {
        is_featured: Boolean(data.flags?.isFeatured),
        is_breaking: Boolean(data.flags?.isBreaking),
        is_trending: Boolean(data.flags?.isTrending),
        is_editors_pick: Boolean(data.flags?.isEditorsPick),
      },
      seo: {
        metaTitle: cleanStr(data.seo?.metaTitle),
        metaDescription: cleanStr(data.seo?.metaDescription),
      },
      reviewNote: cleanStr(data.reviewNote),
    };
  });

  const siteJson = JSON.parse(
    fs.readFileSync(path.join(contentDir, 'settings', 'site.json'), 'utf8'),
  );

  let writeForUsCover = null;
  const writeForUsPath = path.join(contentDir, 'pages', 'write-for-us.md');
  if (fs.existsSync(writeForUsPath)) {
    const wf = matter(fs.readFileSync(writeForUsPath, 'utf8'));
    if (wf.data?.coverImage?.url) {
      writeForUsCover = wf.data.coverImage;
    }
  }

  return {
    categories,
    subcategories,
    tags,
    authors,
    articles,
    siteJson,
    writeForUsCover,
  };
}

function buildMediaInventory(webRoot, authors, selectedArticles, writeForUsCover) {
  const uniqueAssets = new Map();
  let totalReferences = 0;

  const registerAsset = (asset, usedBy) => {
    const rawUrl = cleanStr(asset?.url);
    if (!rawUrl || !rawUrl.startsWith('/images/')) return;
    totalReferences += 1;
    const localPath = path.join(webRoot, 'public', rawUrl.replace(/^\//, ''));
    const exists = fs.existsSync(localPath);
    const filename = path.basename(rawUrl);
    const ext = path.extname(filename).toLowerCase();
    const norm = normalizeMediaFilename(filename);
    const mediaSlug = slugify(path.basename(rawUrl, ext));
    if (!uniqueAssets.has(rawUrl)) {
      uniqueAssets.set(rawUrl, {
        sourceUrl: rawUrl,
        localPath,
        exists,
        filename,
        rawBase: path.basename(filename.toLowerCase(), ext),
        normalizedFilename: norm.normalizedFilename,
        mimeType: MIME_BY_EXT[ext] || 'application/octet-stream',
        mediaSlug,
        sizeBytes: exists ? fs.statSync(localPath).size : 0,
        altText: cleanStr(asset.alt) || path.basename(rawUrl, ext),
        caption: cleanStr(asset.caption),
        credit: cleanStr(asset.credit),
        referencedBy: [],
      });
    }
    uniqueAssets.get(rawUrl).referencedBy.push(usedBy);
  };

  for (const author of authors) {
    registerAsset(author.profileImage, `author:${author.slug}`);
  }
  if (writeForUsCover) {
    registerAsset(writeForUsCover, 'page-cover:write-for-us');
  }
  for (const article of selectedArticles) {
    registerAsset(article.coverImage, `article-cover:${article.slug}`);
    for (const inlineImg of article.inlineImages) {
      registerAsset(inlineImg, `article-inline:${article.slug}`);
    }
  }

  const assets = Array.from(uniqueAssets.values());
  const sharedAssets = assets
    .filter((a) => a.referencedBy.length > 1)
    .map((a) => ({ sourceUrl: a.sourceUrl, referencedBy: a.referencedBy }));

  return {
    assets,
    reconciliation: {
      totalReferences,
      uniqueFiles: assets.length,
      deduplicatedCount: totalReferences - assets.length,
      sharedAssets,
    },
  };
}

function matchExistingMedia(asset, existingMedia, idMap) {
  const cachedId = idMap?.media?.[asset.sourceUrl];
  if (cachedId) {
    const cachedItem = existingMedia.find((m) => m.id === cachedId);
    if (cachedItem) {
      return { item: cachedItem, matchedBy: 'id-map' };
    }
  }

  for (const m of existingMedia) {
    const sourceFileNorm = m.source_url ? normalizeMediaFilename(m.source_url) : null;
    const origFileNorm = m.media_details?.original_image
      ? normalizeMediaFilename(m.media_details.original_image)
      : null;
    const metaFileNorm = m.media_details?.file
      ? normalizeMediaFilename(m.media_details.file)
      : null;

    if (
      sourceFileNorm?.rawFilename === asset.filename.toLowerCase() ||
      origFileNorm?.rawFilename === asset.filename.toLowerCase() ||
      metaFileNorm?.rawFilename === asset.filename.toLowerCase()
    ) {
      return { item: m, matchedBy: 'exact-filename' };
    }

    if (
      sourceFileNorm?.normalizedFilename === asset.normalizedFilename ||
      origFileNorm?.normalizedFilename === asset.normalizedFilename ||
      metaFileNorm?.normalizedFilename === asset.normalizedFilename
    ) {
      return { item: m, matchedBy: 'normalized-filename(-scaled/-rotated)' };
    }

    const wpSlug = cleanStr(m.slug).toLowerCase();
    if (wpSlug === asset.mediaSlug || wpSlug === asset.rawBase) {
      return { item: m, matchedBy: 'slug' };
    }

    // Handle duplicate suffix (e.g. my-image-2) only when base filename/alt matches
    const dupRe = new RegExp(`^${escapeRegex(asset.mediaSlug)}-\\d+$`);
    if (dupRe.test(wpSlug)) {
      const sameSourcePrefix = sourceFileNorm?.base.startsWith(`${asset.rawBase}-`);
      const sameAlt = cleanStr(m.alt_text) && cleanStr(m.alt_text) === asset.altText;
      if (sameSourcePrefix && sameAlt) {
        return { item: m, matchedBy: 'duplicate-suffix+alt' };
      }
    }
  }

  return null;
}

function sanitizeErrorText(text) {
  return String(text || '')
    .replace(/Basic\s+[A-Za-z0-9+/=]+/gi, 'Basic [REDACTED]')
    .replace(/Bearer\s+\S+/gi, 'Bearer [REDACTED]');
}

class WpRestClient {
  #authHeader = null;

  constructor(baseUrl, username, appPassword, { dryRun, noNetwork }) {
    this.baseUrl = baseUrl.replace(/\/$/, '');
    this.dryRun = dryRun;
    this.noNetwork = noNetwork;
    this.hasAuth = Boolean(username && appPassword);
    if (this.hasAuth) {
      this.#authHeader = `Basic ${Buffer.from(`${username}:${appPassword}`).toString('base64')}`;
    }
  }

  async request(endpoint, { method = 'GET', jsonBody = null, binaryBody = null, headers = {} } = {}) {
    if (method !== 'GET' && this.dryRun) {
      throw new Error(`DRY-RUN SAFETY VIOLATION: refused ${method} ${endpoint}`);
    }
    if (this.noNetwork) return null;

    const reqHeaders = {
      Accept: 'application/json',
      ...headers,
    };
    if (this.#authHeader) {
      reqHeaders.Authorization = this.#authHeader;
    }

    let body = binaryBody;
    if (jsonBody !== null && body === null) {
      reqHeaders['Content-Type'] = 'application/json; charset=utf-8';
      body = JSON.stringify(jsonBody);
    }

    const url = endpoint.startsWith('http')
      ? endpoint
      : endpoint === '/'
        ? `${this.baseUrl}/wp-json/`
        : `${this.baseUrl}/wp-json${endpoint}`;

    let res;
    try {
      res = await fetch(url, {
        method,
        headers: reqHeaders,
        body,
        signal: AbortSignal.timeout(HTTP_TIMEOUT_MS),
      });
    } catch (netErr) {
      const isTimeout =
        netErr?.name === 'TimeoutError' ||
        netErr?.name === 'AbortError' ||
        /timeout/i.test(String(netErr?.message || ''));
      const err = new Error(
        `WP REST ${method} ${endpoint} ${isTimeout ? 'timed out' : 'network error'}: ${sanitizeErrorText(netErr?.message)}`,
      );
      err.isTimeout = isTimeout;
      throw err;
    }

    const text = await res.text();
    let json = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = null;
    }

    if (!res.ok) {
      const code = json?.code ? `[${json.code}] ` : '';
      const msg = sanitizeErrorText(json?.message || `${res.status} ${res.statusText}`);
      const err = new Error(`WP REST ${method} ${endpoint} failed (${res.status}): ${code}${msg}`);
      err.status = res.status;
      throw err;
    }

    return { data: json, headers: res.headers };
  }

  async fetchAllPaginated(baseEndpoint) {
    if (this.noNetwork) return [];
    const results = [];
    let page = 1;
    let totalPages = 1;
    const isTaxonomyOrMedia =
      baseEndpoint.includes('/categories') ||
      baseEndpoint.includes('/tags') ||
      baseEndpoint.includes('/media');
    const authParams = this.hasAuth
      ? `${isTaxonomyOrMedia ? '' : '&status=publish,future,draft,pending,private'}&context=edit`
      : '';

    while (page <= totalPages) {
      const sep = baseEndpoint.includes('?') ? '&' : '?';
      const resp = await this.request(`${baseEndpoint}${sep}per_page=100&page=${page}${authParams}`);
      if (!resp) break;
      results.push(...(Array.isArray(resp.data) ? resp.data : []));
      totalPages = Number(resp.headers.get('x-wp-totalpages') || '1');
      page += 1;
    }
    return results;
  }
}

function decodeBasicHtmlEntities(value) {
  return String(value || '')
    .replace(/&#0*38;|&amp;/gi, '&')
    .replace(/&#0*39;|&#8216;|&#8217;|&lsquo;|&rsquo;|[\u2018\u2019]/gi, "'")
    .replace(/&#8220;|&#8221;|&ldquo;|&rdquo;|&quot;|[\u201c\u201d]/gi, '"')
    .replace(/&#8211;|&ndash;/gi, '–')
    .replace(/&#8212;|&mdash;/gi, '—')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>');
}

async function discoverRestCapabilities(wp, { noNetwork }) {
  const discovery = {
    checked: false,
    endpoints: {
      posts: false,
      pages: false,
      categories: false,
      tags: false,
      media: false,
      authors: false,
      rankMathUpdateMeta: false,
      rankMathGetHead: false,
      rankMathGetPostSeoMeta: false,
    },
    authorsTypePermissions: null,
    authenticatedUserCapabilitiesOk: null,
    error: null,
  };

  if (noNetwork) return discovery;

  try {
    const [rootIdx, authorsTypeResp] = await Promise.all([
      wp.request('/'),
      wp.request(wp.hasAuth ? '/wp/v2/types/authors?context=edit' : '/wp/v2/types/authors').catch(() => null),
    ]);

    const routes = rootIdx?.data?.routes || {};
    discovery.checked = true;
    discovery.endpoints.posts = Boolean(routes['/wp/v2/posts']);
    discovery.endpoints.pages = Boolean(routes['/wp/v2/pages']);
    discovery.endpoints.categories = Boolean(routes['/wp/v2/categories']);
    discovery.endpoints.tags = Boolean(routes['/wp/v2/tags']);
    discovery.endpoints.media = Boolean(routes['/wp/v2/media']);
    discovery.endpoints.authors = Boolean(routes['/wp/v2/authors']);
    discovery.endpoints.rankMathUpdateMeta = Boolean(routes['/rankmath/v1/updateMeta']);
    discovery.endpoints.rankMathGetHead = Boolean(routes['/rankmath/v1/getHead']);
    const hasWpAbilitiesRunRoute = Object.keys(routes).some((r) => r.startsWith('/wp-abilities/v1/abilities/'));
    if (hasWpAbilitiesRunRoute && wp.hasAuth) {
      const rmAbility = await wp
        .request('/wp-abilities/v1/abilities/rank-math/get-post-seo-meta')
        .catch(() => null);
      discovery.endpoints.rankMathGetPostSeoMeta = Boolean(rmAbility && rmAbility.status >= 200 && rmAbility.status < 300);
    }

    if (authorsTypeResp?.data) {
      discovery.authorsTypePermissions = {
        restBase: authorsTypeResp.data.rest_base,
        capabilities: authorsTypeResp.data.capabilities || null,
      };
    }

    if (wp.hasAuth) {
      const me = await wp.request('/wp/v2/users/me?context=edit').catch(() => null);
      if (me?.data?.capabilities) {
        const caps = me.data.capabilities;
        discovery.authenticatedUserCapabilitiesOk = Boolean(
          caps.edit_posts && caps.publish_posts && caps.edit_pages && caps.upload_files && caps.manage_categories,
        );
      }
    }
  } catch (err) {
    discovery.error = sanitizeErrorText(err instanceof Error ? err.message : String(err));
  }

  return discovery;
}

async function createOrRecoverByLookup(wp, { createFn, lookupFn }) {
  try {
    return { created: await createFn(), recovered: false };
  } catch (err) {
    if (err.isTimeout || (err.status && err.status >= 500)) {
      const recovered = await lookupFn().catch(() => null);
      if (recovered) {
        return { created: recovered, recovered: true };
      }
    }
    throw err;
  }
}

async function runLiveMigration({
  wp,
  catalog,
  mediaInventory,
  selectedArticles,
  existing,
  discovery,
  priorIdMap,
  args,
  logDir,
}) {
  const idMapPath = path.join(logDir, 'id-map.json');
  const runLogPath = path.join(logDir, 'migration-run-latest.json');

  const idMap = {
    generatedAt: new Date().toISOString(),
    categories: { ...(priorIdMap.categories || {}) },
    subcategories: { ...(priorIdMap.subcategories || {}) },
    tags: { ...(priorIdMap.tags || {}) },
    media: { ...(priorIdMap.media || {}) },
    authors: { ...(priorIdMap.authors || {}) },
    pages: { ...(priorIdMap.pages || {}) },
    articles: { ...(priorIdMap.articles || {}) },
  };

  const runLog = {
    mode: 'LIVE-EXECUTE',
    scope: args.all ? 'full-catalog' : `pilot (${selectedArticles.length} published articles)`,
    startedAt: new Date().toISOString(),
    completedAt: null,
    status: 'in_progress',
    counts: {
      categoriesParent: { created: 0, reused: 0, failed: 0 },
      categoriesSub: { created: 0, reused: 0, failed: 0, skippedDependency: 0 },
      tags: { created: 0, reused: 0, failed: 0 },
      media: { uploaded: 0, reused: 0, failed: 0 },
      authors: { created: 0, updated: 0, skippedExisting: 0, skippedDependency: 0, failed: 0 },
      pages: { updated: 0, skipped: 0, failed: 0 },
      articles: { created: 0, updated: 0, skippedExisting: 0, skippedDependency: 0, failed: 0, seoUpdated: 0, seoFailed: 0 },
    },
    verification: {
      passed: 0,
      failed: 0,
      items: [],
    },
    items: [],
    errors: [],
  };

  let pendingNoopFlushCount = 0;

  const flushCheckpoints = () => {
    pendingNoopFlushCount = 0;
    const diskMap = readJsonSafe(idMapPath, null);
    const safeIdMap = diskMap ? mergeIdMaps(diskMap, idMap) : idMap;
    for (const bucket of CHECKPOINT_BUCKETS) {
      idMap[bucket] = safeIdMap[bucket];
    }
    idMap.generatedAt = new Date().toISOString();
    writeJsonAtomic(idMapPath, idMap);
    writeJsonAtomic(runLogPath, runLog);
  };

  const onSignal = (sig) => {
    runLog.status = `interrupted:${sig}`;
    runLog.completedAt = new Date().toISOString();
    try {
      flushCheckpoints();
    } catch {
      // Best-effort checkpoint flush on signal; prior valid checkpoint remains preserved.
    }
    process.exit(130);
  };
  process.on('SIGINT', onSignal);
  process.on('SIGTERM', onSignal);

  const recordItem = (entry) => {
    runLog.items.push({ timestamp: new Date().toISOString(), ...entry });
    if (entry.error) runLog.errors.push(`${entry.type}:${entry.slug}: ${entry.error}`);
    const isReadOnlyReused = entry.status === 'reused' || entry.status === 'skipped-existing';
    if (isReadOnlyReused) {
      pendingNoopFlushCount += 1;
      if (pendingNoopFlushCount >= 20) {
        flushCheckpoints();
      }
      return;
    }
    flushCheckpoints();
  };

  const recordVerification = (entry) => {
    if (entry.ok) runLog.verification.passed += 1;
    else runLog.verification.failed += 1;
    runLog.verification.items.push(entry);
    flushCheckpoints();
  };

  const failedCategoryIds = new Set();
  const failedSubcategoryIds = new Set();
  const failedTagSlugs = new Set();
  const failedMediaUrls = new Set();
  const failedAuthorIds = new Set();

  const existingCatByParentSlug = new Map(existing.categories.map((c) => [`${c.parent}:${c.slug}`, c]));
  const existingTagBySlug = new Map(existing.tags.map((t) => [t.slug, t]));
  const existingAuthorBySlug = new Map(existing.authors.map((a) => [a.slug, a]));
  const existingPageBySlug = new Map(existing.pages.map((p) => [p.slug, p]));
  const existingPostBySlug = new Map(existing.posts.map((p) => [p.slug, p]));

  try {
    // 1. Parent categories
    for (const cat of catalog.categories) {
      const match = existingCatByParentSlug.get(`0:${cat.slug}`);
      if (match) {
        idMap.categories[cat.id] = match.id;
        runLog.counts.categoriesParent.reused += 1;
        recordItem({ type: 'category', slug: cat.slug, sourceId: cat.id, wpId: match.id, status: 'reused' });
        continue;
      }
      try {
        const { created, recovered } = await createOrRecoverByLookup(wp, {
          createFn: async () =>
            (await wp.request('/wp/v2/categories', {
              method: 'POST',
              jsonBody: { name: cat.name, slug: cat.slug, description: cat.description || '', parent: 0 },
            })).data,
          lookupFn: async () => {
            const found = await wp.request(`/wp/v2/categories?slug=${encodeURIComponent(cat.slug)}&context=edit`);
            return (found?.data || []).find((c) => c.parent === 0 && c.slug === cat.slug) || null;
          },
        });
        idMap.categories[cat.id] = created.id;
        existingCatByParentSlug.set(`0:${cat.slug}`, created);
        runLog.counts.categoriesParent.created += 1;
        recordItem({
          type: 'category',
          slug: cat.slug,
          sourceId: cat.id,
          wpId: created.id,
          status: recovered ? 'recovered-after-timeout' : 'created',
        });
      } catch (err) {
        failedCategoryIds.add(cat.id);
        runLog.counts.categoriesParent.failed += 1;
        recordItem({
          type: 'category',
          slug: cat.slug,
          sourceId: cat.id,
          wpId: null,
          status: 'failed',
          error: sanitizeErrorText(err.message),
        });
      }
    }

    // 2. Subcategories
    for (const sub of catalog.subcategories) {
      const wpParentId = idMap.categories[sub.parentCategoryId];
      if (!wpParentId || failedCategoryIds.has(sub.parentCategoryId)) {
        failedSubcategoryIds.add(sub.id);
        runLog.counts.categoriesSub.skippedDependency += 1;
        recordItem({
          type: 'subcategory',
          slug: sub.slug,
          sourceId: sub.id,
          wpId: null,
          status: 'skipped-dependency',
          error: `Parent category ${sub.parentCategoryId} unavailable`,
        });
        continue;
      }
      const match = existingCatByParentSlug.get(`${wpParentId}:${sub.slug}`);
      if (match) {
        idMap.subcategories[sub.id] = match.id;
        runLog.counts.categoriesSub.reused += 1;
        recordItem({ type: 'subcategory', slug: sub.slug, sourceId: sub.id, wpId: match.id, status: 'reused' });
        continue;
      }
      try {
        const { created, recovered } = await createOrRecoverByLookup(wp, {
          createFn: async () =>
            (await wp.request('/wp/v2/categories', {
              method: 'POST',
              jsonBody: { name: sub.name, slug: sub.slug, description: sub.description || '', parent: wpParentId },
            })).data,
          lookupFn: async () => {
            const found = await wp.request(`/wp/v2/categories?slug=${encodeURIComponent(sub.slug)}&context=edit`);
            return (found?.data || []).find((c) => c.parent === wpParentId && c.slug === sub.slug) || null;
          },
        });
        idMap.subcategories[sub.id] = created.id;
        existingCatByParentSlug.set(`${wpParentId}:${sub.slug}`, created);
        runLog.counts.categoriesSub.created += 1;
        recordItem({
          type: 'subcategory',
          slug: sub.slug,
          sourceId: sub.id,
          wpId: created.id,
          status: recovered ? 'recovered-after-timeout' : 'created',
        });
      } catch (err) {
        failedSubcategoryIds.add(sub.id);
        runLog.counts.categoriesSub.failed += 1;
        recordItem({
          type: 'subcategory',
          slug: sub.slug,
          sourceId: sub.id,
          wpId: null,
          status: 'failed',
          error: sanitizeErrorText(err.message),
        });
      }
    }

    // 3. Tags
    for (const tag of catalog.tags) {
      const match = existingTagBySlug.get(tag.slug);
      if (match) {
        idMap.tags[tag.slug] = match.id;
        runLog.counts.tags.reused += 1;
        recordItem({ type: 'tag', slug: tag.slug, sourceId: tag.id, wpId: match.id, status: 'reused' });
        continue;
      }
      try {
        const { created, recovered } = await createOrRecoverByLookup(wp, {
          createFn: async () =>
            (await wp.request('/wp/v2/tags', { method: 'POST', jsonBody: { name: tag.name, slug: tag.slug } })).data,
          lookupFn: async () => {
            const found = await wp.request(`/wp/v2/tags?slug=${encodeURIComponent(tag.slug)}&context=edit`);
            return (found?.data || []).find((t) => t.slug === tag.slug) || null;
          },
        });
        idMap.tags[tag.slug] = created.id;
        existingTagBySlug.set(tag.slug, created);
        runLog.counts.tags.created += 1;
        recordItem({
          type: 'tag',
          slug: tag.slug,
          sourceId: tag.id,
          wpId: created.id,
          status: recovered ? 'recovered-after-timeout' : 'created',
        });
      } catch (err) {
        failedTagSlugs.add(tag.slug);
        runLog.counts.tags.failed += 1;
        recordItem({
          type: 'tag',
          slug: tag.slug,
          sourceId: tag.id,
          wpId: null,
          status: 'failed',
          error: sanitizeErrorText(err.message),
        });
      }
    }

    // 4. Media Library (deduplicated)
    const mediaUrlMap = new Map();
    for (const asset of mediaInventory.assets) {
      if (!asset.exists) {
        failedMediaUrls.add(asset.sourceUrl);
        runLog.counts.media.failed += 1;
        recordItem({
          type: 'media',
          slug: asset.mediaSlug,
          sourceId: asset.sourceUrl,
          wpId: null,
          status: 'failed',
          error: `Missing local file ${asset.sourceUrl}`,
        });
        continue;
      }

      const existingMatch = matchExistingMedia(asset, existing.media, idMap);
      if (existingMatch) {
        idMap.media[asset.sourceUrl] = existingMatch.item.id;
        mediaUrlMap.set(asset.sourceUrl, existingMatch.item.source_url || asset.sourceUrl);
        runLog.counts.media.reused += 1;
        recordItem({
          type: 'media',
          slug: asset.mediaSlug,
          sourceId: asset.sourceUrl,
          wpId: existingMatch.item.id,
          status: `reused (${existingMatch.matchedBy})`,
        });
        continue;
      }

      try {
        const buf = fs.readFileSync(asset.localPath);
        const { created, recovered } = await createOrRecoverByLookup(wp, {
          createFn: async () =>
            (await wp.request('/wp/v2/media', {
              method: 'POST',
              binaryBody: buf,
              headers: {
                'Content-Type': asset.mimeType,
                'Content-Disposition': `attachment; filename="${asset.filename}"`,
              },
            })).data,
          lookupFn: async () => {
            const refreshed = await wp.fetchAllPaginated('/wp/v2/media');
            return matchExistingMedia(asset, refreshed, idMap)?.item || null;
          },
        });

        const mediaId = created.id;
        const captionParts = [asset.caption, asset.credit ? `Credit: ${asset.credit}` : ''].filter(Boolean);
        await wp.request(`/wp/v2/media/${mediaId}`, {
          method: 'POST',
          jsonBody: {
            alt_text: asset.altText,
            caption: captionParts.join(' | '),
            title: asset.altText,
          },
        });

        idMap.media[asset.sourceUrl] = mediaId;
        mediaUrlMap.set(asset.sourceUrl, created.source_url || asset.sourceUrl);
        existing.media.push(created);
        runLog.counts.media.uploaded += 1;
        recordItem({
          type: 'media',
          slug: asset.mediaSlug,
          sourceId: asset.sourceUrl,
          wpId: mediaId,
          status: recovered ? 'recovered-after-timeout' : 'created',
        });

        // Read-back verification for uploaded media
        const verifiedMedia = await wp.request(`/wp/v2/media/${mediaId}?context=edit`).catch(() => null);
        recordVerification({
          type: 'media',
          wpId: mediaId,
          slug: asset.mediaSlug,
          ok: Boolean(verifiedMedia?.data?.id === mediaId && verifiedMedia.data.alt_text === asset.altText),
          details: verifiedMedia ? 'Verified media ID and alt_text' : 'Media read-back GET failed',
        });
      } catch (err) {
        failedMediaUrls.add(asset.sourceUrl);
        runLog.counts.media.failed += 1;
        recordItem({
          type: 'media',
          slug: asset.mediaSlug,
          sourceId: asset.sourceUrl,
          wpId: null,
          status: 'failed',
          error: sanitizeErrorText(err.message),
        });
      }
    }

    // 5. Authors CPT
    for (const author of catalog.authors) {
      const existingAuthor = existingAuthorBySlug.get(author.slug);
      if (existingAuthor && !args.updateExisting) {
        idMap.authors[author.id] = existingAuthor.id;
        runLog.counts.authors.skippedExisting += 1;
        recordItem({ type: 'author', slug: author.slug, sourceId: author.id, wpId: existingAuthor.id, status: 'skipped-existing' });
        continue;
      }

      if (author.categoryId && (!idMap.categories[author.categoryId] || failedCategoryIds.has(author.categoryId))) {
        failedAuthorIds.add(author.id);
        runLog.counts.authors.skippedDependency += 1;
        recordItem({
          type: 'author',
          slug: author.slug,
          sourceId: author.id,
          wpId: null,
          status: 'skipped-dependency',
          error: `Primary category ${author.categoryId} unavailable`,
        });
        continue;
      }

      if (author.profileImage?.url && failedMediaUrls.has(author.profileImage.url)) {
        failedAuthorIds.add(author.id);
        runLog.counts.authors.skippedDependency += 1;
        recordItem({
          type: 'author',
          slug: author.slug,
          sourceId: author.id,
          wpId: null,
          status: 'skipped-dependency',
          error: `Profile image ${author.profileImage.url} unavailable`,
        });
        continue;
      }

      const primaryCatWpId = idMap.categories[author.categoryId] || null;
      const profileMediaId = idMap.media[author.profileImage?.url] || 0;
      const payload = {
        title: author.name,
        slug: author.slug,
        content: markdownToGutenbergHtml(author.biography || ''),
        status: 'publish',
        featured_media: profileMediaId,
        acf: {
          author_role: author.role || '',
          primary_category: primaryCatWpId,
        },
      };

      try {
        const endpoint = existingAuthor ? `/wp/v2/authors/${existingAuthor.id}` : '/wp/v2/authors';
        const { created, recovered } = await createOrRecoverByLookup(wp, {
          createFn: async () => (await wp.request(endpoint, { method: 'POST', jsonBody: payload })).data,
          lookupFn: async () => {
            const found = await wp.request(`/wp/v2/authors?slug=${encodeURIComponent(author.slug)}&status=publish,draft,pending,private&context=edit`);
            return (found?.data || []).find((a) => a.slug === author.slug) || null;
          },
        });

        idMap.authors[author.id] = created.id;
        existingAuthorBySlug.set(author.slug, created);
        if (existingAuthor) runLog.counts.authors.updated += 1;
        else runLog.counts.authors.created += 1;
        recordItem({
          type: 'author',
          slug: author.slug,
          sourceId: author.id,
          wpId: created.id,
          status: existingAuthor ? 'updated' : recovered ? 'recovered-after-timeout' : 'created',
        });

        // Read-back verification of Author + ACF fields
        const verifiedAuthor = await wp.request(`/wp/v2/authors/${created.id}?context=edit`).catch(() => null);
        const authorAcfOk = Boolean(
          verifiedAuthor?.data?.acf &&
            verifiedAuthor.data.acf.author_role === (author.role || '') &&
            Number(verifiedAuthor.data.acf.primary_category) === Number(primaryCatWpId) &&
            Number(verifiedAuthor.data.featured_media) === Number(profileMediaId),
        );
        recordVerification({
          type: 'author',
          wpId: created.id,
          slug: author.slug,
          ok: authorAcfOk,
          details: authorAcfOk ? 'Verified author ACF role, primary_category, and featured_media' : 'Author read-back ACF mismatch or GET failed',
        });
      } catch (err) {
        failedAuthorIds.add(author.id);
        runLog.counts.authors.failed += 1;
        recordItem({
          type: 'author',
          slug: author.slug,
          sourceId: author.id,
          wpId: null,
          status: 'failed',
          error: sanitizeErrorText(err.message),
        });
      }
    }

    // 6. Pages ACF & Write for Us Featured Media
    const contactPage = existingPageBySlug.get('contact-us');
    if (contactPage) {
      const contactEmail = cleanStr(catalog.siteJson.editorialEmail) || 'insightsdailyglobal@gmail.com';
      const contactAcf = { contact_email: contactEmail, ...CONTACT_FORM_DEFAULTS };
      try {
        await wp.request(`/wp/v2/pages/${contactPage.id}`, {
          method: 'POST',
          jsonBody: { acf: contactAcf },
        });
        idMap.pages['contact-us'] = contactPage.id;
        runLog.counts.pages.updated += 1;
        recordItem({ type: 'page-acf', slug: 'contact-us', sourceId: 'contact-us', wpId: contactPage.id, status: 'updated' });

        const vPage = await wp.request(`/wp/v2/pages/${contactPage.id}?context=edit`).catch(() => null);
        const acfOk = Boolean(
          vPage?.data?.acf?.contact_email === contactEmail &&
            vPage.data.acf.form_heading === CONTACT_FORM_DEFAULTS.form_heading &&
            vPage.data.acf.name_field?.label === CONTACT_FORM_DEFAULTS.name_field.label &&
            vPage.data.acf.submit_button_text === CONTACT_FORM_DEFAULTS.submit_button_text,
        );
        recordVerification({
          type: 'page-acf',
          wpId: contactPage.id,
          slug: 'contact-us',
          ok: acfOk,
          details: acfOk ? 'Verified Contact Us ACF fields persisted' : 'Contact Us ACF verification failed',
        });
      } catch (err) {
        runLog.counts.pages.failed += 1;
        recordItem({ type: 'page-acf', slug: 'contact-us', wpId: contactPage.id, status: 'failed', error: sanitizeErrorText(err.message) });
      }
    } else {
      runLog.counts.pages.failed += 1;
      recordItem({ type: 'page-acf', slug: 'contact-us', wpId: null, status: 'failed', error: 'Page slug contact-us not found in WP' });
    }

    for (const [slug, labels] of Object.entries(TOOL_LABEL_DEFAULTS)) {
      const page = existingPageBySlug.get(slug);
      if (!page) {
        runLog.counts.pages.failed += 1;
        recordItem({ type: 'page-acf', slug, wpId: null, status: 'failed', error: `Tool page slug ${slug} not found in WP` });
        continue;
      }
      try {
        await wp.request(`/wp/v2/pages/${page.id}`, { method: 'POST', jsonBody: { acf: labels } });
        idMap.pages[slug] = page.id;
        runLog.counts.pages.updated += 1;
        recordItem({ type: 'page-acf', slug, wpId: page.id, status: 'updated' });

        const vTool = await wp.request(`/wp/v2/pages/${page.id}?context=edit`).catch(() => null);
        const toolOk = Boolean(
          vTool?.data?.acf?.badge_label === labels.badge_label &&
            vTool.data.acf.cta_label === labels.cta_label &&
            (vTool.data.acf.short_name || '') === labels.short_name,
        );
        let seoRobotsOk = true;
        if (discovery.endpoints.rankMathGetHead && vTool?.data?.link) {
          const rmHead = await wp
            .request(`/rankmath/v1/getHead?url=${encodeURIComponent(vTool.data.link)}`)
            .catch(() => null);
          seoRobotsOk = Boolean(rmHead?.data?.success && /noindex/i.test(rmHead.data.head || '') && /nofollow/i.test(rmHead.data.head || ''));
        }
        recordVerification({
          type: 'tool-page',
          wpId: page.id,
          slug,
          ok: toolOk && seoRobotsOk,
          details: toolOk && seoRobotsOk ? 'Verified Tool ACF labels + Rank Math noindex/nofollow' : `Verification issue (acf=${toolOk}, noindex=${seoRobotsOk})`,
        });
      } catch (err) {
        runLog.counts.pages.failed += 1;
        recordItem({ type: 'page-acf', slug, wpId: page.id, status: 'failed', error: sanitizeErrorText(err.message) });
      }
    }

    const writeForUsPage = existingPageBySlug.get('write-for-us');
    if (writeForUsPage) {
      if (writeForUsPage.featured_media && writeForUsPage.featured_media > 0) {
        idMap.pages['write-for-us'] = writeForUsPage.id;
        runLog.counts.pages.skipped += 1;
        recordItem({ type: 'page-media', slug: 'write-for-us', wpId: writeForUsPage.id, status: 'skipped-existing' });
      } else {
        const wfMediaId = idMap.media[catalog.writeForUsCover?.url] || 0;
        if (!wfMediaId) {
          runLog.counts.pages.failed += 1;
          recordItem({ type: 'page-media', slug: 'write-for-us', wpId: writeForUsPage.id, status: 'failed', error: 'Cover media unavailable' });
        } else {
          try {
            await wp.request(`/wp/v2/pages/${writeForUsPage.id}`, {
              method: 'POST',
              jsonBody: { featured_media: wfMediaId },
            });
            idMap.pages['write-for-us'] = writeForUsPage.id;
            runLog.counts.pages.updated += 1;
            recordItem({ type: 'page-media', slug: 'write-for-us', wpId: writeForUsPage.id, status: 'updated' });

            const vWf = await wp.request(`/wp/v2/pages/${writeForUsPage.id}?context=edit`).catch(() => null);
            recordVerification({
              type: 'page-media',
              wpId: writeForUsPage.id,
              slug: 'write-for-us',
              ok: Number(vWf?.data?.featured_media) === Number(wfMediaId),
              details: 'Verified Write for Us featured_media ID',
            });
          } catch (err) {
            runLog.counts.pages.failed += 1;
            recordItem({ type: 'page-media', slug: 'write-for-us', wpId: writeForUsPage.id, status: 'failed', error: sanitizeErrorText(err.message) });
          }
        }
      }
    }

    // 7. Selected Articles + 8. Rank Math SEO + Read-back Verification
    for (const art of selectedArticles) {
      const cachedArticleWpId = priorIdMap?.articles?.[art.id] ?? null;
      const existingPost = existingPostBySlug.get(art.slug);
      const matchedWpId = existingPost?.id ?? cachedArticleWpId;
      if (matchedWpId && !args.updateExisting) {
        idMap.articles[art.id] = matchedWpId;
        runLog.counts.articles.skippedExisting += 1;
        recordItem({
          type: 'article',
          slug: art.slug,
          sourceId: art.id,
          wpId: matchedWpId,
          status: 'skipped-existing',
          matchedBy: existingPost ? 'wp-rest' : 'id-map-fallback',
        });
        continue;
      }

      const wpCatId = idMap.categories[art.categoryId];
      const wpSubId = idMap.subcategories[art.subcategoryId];
      const wpAuthorProfileId = idMap.authors[art.authorId];
      const coverMediaId = art.coverImage?.url ? idMap.media[art.coverImage.url] : 0;
      const missingTags = art.tagSlugs.filter((s) => !idMap.tags[s] || failedTagSlugs.has(s));

      const depFailures = [];
      if (!wpCatId || failedCategoryIds.has(art.categoryId)) depFailures.push(`category:${art.categoryId}`);
      if (!wpSubId || failedSubcategoryIds.has(art.subcategoryId)) depFailures.push(`subcategory:${art.subcategoryId}`);
      if (!wpAuthorProfileId || failedAuthorIds.has(art.authorId)) depFailures.push(`author:${art.authorId}`);
      if (art.coverImage?.url && (!coverMediaId || failedMediaUrls.has(art.coverImage.url))) depFailures.push(`cover:${art.coverImage.url}`);
      if (missingTags.length > 0) depFailures.push(`tags:${missingTags.join(',')}`);

      if (depFailures.length > 0) {
        runLog.counts.articles.skippedDependency += 1;
        recordItem({
          type: 'article',
          slug: art.slug,
          sourceId: art.id,
          wpId: null,
          status: 'skipped-dependency',
          error: `Missing parent dependencies: ${depFailures.join('; ')}`,
        });
        continue;
      }

      const tagIds = art.tagSlugs.map((s) => idMap.tags[s]);
      const postPayload = {
        title: art.title,
        slug: art.slug,
        excerpt: art.excerpt,
        content: markdownToGutenbergHtml(art.markdownBody, mediaUrlMap),
        status: art.wpStatus,
        ...(art.publishedAt ? { date_gmt: toWpGmtDate(art.publishedAt) } : {}),
        categories: [wpCatId, wpSubId],
        tags: tagIds,
        featured_media: coverMediaId,
        acf: {
          author_profile: wpAuthorProfileId,
          ...art.flags,
          ...(art.editorialStatus === 'needs_review' && art.reviewNote
            ? { review_note: art.reviewNote }
            : {}),
        },
      };

      let wpPostId = null;
      let savedLink = null;
      try {
        const endpoint = existingPost ? `/wp/v2/posts/${existingPost.id}` : '/wp/v2/posts';
        const { created, recovered } = await createOrRecoverByLookup(wp, {
          createFn: async () => (await wp.request(endpoint, { method: 'POST', jsonBody: postPayload })).data,
          lookupFn: async () => {
            const found = await wp.request(
              `/wp/v2/posts?slug=${encodeURIComponent(art.slug)}&status=publish,future,draft,pending,private&context=edit`,
            );
            return (found?.data || []).find((p) => p.slug === art.slug) || null;
          },
        });
        wpPostId = created.id;
        savedLink = created.link;
        idMap.articles[art.id] = wpPostId;
        existingPostBySlug.set(art.slug, created);

        if (existingPost) runLog.counts.articles.updated += 1;
        else runLog.counts.articles.created += 1;
        recordItem({
          type: 'article',
          slug: art.slug,
          sourceId: art.id,
          wpId: wpPostId,
          status: existingPost ? 'updated' : recovered ? 'recovered-after-timeout' : 'created',
        });
      } catch (err) {
        runLog.counts.articles.failed += 1;
        recordItem({
          type: 'article',
          slug: art.slug,
          sourceId: art.id,
          wpId: null,
          status: 'failed',
          error: sanitizeErrorText(err.message),
        });
        continue;
      }

      const seoTitle = art.seo.metaTitle || art.title;
      const seoDescription = art.seo.metaDescription || art.excerpt;
      let seoWriteOk = false;
      if (!discovery.endpoints.rankMathUpdateMeta) {
        runLog.counts.articles.seoFailed += 1;
        runLog.errors.push(`SEO skipped for ${art.slug}: /rankmath/v1/updateMeta not registered`);
      } else {
        try {
          await wp.request('/rankmath/v1/updateMeta', {
            method: 'POST',
            jsonBody: {
              objectID: wpPostId,
              objectType: 'post',
              meta: {
                rank_math_title: seoTitle,
                rank_math_description: seoDescription,
                rank_math_facebook_title: seoTitle,
                rank_math_facebook_description: seoDescription,
              },
            },
          });
          seoWriteOk = true;
          runLog.counts.articles.seoUpdated += 1;
        } catch (seoErr) {
          runLog.counts.articles.seoFailed += 1;
          runLog.errors.push(`SEO update error for ${art.slug}: ${sanitizeErrorText(seoErr.message)}`);
        }
      }

      // Read-back verification of post relationships, ACF flags, featured image, and Rank Math head
      const vPost = await wp.request(`/wp/v2/posts/${wpPostId}?context=edit`).catch(() => null);
      const postCats = Array.isArray(vPost?.data?.categories) ? vPost.data.categories.map(Number) : [];
      const postTags = Array.isArray(vPost?.data?.tags) ? vPost.data.tags.map(Number) : [];
      const acfData = vPost?.data?.acf || {};
      const verifyFailures = [];

      if (!vPost?.data) {
        verifyFailures.push('GET post read-back failed');
      } else {
        if (vPost.data.slug !== art.slug) verifyFailures.push(`slug=${vPost.data.slug}`);
        if (vPost.data.status !== art.wpStatus) verifyFailures.push(`status=${vPost.data.status}`);
        if (!postCats.includes(wpCatId) || !postCats.includes(wpSubId)) verifyFailures.push('categories mismatch');
        if (!tagIds.every((tid) => postTags.includes(tid))) verifyFailures.push('tags mismatch');
        if (Number(vPost.data.featured_media) !== Number(coverMediaId)) verifyFailures.push('featured_media mismatch');
        if (Number(acfData.author_profile) !== Number(wpAuthorProfileId)) verifyFailures.push('acf.author_profile mismatch');
        for (const k of ['is_featured', 'is_breaking', 'is_trending', 'is_editors_pick']) {
          if (Boolean(acfData[k]) !== Boolean(art.flags[k])) verifyFailures.push(`acf.${k} mismatch`);
        }
        if (art.editorialStatus === 'needs_review' && art.reviewNote) {
          const savedNote = cleanStr(acfData.review_note).replace(/\r\n/g, '\n');
          const expectedNote = art.reviewNote.replace(/\r\n/g, '\n');
          if (savedNote !== expectedNote) {
            verifyFailures.push('acf.review_note mismatch');
          }
        }
      }

      if (seoWriteOk) {
        if (art.wpStatus === 'publish') {
          if (discovery.endpoints.rankMathGetHead && (vPost?.data?.link || savedLink)) {
            const targetUrl = vPost?.data?.link || savedLink;
            const rmHead = await wp
              .request(`/rankmath/v1/getHead?url=${encodeURIComponent(targetUrl)}`)
              .catch(() => null);
            const decodedHead = decodeBasicHtmlEntities(rmHead?.data?.head || '');
            const expectedTitleSnippet = decodeBasicHtmlEntities(seoTitle).slice(0, 20);
            if (!rmHead?.data?.success || !decodedHead.includes(expectedTitleSnippet)) {
              verifyFailures.push('Rank Math getHead verification failed');
            }
          }
        } else if (!discovery.endpoints.rankMathGetPostSeoMeta) {
          verifyFailures.push('Rank Math authenticated SEO read-back endpoint unavailable for non-published post');
        } else {
          const rmSeo = await wp
            .request(`/wp-abilities/v1/abilities/rank-math/get-post-seo-meta/run?input[post_id]=${wpPostId}`)
            .catch(() => null);
          const decodedRmTitle = decodeBasicHtmlEntities(rmSeo?.data?.title || '');
          const expectedTitleSnippet = decodeBasicHtmlEntities(seoTitle).slice(0, 20);
          const hasSavedTitle = decodedRmTitle.includes(expectedTitleSnippet);
          const hasSavedDescription = !seoDescription || Boolean((rmSeo?.data?.description || '').trim());
          if (!rmSeo || Number(rmSeo.data?.post_id) !== wpPostId || !hasSavedTitle || !hasSavedDescription) {
            verifyFailures.push('Rank Math authenticated SEO read-back verification failed');
          }
        }
      }

      recordVerification({
        type: 'article',
        wpId: wpPostId,
        slug: art.slug,
        ok: verifyFailures.length === 0,
        details: verifyFailures.length === 0 ? 'Verified post fields, relationships, ACF, media & Rank Math SEO' : verifyFailures.join('; '),
      });
    }

    runLog.status = runLog.errors.length === 0 && runLog.verification.failed === 0 ? 'completed' : 'completed-with-issues';
    runLog.completedAt = new Date().toISOString();
  } finally {
    process.off('SIGINT', onSignal);
    process.off('SIGTERM', onSignal);
    if (!runLog.completedAt) {
      runLog.status = runLog.status === 'in_progress' ? 'aborted' : runLog.status;
      runLog.completedAt = new Date().toISOString();
    }
    try {
      flushCheckpoints();
    } catch (flushErr) {
      console.error(`Warning: final checkpoint flush failed: ${flushErr instanceof Error ? flushErr.message : String(flushErr)}`);
    }
  }

  return runLog;
}

async function main() {
  const webRoot = resolveWebRoot();
  const args = parseCliArgs(process.argv.slice(2));

  // Strict process.env checks (never loads .env files automatically).
  const rawBaseUrl = cleanStr(process.env.WP_BASE_URL);
  const rawUsername = cleanStr(process.env.WP_USERNAME);
  const rawPassword = cleanStr(process.env.WP_APP_PASSWORD);

  const envCheck = {
    WP_BASE_URL: Boolean(rawBaseUrl),
    WP_USERNAME: Boolean(rawUsername),
    WP_APP_PASSWORD: Boolean(rawPassword),
  };

  if (args.execute) {
    const missing = Object.entries(envCheck)
      .filter(([, present]) => !present)
      .map(([k]) => k);
    if (missing.length > 0) {
      console.error(`ERROR: Missing required process.env variables for --execute: ${missing.join(', ')}`);
      process.exit(1);
    }
    let parsedUrl;
    try {
      parsedUrl = new URL(rawBaseUrl);
    } catch {
      console.error('ERROR: WP_BASE_URL is not a valid URL.');
      process.exit(1);
    }
    if (parsedUrl.protocol !== 'https:' && parsedUrl.protocol !== 'http:') {
      console.error('ERROR: WP_BASE_URL must use http: or https:.');
      process.exit(1);
    }
  }

  const wpBaseUrl = rawBaseUrl || DEFAULT_DRY_RUN_WP_URL;
  const catalog = loadLocalCatalog(webRoot);
  const selectedArticles = args.all
    ? catalog.articles
    : catalog.articles.filter((a) => args.pilotSlugs.includes(a.slug));

  if (!args.all) {
    const nonPublishedPilot = selectedArticles.filter((a) => a.editorialStatus !== 'published');
    if (nonPublishedPilot.length > 0) {
      throw new Error(
        `Pilot mode refuses non-published articles: ${nonPublishedPilot.map((a) => a.slug).join(', ')}`,
      );
    }
  }

  const mediaInventory = buildMediaInventory(
    webRoot,
    catalog.authors,
    selectedArticles,
    catalog.writeForUsCover,
  );
  const wp = new WpRestClient(wpBaseUrl, rawUsername, rawPassword, {
    dryRun: args.dryRun,
    noNetwork: args.noNetwork,
  });

  const logDir = path.join(webRoot, 'scripts', 'migration-logs');
  const priorIdMap = loadRecoverableIdMap(logDir, { allowPromote: args.execute });
  const discovery = await discoverRestCapabilities(wp, { noNetwork: args.noNetwork });

  let existing = {
    categories: [],
    tags: [],
    media: [],
    authors: [],
    pages: [],
    posts: [],
    liveInspectionOk: false,
    liveInspectionError: null,
  };

  if (!args.noNetwork) {
    try {
      const [categories, tags, media, authors, pages, posts] = await Promise.all([
        wp.fetchAllPaginated('/wp/v2/categories'),
        wp.fetchAllPaginated('/wp/v2/tags'),
        wp.fetchAllPaginated('/wp/v2/media'),
        wp.fetchAllPaginated('/wp/v2/authors'),
        wp.fetchAllPaginated('/wp/v2/pages'),
        wp.fetchAllPaginated('/wp/v2/posts'),
      ]);
      existing = {
        categories,
        tags,
        media,
        authors,
        pages,
        posts,
        liveInspectionOk: true,
        liveInspectionError: null,
      };
    } catch (err) {
      existing.liveInspectionError = sanitizeErrorText(err instanceof Error ? err.message : String(err));
      if (args.execute) {
        throw new Error(`Aborting live migration; failed initial WP inspection: ${existing.liveInspectionError}`);
      }
    }
  }

  if (args.execute) {
    console.log('=== GLOBAL INSIGHTS DAILY — LIVE WORDPRESS MIGRATION ===');
    console.log(`Scope: ${args.all ? 'full-catalog' : `pilot (${selectedArticles.length} published articles)`}`);
    console.log(`Overwrite existing content (--update-existing): ${args.updateExisting}`);
    const runLog = await runLiveMigration({
      wp,
      catalog,
      mediaInventory,
      selectedArticles,
      existing,
      discovery,
      priorIdMap,
      args,
      logDir,
    });
    console.log(JSON.stringify({ status: runLog.status, counts: runLog.counts, verification: { passed: runLog.verification.passed, failed: runLog.verification.failed }, errors: runLog.errors }, null, 2));
    console.log(`Checkpoints written to: ${logDir}`);
    if (runLog.errors.length > 0 || runLog.verification.failed > 0) process.exitCode = 1;
    return;
  }

  // DRY-RUN MODE ONLY
  const existingCatBySlugParent = new Map(existing.categories.map((c) => [`${c.parent}:${c.slug}`, c]));
  const existingTagBySlug = new Map(existing.tags.map((t) => [t.slug, t]));
  const existingAuthorBySlug = new Map(existing.authors.map((a) => [a.slug, a]));
  const existingPageBySlug = new Map(existing.pages.map((p) => [p.slug, p]));
  const existingPostBySlug = new Map(existing.posts.map((p) => [p.slug, p]));

  const parentCatCreate = [];
  const parentCatReuse = [];
  const simulatedParentTermIdBySourceId = new Map();

  for (const cat of catalog.categories) {
    const match = existingCatBySlugParent.get(`0:${cat.slug}`);
    if (match) {
      parentCatReuse.push({ sourceId: cat.id, slug: cat.slug, wpId: match.id });
      simulatedParentTermIdBySourceId.set(cat.id, match.id);
    } else {
      parentCatCreate.push({ sourceId: cat.id, slug: cat.slug, name: cat.name });
      simulatedParentTermIdBySourceId.set(cat.id, `planned:cat:${cat.slug}`);
    }
  }

  const subCatCreate = [];
  const subCatReuse = [];
  for (const sub of catalog.subcategories) {
    const wpParent = simulatedParentTermIdBySourceId.get(sub.parentCategoryId);
    const match = typeof wpParent === 'number' ? existingCatBySlugParent.get(`${wpParent}:${sub.slug}`) : null;
    if (match) subCatReuse.push({ sourceId: sub.id, slug: sub.slug, parent: wpParent, wpId: match.id });
    else subCatCreate.push({ sourceId: sub.id, slug: sub.slug, name: sub.name, parentCategorySlug: sub.parentCategorySlug });
  }

  const tagCreate = [];
  const tagReuse = [];
  for (const tag of catalog.tags) {
    const match = existingTagBySlug.get(tag.slug);
    if (match) tagReuse.push({ sourceId: tag.id, slug: tag.slug, wpId: match.id });
    else tagCreate.push({ sourceId: tag.id, slug: tag.slug, name: tag.name });
  }

  const mediaUpload = [];
  const mediaReuse = [];
  for (const asset of mediaInventory.assets) {
    const match = matchExistingMedia(asset, existing.media, priorIdMap);
    if (match) {
      mediaReuse.push({ sourceUrl: asset.sourceUrl, wpId: match.item.id, matchedBy: match.matchedBy });
    } else {
      mediaUpload.push({
        sourceUrl: asset.sourceUrl,
        filename: asset.filename,
        mediaSlug: asset.mediaSlug,
        exists: asset.exists,
        sizeBytes: asset.sizeBytes,
        referencedBy: asset.referencedBy,
      });
    }
  }

  const authorCreate = [];
  const authorExisting = [];
  for (const author of catalog.authors) {
    const match = existingAuthorBySlug.get(author.slug);
    const record = {
      sourceId: author.id,
      slug: author.slug,
      name: author.name,
      author_role: author.role,
      primary_category: author.categorySlug,
      profileImage: author.profileImage?.url || '',
    };
    if (match) authorExisting.push({ ...record, wpId: match.id });
    else authorCreate.push(record);
  }

  const contactPage = existingPageBySlug.get('contact-us');
  const writeForUsPage = existingPageBySlug.get('write-for-us');
  const pageUpdates = [];

  pageUpdates.push({
    slug: 'contact-us',
    wpPageId: contactPage?.id ?? null,
    updateType: 'acf-contact-page-settings',
    action: contactPage ? 'update-acf' : 'missing-page-error',
    fields: Object.keys({ contact_email: true, ...CONTACT_FORM_DEFAULTS }),
  });

  for (const [slug, labels] of Object.entries(TOOL_LABEL_DEFAULTS)) {
    const toolPage = existingPageBySlug.get(slug);
    pageUpdates.push({
      slug,
      wpPageId: toolPage?.id ?? null,
      updateType: 'acf-tool-display-labels',
      action: toolPage ? 'update-acf' : 'missing-page-error',
      acfValues: labels,
      preserveRobots: 'noindex, nofollow',
    });
  }

  pageUpdates.push({
    slug: 'write-for-us',
    wpPageId: writeForUsPage?.id ?? null,
    updateType: 'featured-media',
    action: writeForUsPage
      ? writeForUsPage.featured_media > 0
        ? 'skip-existing-media'
        : 'set-featured-media'
      : 'missing-page-error',
    coverImage: catalog.writeForUsCover?.url || null,
  });

  const articlePlan = selectedArticles.map((art) => {
    const match = existingPostBySlug.get(art.slug);
    const cachedWpId = priorIdMap?.articles?.[art.id] ?? null;
    const isExisting = Boolean(match || cachedWpId);
    const cat = catalog.categories.find((c) => c.id === art.categoryId);
    const sub = catalog.subcategories.find((s) => s.id === art.subcategoryId);
    const author = catalog.authors.find((a) => a.id === art.authorId);

    return {
      action: isExisting ? (args.updateExisting ? 'update' : 'skip-existing') : 'create',
      wpId: match?.id ?? cachedWpId ?? null,
      matchedBy: match ? 'wp-rest' : cachedWpId ? 'id-map-fallback' : null,
      sourceId: art.id,
      slug: art.slug,
      title: art.title,
      sourceStatus: art.editorialStatus,
      wpStatus: art.wpStatus,
      category: cat?.slug || art.categoryId,
      subcategory: sub?.slug || art.subcategoryId,
      authorSlug: author?.slug || art.authorId,
      tagSlugs: art.tagSlugs,
      publishedAt: art.publishedAt,
      updatedAt: art.updatedAt || null,
      coverImage: art.coverImage?.url || null,
      inlineImages: art.inlineImages.map((img) => img.url),
      flags: art.flags,
      hasReviewNote: Boolean(art.editorialStatus === 'needs_review' && art.reviewNote),
      seo: {
        metaTitle: art.seo.metaTitle || art.title,
        metaDescription: art.seo.metaDescription || art.excerpt,
        hasCustomSeo: Boolean(art.seo.metaTitle || art.seo.metaDescription),
        rankMathEndpoint: '/rankmath/v1/updateMeta',
      },
      gutenbergBytes: Buffer.byteLength(markdownToGutenbergHtml(art.markdownBody), 'utf8'),
    };
  });

  const summary = {
    mode: 'DRY-RUN (0 WordPress writes performed)',
    timestamp: new Date().toISOString(),
    envCheck,
    wordpress: {
      liveInspectionOk: existing.liveInspectionOk,
      liveInspectionError: existing.liveInspectionError,
      existingCounts: {
        categories: existing.categories.length,
        tags: existing.tags.length,
        media: existing.media.length,
        authors: existing.authors.length,
        pages: existing.pages.length,
        posts: existing.posts.length,
      },
      restDiscovery: discovery,
    },
    scope: args.all ? 'full-catalog' : `pilot (${selectedArticles.length} published articles)`,
    mediaReconciliation: mediaInventory.reconciliation,
    operationsPlanned: {
      categoriesParent: { create: parentCatCreate.length, reuseExisting: parentCatReuse.length },
      categoriesSub: { create: subCatCreate.length, reuseExisting: subCatReuse.length },
      tags: { create: tagCreate.length, reuseExisting: tagReuse.length },
      media: {
        upload: mediaUpload.length,
        reuseExisting: mediaReuse.length,
        missingLocalFiles: mediaUpload.filter((m) => !m.exists).length,
      },
      authors: { create: authorCreate.length, existing: authorExisting.length },
      pages: {
        totalPlannedUpdates: pageUpdates.filter((p) => p.action.startsWith('update') || p.action.startsWith('set')).length,
        details: pageUpdates,
      },
      articles: {
        create: articlePlan.filter((a) => a.action === 'create').length,
        skipExisting: articlePlan.filter((a) => a.action === 'skip-existing').length,
        updateExisting: articlePlan.filter((a) => a.action === 'update').length,
        reviewNotesPlanned: articlePlan.filter((a) => a.action !== 'skip-existing' && a.hasReviewNote).length,
      },
      seoMetadataUpdates: articlePlan.filter((a) => a.action !== 'skip-existing').length,
    },
    pilotArticles: articlePlan,
  };

  const reportPath = path.join(logDir, 'dry-run-latest.json');
  writeJsonAtomic(reportPath, summary);

  console.log('=== GLOBAL INSIGHTS DAILY — WORDPRESS MIGRATION DRY-RUN ===');
  console.log(`Live GET inspection ok=${existing.liveInspectionOk} | envCheck=${JSON.stringify(envCheck)}`);
  console.log(`REST discovery checked=${discovery.checked} | authors=${discovery.endpoints.authors} | updateMeta=${discovery.endpoints.rankMathUpdateMeta} | getHead=${discovery.endpoints.rankMathGetHead}`);
  console.log(`Scope: ${summary.scope}`);
  console.log(`Parent Categories: +${parentCatCreate.length} create / ${parentCatReuse.length} reuse`);
  console.log(`Subcategories:     +${subCatCreate.length} create / ${subCatReuse.length} reuse`);
  console.log(`Tags:              +${tagCreate.length} create / ${tagReuse.length} reuse`);
  console.log(
    `Media Files:       +${mediaUpload.length} upload / ${mediaReuse.length} reuse (refs=${mediaInventory.reconciliation.totalReferences}, unique=${mediaInventory.reconciliation.uniqueFiles}, shared=${mediaInventory.reconciliation.deduplicatedCount}, missing=${summary.operationsPlanned.media.missingLocalFiles})`,
  );
  console.log(`Authors:           +${authorCreate.length} create / ${authorExisting.length} existing`);
  console.log(`Pages Updates:     ${summary.operationsPlanned.pages.totalPlannedUpdates} planned (contact-us + 5 Tools ACF + write-for-us cover)`);
  console.log(`Pilot Articles:    +${summary.operationsPlanned.articles.create} create / ${summary.operationsPlanned.articles.skipExisting} skip-existing (+${summary.operationsPlanned.seoMetadataUpdates} Rank Math SEO updates)`);
  console.log(`Dry-run report saved to: ${reportPath}`);
}

main().catch((err) => {
  console.error('Migration failed:', sanitizeErrorText(err instanceof Error ? err.message : String(err)));
  process.exit(1);
});
