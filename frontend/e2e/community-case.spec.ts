import { readFileSync } from 'node:fs';
import { test, expect } from './fixtures';

const base = {
  id: 9, title: 'Webhook answers late', slug: 'webhook-answers-late', status: 'resolved', priority: 'medium', upvotes_count: 0, comments_count: 0, views_count: 1,
  is_pinned: false, labels: ['webhook'], created_at: '2026-12-24T08:00:00Z', updated_at: '2026-12-24T08:00:00Z', user: { id: 1, name: 'Naqash Thaheem' }, category: { id: 10, name: 'Automation', color: '#78658b' },
};

test('a researched case shows the answer first, its sources and how it was made', async ({ page }) => {
  const issue = {
    ...base, summary: 'Answer the webhook first, then do the slow work.', description: '<p>raw</p>', description_html: '<p>The call waits too long.</p>',
    resolution_notes: 'raw', resolution_html: '<h3>Answer first</h3><p>Send 200 at once <a href="#source-1">[1]</a>.</p><pre><code>' + 'x'.repeat(400) + '</code></pre>',
    sources: [{ title: 'Webhook guide', publisher: 'Example Docs', url: 'https://docs.example.com/webhooks' }],
  };
  await page.route('**/api/issues/webhook-answers-late', (r) => r.fulfill({ json: { success: true, data: issue, related_issues: null } }));
  await page.goto('/community/issues/webhook-answers-late');
  await expect(page.getByRole('heading', { level: 1, name: 'Webhook answers late' })).toBeVisible();
  await expect(page.getByText('Answer the webhook first, then do the slow work.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Answer first' })).toBeVisible();
  await expect(page.getByRole('link', { name: '[1]' })).toHaveAttribute('href', '#source-1');
  await expect(page.locator('#source-1').getByRole('link')).toHaveAttribute('href', 'https://docs.example.com/webhooks');
  await expect(page.getByText(/written with the help of AI/)).toBeVisible();
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', issue.summary);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test('text typed by a visitor never runs as code', async ({ page }) => {
  const issue = { ...base, status: 'open', description: 'Help <img src=x onerror="window.hacked=1">', has_guest_email: true, user: null, guest_name: 'Guest' };
  await page.route('**/api/issues/webhook-answers-late', (r) => r.fulfill({ json: { success: true, data: issue, related_issues: null } }));
  await page.goto('/community/issues/webhook-answers-late');
  await expect(page.getByText('Help <img src=x', { exact: false }).first()).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { hacked?: number }).hacked)).toBeUndefined();
});

test('diagrams of a case fit the page and keep one number per step @mobile', async ({ page }) => {
  const plan = JSON.parse(readFileSync(new URL('../../backend/database/plans/case-visuals-1.json', import.meta.url), 'utf8')).correct[0] as { answer: string };
  const steps = '<figure class="guide not-prose"><figcaption>Steps</figcaption><ol class="steps" role="list"><li><b>One</b> first</li><li><b>Two</b> second</li></ol></figure>';
  const issue = { ...base, summary: 'Short.', description: 'x', description_html: '<p>x</p>', resolution_notes: 'raw', resolution_html: plan.answer + steps, sources: [{ title: 'Guide', publisher: 'Docs', url: 'https://docs.example.com/' }] };
  await page.route('**/api/issues/webhook-answers-late', (r) => r.fulfill({ json: { success: true, data: issue, related_issues: null } }));
  await page.goto('/community/issues/webhook-answers-late');
  await expect(page.locator('.guide')).toHaveCount(3);
  for (const list of await page.locator('.guide ol').all()) {
    await expect(list).toHaveCSS('list-style-type', 'none');
    await expect(list).toHaveCSS('padding-left', '0px');
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  expect(await page.evaluate(() => [...document.querySelectorAll('.guide li')].filter((el) => el.scrollWidth > el.clientWidth + 1).length)).toBe(0);
});
