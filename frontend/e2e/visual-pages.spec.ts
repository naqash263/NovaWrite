import fs from 'node:fs';
import path from 'node:path';
import { test, expect } from './fixtures';
import { services } from '../src/data/services';
import { caseStudies } from '../src/data/caseStudies';

// Pages that used to be mostly text now lead with pictures; long lists stay in the page, folded.

test('every picture a page can ask for exists and is small', () => {
  const dir = path.resolve(process.cwd(), 'public/images/art');
  const names = [...services.map((s) => `service-${s.slug}`), 'tools-utility', 'tools-conversion', 'tools-ai', 'tools-career', 'community', 'workflows', 'method'];
  for (const [folder, limit] of [[dir, 40_000], [path.join(dir, '720'), 20_000]] as const) {
    for (const name of names) expect(fs.statSync(path.join(folder, `${name}.webp`)).size, name).toBeLessThan(limit);
    expect(fs.readdirSync(folder).filter((file) => file.endsWith('.webp'))).toHaveLength(names.length);
  }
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

test('list pages arrive with their title and picture, before any script', () => {
  for (const [page, title] of [['workflows', 'Automation Workflows'], ['projects', 'My Projects'], ['services', 'Services: build it, grow it, run it'], ['community/issues', 'IT Community Forum']]) {
    const file = path.resolve(process.cwd(), `dist/prerender/${page}.html`);
    test.skip(!fs.existsSync(file), 'run `npm run build` first (dist/prerender missing)');
    const html = fs.readFileSync(file, 'utf8');
    const first = html.slice(html.indexOf('data-first-view>'), html.indexOf('</header></div>'));
    expect(first, page).toContain(title);
    expect(first, page).toContain('/images/art/720/');
    const attribute = (name: string, text: string) => text.match(new RegExp(`${name}="([^"]*)"`, 'i'))?.[1];
    const preload = html.match(/<link rel="preload" as="image"[^>]*>/)![0];
    expect(attribute('imagesrcset', preload), page).toBe(attribute('srcset', first));
    expect(attribute('imagesizes', preload), page).toBe(attribute('sizes', first));
    expect(html.match(/<h1/g), page).toHaveLength(1);
  }
});

test('the ready-made top stays on screen until the page itself is drawn', async ({ page }) => {
  const file = path.resolve(process.cwd(), 'dist/prerender/workflows.html');
  test.skip(!fs.existsSync(file), 'run `npm run build` first (dist/prerender missing)');
  const [script] = fs.readFileSync(file, 'utf8').match(/\/assets\/js\/Workflows-[^"]+/)!;
  await page.route((u) => u.pathname === '/workflows', (r) => r.fulfill({ contentType: 'text/html', body: fs.readFileSync(file, 'utf8') }));
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route(`**${script}`, async (r) => {
    await held;
    await r.continue();
  });
  await page.addInitScript(() => {
    const seen = { shown: false, lost: false };
    Object.assign(window, { seen });
    const check = () => {
      const visible = (document.querySelector('h1')?.getBoundingClientRect().height ?? 0) > 0;
      if (visible) seen.shown = true;
      else if (seen.shown) seen.lost = true;
      requestAnimationFrame(check);
    };
    requestAnimationFrame(check);
  });
  await page.goto('/workflows', { waitUntil: 'commit' });
  await expect(page.getByRole('heading', { level: 1, name: 'Automation Workflows' })).toBeVisible();
  await page.waitForTimeout(500);
  await expect(page.locator('[data-prerender]')).toBeAttached();
  release();
  await expect(page.getByPlaceholder('Search workflows...')).toBeVisible();
  await expect(page.locator('[data-prerender]')).toHaveCount(0);
  expect(await page.evaluate(() => (window as unknown as { seen: object }).seen)).toEqual({ shown: true, lost: false });
});

test('community topics, search and paging change the list, and the list loads once', async ({ page }) => {
  const asked: string[] = [];
  await page.route((u) => u.pathname === '/api/issue-categories', (r) => r.fulfill({ json: { success: true, data: [{ id: 10, name: 'Automation', color: '#000', issues_count: 4 }] } }));
  await page.route((u) => u.pathname === '/api/issues', (r) => {
    const query = new URL(r.request().url()).searchParams;
    asked.push([query.get('category_id'), query.get('search'), query.get('page')].join('|'));
    const title = query.get('category_id') ? 'Only automation' : query.get('search') ? 'Found it' : `Everything page ${query.get('page')}`;
    return r.fulfill({ json: { success: true, data: [{ id: 1, title, slug: 'a', status: 'resolved', is_pinned: false, upvotes_count: 0, comments_count: 0, created_at: '2026-12-01T00:00:00Z', category: { id: 10, name: 'Automation' } }], pagination: { current_page: Number(query.get('page')), last_page: 2, per_page: 15, total: 16 } } });
  });
  const title = (name: string) => page.getByRole('heading', { level: 3, name });
  await page.goto('/community/issues');
  await expect(title('Everything page 1')).toBeVisible();
  await page.waitForTimeout(600);
  expect(asked).toEqual(['||1']);

  await page.getByRole('link', { name: 'Next page' }).click();
  await expect(title('Everything page 2')).toBeVisible();
  await page.getByRole('navigation', { name: 'Browse by topic' }).getByRole('link', { name: /Automation/ }).click();
  await expect(title('Only automation')).toBeVisible();
  expect(asked.at(-1)).toBe('10||1');
  await page.goBack();
  await expect(title('Everything page 2')).toBeVisible();

  await page.getByPlaceholder('Search issues...').pressSequentially('webhook', { delay: 30 });
  await expect(title('Found it')).toBeVisible();
  expect(asked.at(-1)).toBe('|webhook|1');
  expect(asked.filter((a) => a.includes('|w'))).toHaveLength(1);
  await expect(page).toHaveURL(/search=webhook/);
});

test('a merged community case opens the case that replaced it', async ({ page }) => {
  await page.route('**/api/**', (route) => route.fulfill({ json: { success: true, data: [] } }));
  await page.route('**/api/issues/old-case', (route) => route.fulfill({ json: { success: true, data: { id: 1, title: 'Old case', slug: 'old-case' }, merged_target: { id: 2, slug: 'best-case' } } }));
  await page.route('**/api/issues/best-case', (route) => route.fulfill({ json: { success: true, merged_target: null, data: { id: 2, title: 'Best case', slug: 'best-case', description: 'Text', status: 'resolved', priority: 'low', labels: [], created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z', views_count: 1, upvotes_count: 0, comments_count: 0 } } }));
  await page.goto('/community/issues/old-case');
  await expect(page).toHaveURL(/\/community\/issues\/best-case$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Best case' })).toBeVisible();
});

test('a case shows its corrected answer with code, and an answer taken back shows a note and no index', async ({ page }) => {
  const base = { status: 'resolved', priority: 'low', labels: [], description: 'It fails', created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z', views_count: 1, upvotes_count: 0, comments_count: 0 };
  await page.route('**/api/**', (route) => route.fulfill({ json: { success: true, data: [] } }));
  await page.route('**/api/issues/corrected', (route) => route.fulfill({ json: { success: true, under_review: false, data: { ...base, id: 1, title: 'Corrected case', slug: 'corrected', resolution_notes: 'x', resolution_html: '<h3>Fix</h3><p>Use this:</p><pre><code>docker login\ndocker pull image</code></pre>' } } }));
  await page.route('**/api/issues/taken-back', (route) => route.fulfill({ json: { success: true, under_review: true, data: { ...base, id: 2, title: 'Old case', slug: 'taken-back', status: 'closed', resolution_notes: null } } }));
  await page.goto('/community/issues/corrected');
  await expect(page.locator('pre code')).toContainText('docker login');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /^index/);
  await page.goto('/community/issues/taken-back');
  await expect(page.getByText('was taken back')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Solution' })).toHaveCount(0);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, follow');
});
