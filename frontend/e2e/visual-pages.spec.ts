import fs from 'node:fs';
import path from 'node:path';
import { test, expect } from './fixtures';
import { services } from '../src/data/services';
import { caseStudies } from '../src/data/caseStudies';

// Pages that used to be mostly text now lead with pictures; long lists stay in the page, folded.

test('every picture a page can ask for exists and is small', () => {
  const dir = path.resolve(process.cwd(), 'public/images/art');
  const names = [...services.map((s) => `service-${s.slug}`), 'tools-utility', 'tools-conversion', 'tools-ai', 'tools-career', 'community', 'workflows', 'method'];
  for (const name of names) expect(fs.statSync(path.join(dir, `${name}.webp`)).size, name).toBeLessThan(90_000);
  expect(fs.readdirSync(dir)).toHaveLength(names.length);
});

test('service lists fold their long tail but keep it in the page', async ({ page }) => {
  const list = services.find((s) => s.slug === 'seo-organic-growth')!.sections.find((s) => (s.list?.length ?? 0) > 8)!.list!;
  await page.goto('/services/seo-organic-growth');
  const last = page.getByText(list.at(-1)!, { exact: true }).first();
  await expect(last).toBeAttached();
  await expect(last).toBeHidden();
  await page.getByText(`Show ${list.length - 6} more`).first().click();
  await expect(last).toBeVisible();
});

test('projects show all the work with pictures and can be narrowed', async ({ page }) => {
  await page.goto('/projects');
  const cards = page.getByTestId('case-study-card');
  await expect(cards).toHaveCount(caseStudies.length);
  await page.getByRole('button', { name: 'Apps', exact: true }).click();
  await expect(cards).toHaveCount(caseStudies.filter((c) => c.services.includes('app-development')).length);
  await expect(page.getByRole('button', { name: 'Apps', exact: true })).toHaveAttribute('aria-pressed', 'true');
});

test('a workflow is drawn from its tools, with readable names', async ({ page }) => {
  const workflow = {
    id: 1, title: 'Email to CRM', slug: 'email-to-crm', summary: 'Saves new enquiries.', description: 'x', difficulty: 'intermediate', estimated_time: '20 minutes setup; seconds per run', published_at: '2026-01-02T00:00:00Z',
    tools: ['"n8n"', '"Gmail/Email"', '@n8n/n8n-nodes-langchain.lmChatOpenAi', 'n8n-nodes-base.stickyNote', 'HubSpot CRM'], benefits: ['b'], tags: ['t'], files: [{ id: 3, file: { name: 'f.json' } }], category: { id: 1, name: 'Sales' },
  };
  await page.route((u) => u.pathname === '/api/workflows', (r) => r.fulfill({ json: { data: [workflow] } }));
  await page.goto('/workflows');
  const card = page.getByRole('article').filter({ hasText: 'Email to CRM' });
  await expect(card.getByRole('list', { name: 'Main tools' })).toContainText('Gmail/Email');
  await expect(card).toContainText('Chat Open Ai');
  await expect(card).not.toContainText('ticky');
  await expect(card.getByRole('link', { name: 'Email to CRM', exact: true })).toHaveAttribute('href', '/workflows/2026/01/02/email-to-crm');
  await expect(card.getByRole('button', { name: /Download/ })).toBeVisible();
});

test('community filters open on a phone and topics link to their cases', async ({ page, isMobile }) => {
  await page.route((u) => u.pathname === '/api/issue-categories', (r) => r.fulfill({ json: { success: true, data: [{ id: 10, name: 'Automation', color: '#000', issues_count: 4 }, { id: 9, name: 'Other', color: '#000', issues_count: 0 }] } }));
  await page.goto('/community/issues');
  await expect(page.getByRole('heading', { level: 1, name: 'IT Community Forum' })).toBeVisible();
  const topics = page.getByRole('navigation', { name: 'Browse by topic' });
  await expect(topics.getByRole('link')).toHaveCount(1);
  await expect(topics.getByRole('link')).toHaveAttribute('href', '/community/issues?category_id=10');
  if (isMobile) {
    await expect(page.locator('#issue-filters')).toBeHidden();
    await page.getByRole('button', { name: 'Filter and sort' }).click();
  }
  await expect(page.locator('#issue-filters')).toBeVisible();
});
