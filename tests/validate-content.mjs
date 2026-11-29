import assert from 'assert';
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import ts from 'typescript';

const webRoot = process.cwd();
const tmpDir = path.join(webRoot, '.tmp-validate');

fs.rmSync(tmpDir, { recursive: true, force: true });
fs.mkdirSync(tmpDir, { recursive: true });

const filesToCompile = [
  'src/types/editorial.ts',
  'src/config/site.ts',
  'src/lib/content/markdown.ts',
  'src/lib/content/cms.ts',
  'src/lib/content/validateContent.ts',
];

for (const rel of filesToCompile) {
  const srcPath = path.join(webRoot, rel);
  const outPath = path.join(tmpDir, rel.replace(/\.ts$/, '.cjs'));
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  let source = fs.readFileSync(srcPath, 'utf8');
  source = source.replace(/(['"])@\//g, (_, q) => {
    const toRoot =
      path.relative(path.dirname(outPath), path.join(tmpDir, 'src')).replace(/\\/g, '/') || '.';
    return `${q}${toRoot}/`;
  });
  const compiled = ts.transpileModule(source, {
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.CommonJS,
      esModuleInterop: true,
    },
  });
  const rewritten = compiled.outputText.replace(
    /require\((['"])(\.[^'"]+)\1\)/g,
    (_, q, spec) => `require(${q}${spec.endsWith('.cjs') ? spec : `${spec}.cjs`}${q})`,
  );
  fs.writeFileSync(outPath, rewritten, 'utf8');
}

const require = createRequire(import.meta.url);
const yaml = require('js-yaml');

try {
  // 1. Validate .pages.yml configuration syntax and required CMS modules
  const pagesYmlRaw = fs.readFileSync(path.join(webRoot, '.pages.yml'), 'utf8');
  const pagesCfg = yaml.load(pagesYmlRaw);
  assert(Array.isArray(pagesCfg.media) && pagesCfg.media.length >= 1, '.pages.yml must define media');
  assert(Array.isArray(pagesCfg.content), '.pages.yml must define content');
  const moduleNames = new Set(pagesCfg.content.map((entry) => entry.name));
  for (const requiredModule of [
    'articles',
    'categories',
    'subcategories',
    'authors',
    'homepage-settings',
    'write-for-us',
    'static-pages',
    'website-settings',
  ]) {
    assert(moduleNames.has(requiredModule), `.pages.yml missing CMS module: ${requiredModule}`);
  }

  // 2. Verify reference field stored-value config in .pages.yml matches CMS loader expectations
  const articlesModule = pagesCfg.content.find((entry) => entry.name === 'articles');
  const refFields = ['category', 'subcategory', 'author'];
  for (const fieldName of refFields) {
    const field = articlesModule.fields.find((f) => f.name === fieldName);
    assert(field && field.type === 'reference', `articles.${fieldName} must be reference field`);
    assert.strictEqual(
      field.options?.value,
      '{fields.id}',
      `articles.${fieldName} must store {fields.id}`,
    );
  }

  // 3. Validate markdown XSS URL sanitization
  const mdMod = require(path.join(tmpDir, 'src/lib/content/markdown.cjs'));
  assert.strictEqual(
    mdMod.sanitizeImageUrl('javascript:alert(1)'),
    '/images/fallback-editorial.svg',
    'Unsafe javascript: image URL must fall back safely',
  );
  assert.strictEqual(
    mdMod.sanitizeImageUrl('//evil.example/img.png'),
    '/images/fallback-editorial.svg',
    'Protocol-relative image URL must fall back safely',
  );
  assert.strictEqual(
    mdMod.sanitizeImageUrl('/images/articles/business-1.jpg'),
    '/images/articles/business-1.jpg',
    'Local /images/ path must be preserved',
  );

  // 3b. Validate safe CMS date parsing prevents Invalid Date / sitemap crashes
  const cmsMod = require(path.join(tmpDir, 'src/lib/content/cms.cjs'));
  assert.strictEqual(cmsMod.parseSafeIsoDate(''), undefined, 'Empty string must not yield Invalid Date');
  assert.strictEqual(cmsMod.parseSafeIsoDate('not-a-date'), undefined, 'Malformed date must be rejected');
  assert.strictEqual(
    cmsMod.parseSafeIsoDate('2026-11-30 14:30'),
    '2026-11-30T14:30:00.000Z',
    'Space-separated CMS datetime must normalize to ISO UTC',
  );

  // 4. Run full relational & file-integrity CMS catalog validation (no hardcoded exact counts)
  const mod = require(path.join(tmpDir, 'src/lib/content/validateContent.cjs'));
  const result = mod.validateContentCatalog();
  console.log('Content Catalog Validation Stats:', JSON.stringify(result.stats));

  if (!result.valid) {
    console.error('CONTENT VALIDATION FAILED:');
    for (const err of result.errors) {
      console.error(' -', err);
    }
    process.exit(1);
  }

  assert(result.stats.parentCategories >= 1, 'Expected >= 1 parent category');
  assert(result.stats.authors >= 1, 'Expected >= 1 author');
  assert(result.stats.publishedArticles >= 1, 'Expected >= 1 published article');
  console.log('CONTENT VALIDATION PASSED!');
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
