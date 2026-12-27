import { test, expect } from './fixtures';

const when = '2026-12-20T08:00:00Z';
const post = { id: 7, title: 'Power BI Gateway: When You Need It', slug: 'gateway', excerpt: 'Short.', content: '<h2>Setup</h2><p>Text</p>', featured_image: null, thumbnail: '/api/thumbs/post/7-0123456789.webp', published_at: when, updated_at: when, category: { id: 1, name: 'Data' }, user: { name: 'Naqash Thaheem' }, tags: [] };
const issue = { id: 9, title: 'Webhook answers late', slug: 'webhook-answers-late', summary: 'Answer first.', description: 'x', description_html: '<p>x</p>', status: 'resolved', priority: 'medium', upvotes_count: 0, comments_count: 0, views_count: 1, is_pinned: false, labels: ['webhook'], thumbnail: '/api/thumbs/case/9-0123456789.webp', created_at: when, updated_at: when, user: { id: 1, name: 'Naqash Thaheem' }, category: { id: 10, name: 'Automation', color: '#78658b' } };

test.beforeEach(async ({ page }) => {
  await page.route('**/api/thumbs/**', (r) => r.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="675"/>' }));
});

test('@mobile an article shows its own picture in the list, on its page and in link previews', async ({ page }) => {
  await page.route('**/api/posts?**', (r) => r.fulfill({ json: { data: [post], current_page: 1, last_page: 1, per_page: 9, total: 1 } }));
  await page.route('**/api/posts/gateway', (r) => r.fulfill({ json: post }));
  await page.goto('/blog');
  const card = page.locator('article', { hasText: 'Power BI Gateway' }).locator('img');
  await expect(card).toHaveAttribute('src', /\/api\/thumbs\/post\/7-0123456789\.webp$/);
  await expect(card).toHaveAttribute('srcset', /7-0123456789-s\.webp 640w/);
  await page.goto('/blog/gateway');
  // Beside the title stands the drawing without words
  await expect(page.locator('article header img')).toHaveAttribute('src', /7-0123456789-art\.webp$/);
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /^https?:\/\/.*7-0123456789\.webp$/);
});

test('a picture that cannot be loaded gives way to the general one', async ({ page }) => {
  await page.route('**/api/thumbs/**', (r) => r.fulfill({ status: 404 }));
  await page.route('**/api/posts?**', (r) => r.fulfill({ json: { data: [post], current_page: 1, last_page: 1, per_page: 9, total: 1 } }));
  await page.goto('/blog');
  await expect(page.locator('article', { hasText: 'Power BI Gateway' }).locator('img')).toHaveAttribute('src', /\/images\/art\//);
});

test('@mobile a community case shows its own picture in the list and on its page', async ({ page }) => {
  await page.route('**/api/issues?**', (r) => r.fulfill({ json: { success: true, data: [issue], pagination: { current_page: 1, last_page: 1, per_page: 15, total: 1 } } }));
  await page.route('**/api/issues/webhook-answers-late', (r) => r.fulfill({ json: { success: true, data: issue, related_issues: null } }));
  await page.goto('/community/issues');
  await expect(page.locator('article', { hasText: issue.title }).locator('img')).toHaveAttribute('src', /9-0123456789-s\.webp$/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  await page.goto('/community/issues/webhook-answers-late');
  await expect(page.locator('img[src$="9-0123456789-art.webp"]')).toBeVisible();
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /9-0123456789\.webp$/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});
