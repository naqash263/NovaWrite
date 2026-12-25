import { test, expect } from './fixtures';
import { readFileSync } from 'node:fs';

const text = '<p>Words to read. </p>'.repeat(40);
const post = {
  id: 7,
  title: 'Weekly reports without spreadsheets',
  slug: 'weekly-reports',
  excerpt: 'How to stop copying numbers by hand.',
  content: `<article><p>Start.</p><h2>Table of Contents</h2><ul><li><a href="#why">Why it matters</a></li></ul><h2 id="why">Why it matters</h2>${text}<h2>Choose a tool</h2>${text}<h3>Free tools</h3>${text}<h2>Choose a tool</h2><table><tr><th>${'A wide column '.repeat(6)}</th><td>${'value '.repeat(30)}</td></tr></table>${text}<p><a href="#why">Back to the reasons</a></p></article>`,
  featured_image: '/images/art/method.webp',
  published_at: '2025-12-20T10:00:00Z',
  updated_at: '2026-01-05T10:00:00Z',
  category: { id: 1, name: 'Guides' },
  user: { name: 'Naqash Thaheem' },
  tags: [{ id: 1, name: 'Reports', color: '#123456' }],
  files: [],
};
const other = { ...post, id: 8, slug: 'other-article', title: 'Another article', featured_image: null };

test.beforeEach(async ({ page }) => {
  await page.route('**/api/posts/weekly-reports', (r) => r.fulfill({ json: post }));
  await page.route('**/api/posts?*', (r) => r.fulfill({ json: { data: [post, other], total: 2 } }));
});

test('the article lists its parts once, keeps its own addresses and marks the part being read', async ({ page }) => {
  await page.goto('/blog/2025/12/20/weekly-reports');
  await expect(page.locator('h1')).toHaveText(post.title);
  const contents = page.getByRole('navigation', { name: 'In this article', exact: true });
  await expect(contents.getByRole('link')).toHaveText(['Why it matters', 'Choose a tool', 'Choose a tool']);
  await expect(page.locator('.article-body')).not.toContainText('Table of Contents');
  await expect(page.locator('.article-body h2')).toHaveCount(3);
  expect(await page.locator('.article-body h2').evaluateAll((all) => all.map((h) => h.id))).toEqual(['why', 'choose-a-tool', 'choose-a-tool-2']);

  // The related articles arrive after the text; the marker must still work then
  await expect(page.getByRole('link', { name: 'Another article' })).toBeVisible();
  await contents.getByRole('link').nth(1).click();
  await expect(contents.locator('[aria-current="true"]')).toHaveText('Choose a tool');
  await expect(page.locator('#choose-a-tool')).toBeInViewport();
  await page.locator('.article-body').getByRole('link', { name: 'Back to the reasons' }).click();
  await expect(contents.locator('[aria-current="true"]')).toHaveText('Why it matters');
});

test('the picture opens in full size and closes again', async ({ page }) => {
  await page.goto('/blog/2025/12/20/weekly-reports');
  const dialog = page.getByRole('dialog', { name: post.title });
  await page.getByRole('button', { name: 'Show the picture in full size' }).click();
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Close' }).click();
  await expect(dialog).toBeHidden();
});

test('a failed request offers a new try and does not hide the article from search engines', async ({ page }) => {
  await page.route('**/api/posts/weekly-reports', (r) => r.fulfill({ status: 500, json: {} }));
  await page.goto('/blog/2025/12/20/weekly-reports');
  await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible();
  await expect(page.locator('meta[name="robots"][content*="noindex"]')).toHaveCount(0);
});

test('a wide table stays inside the screen on phones @mobile', async ({ page }) => {
  await page.goto('/blog/2025/12/20/weekly-reports');
  await expect(page.getByRole('region', { name: 'Table' })).toBeAttached();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
});

test('an article that was joined with another one opens the one that replaced it', async ({ page }) => {
  await page.route('**/api/posts/old-reports', (r) => r.fulfill({ status: 404, json: { message: 'Post not found', redirect_to: 'weekly-reports' } }));
  await page.goto('/blog/2025/11/01/old-reports');
  await expect(page.locator('h1')).toHaveText(post.title);
  await expect(page).toHaveURL(/\/blog\/weekly-reports$/);
});

test('the short answer and the diagrams of the reviewed articles fit phones @mobile', async ({ page }) => {
  const plan = JSON.parse(readFileSync(new URL('../../backend/database/plans/articles-2027-visuals.json', import.meta.url), 'utf8')).posts as { new: { content: string } }[];
  const content = plan.map((row) => row.new.content.replace(/<h2>The short answer<\/h2>/, '')).join('');
  await page.route('**/api/posts/weekly-reports', (r) => r.fulfill({ json: { ...post, content: `<h2>The short answer</h2><p>Yes.</p><p>Always.</p><h2>Why</h2>${content}` } }));
  await page.goto('/blog/2025/12/20/weekly-reports');
  await expect(page.locator('.answer > p')).toHaveCount(2);
  await expect(page.locator('.guide')).toHaveCount(plan.reduce((sum, row) => sum + row.new.content.split('class="guide').length - 1, 0));
  // Steps carry their own numbers, so the list must not add a second one
  await expect(page.locator('.guide ol').first()).toHaveCSS('list-style-type', 'none');
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBe(0);
  expect(await page.evaluate(() => [...document.querySelectorAll('.guide li')].filter((el) => el.scrollWidth > el.clientWidth + 1).map((el) => el.textContent))).toEqual([]);
});
