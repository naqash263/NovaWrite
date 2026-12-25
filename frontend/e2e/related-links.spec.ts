import fs from 'node:fs';
import { test, expect } from './fixtures';
import { allTools, toolPath } from '../src/data/tools';
import { services } from '../src/data/services';
import { caseStudies } from '../src/data/caseStudies';

const data = JSON.parse(fs.readFileSync('../backend/resources/related-links.json', 'utf8'));
const link = (to: string, label: string) => ({ to, label });
const related = {
  heading: 'Similar cases',
  same: [link('/community/issues/other', 'Another webhook case')],
  other: [link('/workflows/2025/11/01/flow', 'A workflow')],
  newer: link('/community/issues/newer', 'The newer case'),
  older: null,
  service: { ...link('/services/ai-automation', 'AI & Automation'), text: 'Workflows that run.' },
  case_study: link('/case-studies/smart-tuition', 'Smart Tuition'),
  tools: [link('/resources/utility-tools/json-formatter', 'JSON Formatter')],
};

test('every link the backend can offer leads to a real page', () => {
  const known = new Set([...allTools.map(toolPath), ...services.map((s) => `/services/${s.slug}`), ...caseStudies.map((c) => `/case-studies/${c.slug}`)]);
  const rules = [...data.rules, data.default];
  const offered = rules.flatMap((r) => [data.services[r.service].to, r.case_study.to, ...r.tools.map((t: { to: string }) => t.to)]);
  expect(offered.filter((to: string) => !known.has(to))).toEqual([]);
  expect(Object.keys(data.services).sort()).toEqual(services.map((s) => s.slug).sort());
  expect(services.filter((s) => data.services[s.slug].label !== s.name)).toEqual([]);
});

test('a case links to similar cases, a service, a case study and tools', async ({ page }) => {
  await page.route('**/api/related/community/late', (r) => r.fulfill({ json: related }));
  await page.route('**/api/issues/late', (r) => r.fulfill({ json: { success: true, data: { id: 3, title: 'Late webhook', slug: 'late', description: 'Slow', status: 'open', priority: 'high', created_at: '2026-12-01T10:00:00Z', updated_at: '2026-12-01T10:00:00Z', upvotes_count: 0, comments_count: 0, views_count: 1 } } }));
  await page.goto('/community/issues/late');
  const links = page.getByRole('navigation', { name: 'Related pages' }).getByRole('link');
  await expect(links).toHaveCount(6);
  expect(await links.evaluateAll((all) => all.map((a) => a.getAttribute('href')))).toEqual([related.same[0].to, related.other[0].to, related.case_study.to, related.service.to, related.tools[0].to, related.newer.to]);
});

test('page numbers of the blog are links, and page 2 opens by its address', async ({ page }) => {
  const asked: string[] = [];
  await page.route('**/api/posts?*', (r) => {
    const n = new URL(r.request().url()).searchParams.get('page');
    if (n) asked.push(n); // the "Recent posts" box asks without a page
    return r.fulfill({ json: { data: [{ id: Number(n) || 9, title: `Article on page ${n}`, slug: `a-${n}`, excerpt: 'x', published_at: '2025-12-01T10:00:00Z', category: { id: 1, name: 'AI' }, user: { name: 'N' } }], last_page: 3, total: 27, per_page: 9 } });
  });
  await page.goto('/blog?page=2');
  await expect(page.getByRole('heading', { name: 'Article on page 2' })).toBeVisible();
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/blog\?page=2$/);
  await expect(page).toHaveTitle(/Page 2$/);
  expect(asked.filter((n) => n !== '2')).toEqual([]);
  await expect(page.getByRole('link', { name: 'Page 1', exact: true })).toHaveAttribute('href', '/blog');
  await page.getByRole('link', { name: 'Page 3', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Article on page 3' })).toBeVisible();
  await expect(page).toHaveURL(/page=3/);
  // Another search starts at its first page
  await page.getByPlaceholder('Search posts...').fill('power');
  await expect(page.getByRole('heading', { name: 'Article on page 1' })).toBeVisible();
  await expect(page).not.toHaveURL(/page=/);
});

test('page numbers of the community are links @mobile', async ({ page }) => {
  await page.route('**/api/issues?*', (r) => r.fulfill({ json: { success: true, data: [], pagination: { current_page: 2, last_page: 37, per_page: 15, total: 553 } } }));
  await page.goto('/community/issues?page=2');
  await expect(page.getByRole('link', { name: 'Page 37', exact: true })).toHaveAttribute('href', '/community/issues?page=37');
  await expect(page.getByRole('link', { name: 'Previous page' })).toHaveAttribute('href', '/community/issues');
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
});
