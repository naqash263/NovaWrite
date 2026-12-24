// Blog posts, workflows and projects: the address search engines are given must be the one in the
// sitemap (UTC dates) for every reader, with one set of structured data for the page.
import { test, expect } from './fixtures';

test.use({ timezoneId: 'America/Los_Angeles' });

const published_at = '2025-12-20T01:04:40.000000Z'; // still 19 December in Los Angeles
const common = { id: 5, title: 'Weekly report', summary: 'Weekly numbers by email.', description: '<p>Collects <b>data</b>.</p>', is_published: true, published_at, created_at: published_at, updated_at: published_at };

const pages = [
  { url: '/blog/2025/12/20/weekly-report', api: '**/api/posts/weekly-report', type: 'BlogPosting', record: { ...common, slug: 'weekly-report', content: '<p>Text</p>', meta_description: 'x'.repeat(200), category: { id: 1, name: 'Guides' }, user: { name: 'Naqash Thaheem' } }, description: `${'x'.repeat(157)}...`, title: 'Weekly report | Naqash Thaheem' },
  { url: '/workflows/2025/12/20/weekly-report', api: '**/api/workflows/weekly-report', type: 'TechArticle', record: { ...common, slug: 'weekly-report', seo_title: 'Weekly report with Google Ads,', tools: [], benefits: [], files: [] }, description: 'Weekly numbers by email.', title: 'Weekly report with Google Ads' },
  { url: '/projects/weekly-report', api: '**/api/projects/weekly-report', type: 'CreativeWork', record: { ...common, slug: 'weekly-report', status: 'completed', summary: '' }, description: 'Collects data .', title: 'Weekly report | Project by Naqash Thaheem' },
];

for (const p of pages) {
  test(`${p.type} page metadata`, async ({ page }) => {
    await page.route(p.api, (route) => route.fulfill({ json: p.record }));
    await page.goto(p.url);
    await expect(page.getByRole('heading', { level: 1, name: common.title })).toBeVisible();
    await expect(page).toHaveTitle(p.title);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', new RegExp(`${p.url}$`));
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', p.description);
    const types = await page.locator('script[type="application/ld+json"]').evaluateAll((els) => els.map((el) => JSON.parse(el.textContent!)['@type']));
    expect(types).toEqual([p.type, 'BreadcrumbList']);
  });
}
