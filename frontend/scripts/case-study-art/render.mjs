// Draws the pictures for case studies without public screenshots:
//   node scripts/case-study-art/render.mjs [name…]
// Output: public/images/case-studies/art-<name>.webp (1200x675). Run it again after editing scenes.js.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const three = path.join(root, 'node_modules/three');
const page = `<!doctype html><style>body{margin:0}canvas{display:block}</style><body><script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"}}</script><script type="module">import * as art from '/scenes.js';window.art=art</script>`;
const server = http.createServer((req, res) => {
  const url = req.url.split('?')[0];
  if (url === '/') return res.setHeader('content-type', 'text/html').end(page);
  const file = url === '/scenes.js' ? path.join(here, 'scenes.js') : path.join(three, path.normalize(url.replace('/three/', '/')));
  if (!fs.existsSync(file)) return res.writeHead(404).end();
  res.setHeader('content-type', 'text/javascript').end(fs.readFileSync(file));
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const tab = await browser.newPage();
  tab.on('pageerror', (error) => console.error(error.message));
  await tab.goto(`http://127.0.0.1:${server.address().port}/`);
  await tab.waitForFunction(() => window.art);
  const names = process.argv.length > 2 ? process.argv.slice(2) : await tab.evaluate(() => Object.keys(window.art.scenes));
  for (const name of names) {
    // Drawn at double size and scaled down, for smooth edges
    const data = await tab.evaluate((n) => {
      window.art.draw(n, 2400, 1350);
      const out = document.createElement('canvas');
      out.width = 1200;
      out.height = 675;
      const c = out.getContext('2d');
      c.imageSmoothingQuality = 'high';
      c.drawImage(document.querySelector('canvas'), 0, 0, 1200, 675);
      return out.toDataURL('image/webp', 0.82);
    }, name);
    const file = path.join(root, `public/images/case-studies/art-${name}.webp`);
    fs.writeFileSync(file, Buffer.from(data.split(',')[1], 'base64'));
    console.log(`${path.relative(root, file)} ${Math.round(fs.statSync(file).size / 1024)} KB`);
  }
} finally {
  await browser.close();
  server.close();
}
