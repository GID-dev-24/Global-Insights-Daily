import assert from 'assert';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { pathToFileURL } from 'url';
import ts from 'typescript';

const webRoot = process.cwd();
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'gid-validate-'));

const filesToCompile = [
  'src/types/editorial.ts',
  'src/config/site.ts',
  'src/content/categories.ts',
  'src/content/authors.ts',
  'src/content/articles/batch-a.ts',
  'src/content/articles/batch-b.ts',
  'src/content/articles/batch-c.ts',
  'src/content/articles/batch-d.ts',
  'src/content/articles/index.ts',
  'src/lib/content/validateContent.ts',
];

for (const rel of filesToCompile) {
  const srcPath = path.join(webRoot, rel);
  const outPath = path.join(tmpDir, rel.replace(/\.ts$/, '.mjs'));
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  const source = fs.readFileSync(srcPath, 'utf8');
  const compiled = ts.transpileModule(source, {
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.ESNext,
      moduleResolution: ts.ModuleResolutionKind.Bundler,
      isolatedModules: true,
    },
  });
  // Rewrite relative extensionless imports to .mjs (and ./articles directory import to ./articles/index.mjs)
  const rewritten = compiled.outputText.replace(
    /from\s+['"](\.[^'"]+)['"]/g,
    (_, spec) => {
      const resolved = path.resolve(path.dirname(srcPath), spec);
      if (fs.existsSync(resolved) && fs.statSync(resolved).isDirectory()) {
        return `from '${spec}/index.mjs'`;
      }
      return `from '${spec.endsWith('.mjs') ? spec : `${spec}.mjs`}'`;
    },
  );
  fs.writeFileSync(outPath, rewritten, 'utf8');
}

try {
  const mod = await import(
    pathToFileURL(path.join(tmpDir, 'src/lib/content/validateContent.mjs')).href
  );
  const result = mod.validateContentCatalog();
  console.log('Content Catalog Validation Stats:', JSON.stringify(result.stats));

  if (!result.valid) {
    console.error('CONTENT VALIDATION FAILED:');
    for (const err of result.errors) {
      console.error(' -', err);
    }
    process.exit(1);
  }

  assert.strictEqual(result.stats.parentCategories, 11);
  assert.strictEqual(result.stats.subcategories, 129);
  console.log('CONTENT VALIDATION PASSED!');
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
