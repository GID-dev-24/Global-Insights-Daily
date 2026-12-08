import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const validatorPath = path.resolve(import.meta.dirname, '..', 'tests', 'validate-content.mjs');
if (fs.existsSync(validatorPath)) {
  await import(pathToFileURL(validatorPath).href);
}
