// Turns Lucide icons (ISC licence, node_modules/lucide-react) into the PNG masks that the server uses to draw
// thumbnails: node scripts/thumb-icons.mjs. The names are those in backend/app/Support/Thumbnail.php.
import { readFileSync, mkdirSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { chromium } from '@playwright/test';
import * as lucide from 'lucide-react';

const php = readFileSync(new URL('../../backend/app/Support/Thumbnail.php', import.meta.url), 'utf8');
const names = [...new Set([...php.slice(php.indexOf('ICONS = ['), php.indexOf('];', php.indexOf('ICONS = ['))).matchAll(/'([a-z0-9-]+)' =>/g)].map((m) => m[1]))];
const out = new URL('../../backend/resources/icons/', import.meta.url);
mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 256, height: 256 } });
for (const name of names) {
  const icon = lucide[name.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join('')];
  if (!icon) throw new Error(`no icon ${name}`);
  await page.setContent(`<style>body{margin:0;background:transparent}</style>${renderToStaticMarkup(createElement(icon, { size: 256, color: '#000', strokeWidth: 1.9 }))}`);
  await page.screenshot({ path: new URL(`${name}.png`, out).pathname, omitBackground: true });
}
await browser.close();
console.log(`${names.length} icons`);
