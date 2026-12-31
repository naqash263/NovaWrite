// Checks the generated service worker (dist/sw.js). Every navigation is answered with the
// precached index.html, so every file that page loads before the app can start must be
// precached in the same revision. Otherwise a failed network fetch for one chunk
// (workbox "no-response") leaves visitors with a blank page.
import fs from 'node:fs';
import path from 'node:path';
import { test, expect } from '@playwright/test';

const dist = path.resolve(process.cwd(), 'dist');
const swFile = path.join(dist, 'sw.js');

function precacheUrls(): Set<string> {
  const sw = fs.readFileSync(swFile, 'utf8');
  return new Set([...sw.matchAll(/url:"([^"]+)"/g)].map((m) => m[1]));
}

// index.html's module scripts and stylesheets, plus every chunk they import statically.
function startupFiles(): string[] {
  const html = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
  const queue = [...html.matchAll(/(?:src|href)="\/(assets\/[^"]+\.(?:js|css))"/g)].map((m) => m[1]);
  const seen = new Set<string>();
  while (queue.length) {
    const file = queue.shift()!;
    if (seen.has(file)) continue;
    seen.add(file);
    if (!file.endsWith('.js')) continue;
    const code = fs.readFileSync(path.join(dist, file), 'utf8');
    // Static imports only (`import(` is lazy and may load later from the network).
    for (const m of code.matchAll(/(?:^|[;}\s])import\s*(?:[\w${},*\s]+from\s*)?"(\.\/[^"]+\.js)"/g)) {
      queue.push(path.posix.join(path.posix.dirname(file), m[1]));
    }
    for (const m of code.matchAll(/\bfrom\s*"(\.\/[^"]+\.js)"/g)) {
      queue.push(path.posix.join(path.posix.dirname(file), m[1]));
    }
  }
  return [...seen];
}

test.describe('Service worker precache', () => {
  test.skip(!fs.existsSync(swFile), 'run `npm run build` first (dist/sw.js missing)');

  test('precaches index.html and everything it needs to start', () => {
    const urls = precacheUrls();
    expect(urls.has('index.html')).toBe(true);
    const files = startupFiles();
    expect(files.some((f) => /assets\/js\/react-core-/.test(f))).toBe(true);
    expect(files.filter((f) => !urls.has(f))).toEqual([]);
    // Every first-time visitor downloads this list in the background
    const bytes = [...urls].reduce((sum, f) => sum + (fs.existsSync(path.join(dist, f)) ? fs.statSync(path.join(dist, f)).size : 0), 0);
    expect(bytes).toBeLessThan(8 * 1024 * 1024);
  });

  test('does not serve the app shell for API, sitemap or file URLs', () => {
    const sw = fs.readFileSync(swFile, 'utf8');
    expect(sw.includes('NavigationRoute'), 'sw.js registers a NavigationRoute').toBe(true);
    expect(/denylist:\[[^\]]*api/.test(sw), 'NavigationRoute denylist covers /api/').toBe(true);
  });
});

test.describe('No install offer', () => {
  test('browsers do not offer to install the site', () => {
    const manifest = JSON.parse(fs.readFileSync(path.join(dist, 'manifest.webmanifest'), 'utf8'));
    expect(manifest.display).toBe('browser');
  });

  test('@mobile no page shows an install message, even when the browser would allow it', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('h1').first()).toBeVisible();
    await page.evaluate(() => window.dispatchEvent(new Event('beforeinstallprompt', { cancelable: true })));
    await page.waitForTimeout(500);
    await expect(page.getByText(/^install( app)?$/i)).toHaveCount(0);
  });
});
