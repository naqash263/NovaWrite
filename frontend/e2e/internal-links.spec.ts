import fs from 'node:fs';
import path from 'node:path';
import { test, expect } from './fixtures';
import { allTools, toolPath } from '../src/data/tools';
import { careerTools } from '../src/data/careerTools';
import { services } from '../src/data/services';
import { caseStudies } from '../src/data/caseStudies';
import { caseStudyTools, popularTools, relatedCaseStudies, serviceTools, toolGroups, toolHubLinks } from '../src/data/siteLinks';

const known = new Set([
  '/resources',
  '/resources/utility-tools',
  '/resources/conversion-tools',
  '/resources/ai-tools',
  ...allTools.map(toolPath),
  ...careerTools.map((c) => `/resources/${c.slug}`),
]);

test.describe('Internal links', () => {
  test('shared links point to real tools and cover every service and case study', () => {
    const links = [...toolGroups.flatMap((g) => g.links), ...toolHubLinks, ...popularTools, ...Object.values(serviceTools).flat()];
    expect(links.filter((l) => !known.has(l.to))).toEqual([]);
    expect(services.filter((s) => !serviceTools[s.slug]?.length).map((s) => s.slug)).toEqual([]);
    for (const study of caseStudies) {
      const related = relatedCaseStudies(study);
      expect(related).toHaveLength(3);
      expect(related).not.toContain(study);
      expect(caseStudyTools(study).length).toBeGreaterThanOrEqual(3);
    }
  });

  test('every prerendered page can be reached from the home page in three clicks', () => {
    const dir = path.resolve(process.cwd(), 'dist/prerender');
    test.skip(!fs.existsSync(dir), 'run `npm run build` first (dist/prerender missing)');
    const pages = new Map<string, string[]>();
    for (const file of fs.readdirSync(dir, { recursive: true }) as string[]) {
      if (!file.endsWith('.html')) continue;
      const route = file === 'index.html' ? '/' : `/${file.slice(0, -5).split(path.sep).join('/')}`;
      const html = fs.readFileSync(path.join(dir, file), 'utf8');
      pages.set(route, [...html.matchAll(/<a[^>]+href="(\/[^"#?]*)"/g)].map((m) => m[1]));
    }
    const depth = new Map([['/', 0]]);
    const queue = ['/'];
    for (let route = queue.shift(); route; route = queue.shift()) {
      for (const link of pages.get(route) ?? []) {
        if (depth.has(link)) continue;
        depth.set(link, depth.get(route)! + 1);
        queue.push(link);
      }
    }
    expect([...pages.keys()].filter((route) => (depth.get(route) ?? 99) > 3)).toEqual([]);
  });

  test('Free Tools menu lists every group and opens a tool', async ({ page }) => {
    await page.goto('/');
    const primary = page.getByRole('navigation', { name: 'Primary' });
    await primary.getByRole('button', { name: 'Free Tools' }).click();
    const menu = page.locator('#tools-menu');
    for (const link of toolGroups.flatMap((g) => g.links)) {
      await expect(menu.getByRole('link', { name: link.label, exact: true })).toHaveAttribute('href', link.to);
    }
    await menu.getByRole('link', { name: 'Gratuity Calculator' }).click();
    await expect(page).toHaveURL(/uae-gratuity-calculator$/);
    await expect(menu).toBeHidden();
  });

  test('header fits at the smallest desktop width', async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.goto('/');
    await expect(page.getByRole('navigation', { name: 'Primary' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(1024);
    const header = page.locator('header').first();
    await header.getByRole('button', { name: 'Free Tools' }).click();
    const box = (await page.locator('#tools-menu').boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(1024);
  });

  test('mobile menu links to the free tools @mobile', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await page.getByRole('button', { name: 'Open menu' }).click();
    await page.getByRole('navigation', { name: 'Mobile' }).getByRole('link', { name: 'All free tools' }).click();
    await expect(page).toHaveURL(/\/resources$/);
  });

  test('home, service and case study pages link to tools and related work', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('region', { name: 'Tools you can use right now' }).getByRole('link', { name: 'CV Builder' })).toBeVisible();
    await page.goto('/services/ai-automation');
    await expect(page.getByRole('main').getByRole('link', { name: 'cURL to n8n Converter' })).toBeVisible();
    await page.goto(`/case-studies/${caseStudies[0].slug}`);
    await expect(page.getByRole('heading', { name: 'Similar projects' })).toBeVisible();
  });
});

test.describe('Case study images', () => {
  for (const study of caseStudies.filter((c) => c.images)) {
    test(`${study.name} shows its product screens`, async ({ page }) => {
      for (const file of [study.cover!, ...study.images!.map((i) => i.src)]) {
        expect(fs.existsSync(path.resolve(process.cwd(), `public${file}`)), file).toBe(true);
      }
      await page.goto(`/case-studies/${study.slug}`);
      const images = page.getByTestId('case-study-images').locator('img');
      await expect(images).toHaveCount(study.images!.length);
      for (const [i, image] of study.images!.entries()) {
        const img = images.nth(i);
        await expect(img).toHaveAttribute('alt', image.alt);
        await img.scrollIntoViewIfNeeded();
        await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBe(image.width);
        expect(await img.evaluate((el: HTMLImageElement) => el.naturalHeight)).toBe(image.height);
      }
    });
  }
});
