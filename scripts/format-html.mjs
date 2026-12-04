import fs from 'node:fs';
import path from 'node:path';

const APP_OUT_DIR = path.join(process.cwd(), '.next', 'server', 'app');

const STRUCTURAL_TAGS = new Set([
  'html',
  'head',
  'meta',
  'link',
  'title',
  'base',
  'body',
  'header',
  'main',
  'footer',
  'nav',
  'section',
  'article',
  'aside',
  'div',
  'ul',
  'ol',
  'li',
  'dl',
  'dt',
  'dd',
  'figure',
  'figcaption',
  'form',
  'fieldset',
  'table',
  'thead',
  'tbody',
  'tfoot',
  'tr',
  'th',
  'td',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'p',
  'blockquote',
  'hr',
  'script',
  'noscript',
  'style',
]);

const VOID_TAGS = new Set([
  'area',
  'base',
  'br',
  'col',
  'embed',
  'hr',
  'img',
  'input',
  'link',
  'meta',
  'param',
  'source',
  'track',
  'wbr',
]);

const RAW_TEXT_TAGS = new Set(['script', 'style', 'pre', 'textarea', 'code']);

function collectHtmlFiles(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectHtmlFiles(full, out);
    } else if (entry.isFile() && entry.name.endsWith('.html')) {
      out.push(full);
    }
  }
  return out;
}

const UNSPLIT_CLOSING_TAGS = new Set(['html', 'head', 'body', 'script', 'style']);

/**
 * Structures minified Next.js SSR HTML cleanly across lines by placing line breaks
 * and indentation strictly inside safe HTML tag boundaries (before `>` / `/>`),
 * keeping the parsed DOM tree identical for React hydration and preserving
 * literal `</head>`, `</body>`, `</html>`, and `</script>` markers for Next.js runtime.
 */
export function formatHtmlDocument(html) {
  const chunks = [];
  let i = 0;
  let depth = 0;
  let rawTag = null;

  const indentStr = (d) => '  '.repeat(Math.max(0, d));

  while (i < html.length) {
    if (rawTag) {
      const closeRe = new RegExp(`</${rawTag}>`, 'i');
      const rest = html.slice(i);
      const match = closeRe.exec(rest);
      if (!match) {
        chunks.push(rest);
        break;
      }
      const endIdx = i + match.index;
      chunks.push(html.slice(i, endIdx));
      if (STRUCTURAL_TAGS.has(rawTag)) {
        depth = Math.max(0, depth - 1);
      }
      chunks.push(match[0]);
      i = endIdx + match[0].length;
      rawTag = null;
      continue;
    }

    const lt = html.indexOf('<', i);
    if (lt === -1) {
      chunks.push(html.slice(i));
      break;
    }

    if (lt > i) {
      chunks.push(html.slice(i, lt));
      i = lt;
    }

    // Comment <!-- ... --> or <!DOCTYPE ...>
    if (html.startsWith('<!--', i)) {
      const endComment = html.indexOf('-->', i + 4);
      const end = endComment === -1 ? html.length : endComment + 3;
      chunks.push(html.slice(i, end));
      i = end;
      continue;
    }

    if (html.startsWith('<!', i)) {
      const endDecl = html.indexOf('>', i + 2);
      const end = endDecl === -1 ? html.length : endDecl + 1;
      chunks.push(html.slice(i, end), '\n');
      i = end;
      continue;
    }

    // Parse full tag skipping quoted attribute values
    let j = i + 1;
    let quote = null;
    while (j < html.length) {
      const ch = html[j];
      if (quote) {
        if (ch === quote) quote = null;
      } else if (ch === '"' || ch === "'") {
        quote = ch;
      } else if (ch === '>') {
        j += 1;
        break;
      }
      j += 1;
    }

    const tag = html.slice(i, j);
    const isClosing = tag.startsWith('</');
    const nameMatch = /^<\/?\s*([a-zA-Z0-9-]+)/.exec(tag);
    const tagName = nameMatch ? nameMatch[1].toLowerCase() : '';
    const isSelfClosing = !isClosing && (tag.endsWith('/>') || VOID_TAGS.has(tagName));
    const isStructural = STRUCTURAL_TAGS.has(tagName);
    const nextIsTag = html[j] === '<' && !html.startsWith('<!--', j);

    if (isClosing) {
      if (isStructural) {
        depth = Math.max(0, depth - 1);
      }
      if (isStructural && nextIsTag && !UNSPLIT_CLOSING_TAGS.has(tagName)) {
        const inner = tag.slice(0, -1);
        chunks.push(inner, '\n', indentStr(depth), '>');
      } else {
        chunks.push(tag);
      }
    } else {
      if (isStructural && !isSelfClosing) {
        depth += 1;
      }
      if (!isSelfClosing && RAW_TEXT_TAGS.has(tagName)) {
        chunks.push(tag);
        rawTag = tagName;
      } else if (isStructural && nextIsTag) {
        if (tag.endsWith('/>')) {
          const inner = tag.slice(0, -2);
          chunks.push(inner, '\n', indentStr(depth), '/>');
        } else {
          const inner = tag.slice(0, -1);
          chunks.push(inner, '\n', indentStr(depth), '>');
        }
      } else {
        chunks.push(tag);
      }
    }

    i = j;
  }

  return chunks.join('');
}

if (
  import.meta.url === `file:///${process.argv[1].replace(/\\/g, '/')}` ||
  process.argv[1]?.endsWith('format-html.mjs')
) {
  const files = collectHtmlFiles(APP_OUT_DIR);
  for (const file of files) {
    const raw = fs.readFileSync(file, 'utf8');
    if (raw.startsWith('<!DOCTYPE html>\n')) continue;
    const formatted = formatHtmlDocument(raw);
    fs.writeFileSync(file, formatted, 'utf8');
  }
  console.log(`Formatted ${files.length} HTML files cleanly.`);
}
