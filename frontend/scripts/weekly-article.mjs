// Turns a draft into the two files the weekly article needs:
//   node scripts/weekly-article.mjs DRAFT_DIR PREVIEW.html
// DRAFT_DIR holds article.html (the text) and meta.json (title, slug, excerpt, meta_description, meta_keywords, category).
// Writes backend/database/plans/blog-DATE.json and a preview page in the design of the site. Run `npm run build` first.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const [draft, preview] = process.argv.slice(2);
if (!draft || !preview) throw new Error('usage: node scripts/weekly-article.mjs DRAFT_DIR PREVIEW.html');
const root = fileURLToPath(new URL('../', import.meta.url));
const meta = JSON.parse(readFileSync(path.join(draft, 'meta.json'), 'utf8'));
const content = readFileSync(path.join(draft, 'article.html'), 'utf8').trim().replace(/>\s*\n\s*</g, '><');
const fields = ['title', 'slug', 'excerpt', 'content', 'meta_description', 'meta_keywords', 'category'];
const article = Object.fromEntries(fields.map((key) => [key, key === 'content' ? content : meta[key]]));
const missing = fields.filter((key) => !article[key]);
if (missing.length) throw new Error(`missing: ${missing.join(', ')}`);

// The day in Dubai, where the owner reads it
const day = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Dubai' });
const plan = path.join(root, `../backend/database/plans/blog-${day}.json`);
writeFileSync(plan, `${JSON.stringify(article, null, 1)}\n`);

const escape = (text) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;');
const styles = path.join(root, 'dist/assets/css');
const css = readFileSync(path.join(styles, readdirSync(styles).find((name) => /^index-.*\.css$/.test(name))), 'utf8')
  .replace(/url\((\/assets\/[^)]+-latin-wght[^)]+)\)/g, (_, file) => `url(data:font/woff2;base64,${readFileSync(path.join(root, 'dist', file)).toString('base64')})`);
// The same two changes that the site makes when it shows an article
const shown = content
  .replaceAll('href="/', 'href="https://naqashthaheem.com/')
  .replace(/<h2>The short answer<\/h2>(?:<(p|ul|ol)>.*?<\/\1>)+/s, (part) => `<div class="answer">${part}</div>`)
  .replace(/<table>.*?<\/table>/gs, (part) => `<div class="overflow-x-auto">${part}</div>`);
writeFileSync(preview, `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Preview: ${escape(article.title)}</title><style>${css}</style>
<style>body{background:#fff}main{max-width:46rem;margin:auto;padding:24px 18px 80px}.note{background:#fff3d9;border-radius:12px;padding:12px 16px;margin-bottom:28px}</style></head><body><main>
<p class="note">Preview. This article is not live. Search result text: ${escape(article.meta_description)}</p>
<h1 style="font-size:2.4rem;line-height:1.1;font-weight:600;color:#10272c;margin-bottom:14px">${escape(article.title)}</h1><p style="font-size:1.15rem;color:#475569;margin-bottom:28px">${escape(article.excerpt)}</p>
<div class="article-body prose prose-lg max-w-none">${shown}</div></main></body></html>`);
console.log(`plan: ${path.relative(process.cwd(), plan)}\npreview: ${preview}`);
