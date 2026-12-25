// An animated diagram is an extra: the flat one stays the content, and motion never starts against the reader's wish.
import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { test, expect } from './fixtures';

const content = JSON.parse(readFileSync(new URL('../../backend/database/plans/articles-2027-clip.json', import.meta.url), 'utf8')).posts[0].new.content as string;
const open = async (page: Page) => {
  const files: string[] = [];
  page.on('request', (r) => r.url().includes('/clips/') && files.push(r.url().split('/').pop()!));
  await page.route('**/api/posts?*', (r) => r.fulfill({ json: { data: [] } }));
  await page.route('**/api/posts/guide', (r) =>
    r.fulfill({ json: { id: 188, title: 'Guide', slug: 'guide', content, published_at: '2025-11-26T10:00:00Z', updated_at: '2026-12-25T10:00:00Z', category: { id: 1, name: 'Guides' }, user: { name: 'Naqash Thaheem' } } }),
  );
  await page.goto('/blog/guide');
  const figure = page.locator('figure[data-clip]');
  await expect(figure.locator('video')).toBeAttached();
  return { figure, files };
};
const playing = (page: Page) => page.locator('figure[data-clip] video').evaluate((v: HTMLVideoElement) => !v.paused && v.currentTime > 0);

test('the clip loads late, plays in view and stops when the reader says so @mobile', async ({ page, isMobile }) => {
  const { figure, files } = await open(page);
  await page.waitForTimeout(500);
  expect(files).toEqual([]);
  await figure.scrollIntoViewIfNeeded();
  await figure.locator('video').evaluate((v) => v.scrollIntoView({ block: 'center' }));
  await expect.poll(() => playing(page)).toBe(true);
  expect(new Set(files.map((f) => f.split('.')[0]))).toEqual(new Set([isMobile ? 'gateway-flow-tall' : 'gateway-flow-wide']));
  await figure.getByRole('button', { name: 'Pause the animation' }).click();
  await expect(figure.getByRole('button', { name: 'Play the animation' })).toBeVisible();
  // Coming back to it does not start it again
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(300);
  await figure.locator('video').evaluate((v) => v.scrollIntoView({ block: 'center' }));
  await page.waitForTimeout(500);
  expect(await playing(page)).toBe(false);
  // Screen readers get the flat diagram
  await expect(figure.getByRole('listitem')).toHaveCount(4);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
});

test('with reduced motion the clip waits for a press', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const { figure } = await open(page);
  await figure.locator('video').evaluate((v) => v.scrollIntoView({ block: 'center' }));
  await page.waitForTimeout(800);
  expect(await playing(page)).toBe(false);
  await figure.getByRole('button', { name: 'Play the animation' }).click();
  await expect.poll(() => playing(page)).toBe(true);
});

test('when the clip cannot load, the flat diagram is shown', async ({ page }) => {
  await page.route('**/clips/**', (r) => r.fulfill({ status: 404, body: '' }));
  const { figure } = await open(page);
  await figure.scrollIntoViewIfNeeded();
  await expect(figure.locator('video')).toHaveCount(0);
  await expect(figure.getByRole('list')).toBeInViewport();
});
