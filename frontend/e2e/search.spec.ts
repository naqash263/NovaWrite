import { test, expect } from './fixtures';
import type { Page } from '@playwright/test';

const content = [
  { type: 'blog', title: 'Webhooks: receive every message once', description: 'Why they repeat.', url: '/blog/2026/12/01/webhooks', date: '2026-12-01', solved: null },
  { type: 'community', title: 'n8n webhook node fails', description: 'A case.', url: '/community/issues/n8n-webhook', date: '2026-12-02', solved: true },
];
async function mockSearch(page: Page, data: unknown = content, status = 200) {
  const asked: URL[] = [];
  await page.route((u) => u.pathname === '/api/search', (route) => {
    asked.push(new URL(route.request().url()));
    return route.fulfill({ status, json: { data } });
  });
  return asked;
}

test('the menu search suggests tools, services and articles while typing', async ({ page }) => {
  const asked = await mockSearch(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Search the site' }).click();
  const field = page.getByRole('combobox', { name: 'Search the site' });
  await expect(field).toBeFocused();
  await field.pressSequentially('gratuity', { delay: 20 });
  const list = page.getByRole('listbox', { name: 'Suggestions' });
  await expect(list.getByRole('option').first()).toContainText('Gratuity');
  await expect(list.getByRole('option', { name: /Webhooks: receive/ })).toBeVisible();
  // One question to the server for the finished word, not one per letter
  expect(asked.length).toBeLessThanOrEqual(2);
  expect(asked.at(-1)?.searchParams.get('suggest')).toBe('1');

  await field.press('ArrowDown');
  await expect(list.getByRole('option').first()).toHaveAttribute('aria-selected', 'true');
  await field.press('Enter');
  await expect(page).toHaveURL(/uae-gratuity-calculator$/);
  await expect(list).toHaveCount(0);
});

test('Escape closes the list first, then the search', async ({ page }) => {
  await mockSearch(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Search the site' }).click();
  const field = page.getByRole('combobox', { name: 'Search the site' });
  await field.fill('chatbot');
  await expect(page.getByRole('option').first()).toBeVisible();
  await field.press('Escape');
  await expect(page.getByRole('option')).toHaveCount(0);
  await field.press('Escape');
  await expect(field).toHaveCount(0);
});

test('common words find the right page', async ({ page }) => {
  await mockSearch(page, []);
  for (const [query, first] of [['cv', 'CV Builder'], ['resume', 'CV Builder'], ['pdf merge', 'PDF Merger'], ['whatsapp', /WhatsApp|Agents/], ['chatbots', /Agents/], ['bmi', 'BMI Calculator'], ['contact', 'Contact'], ['seo', /SEO/]] as const) {
    await page.goto(`/search?q=${encodeURIComponent(query)}`);
    await expect(page.locator('main ul li a').first(), query).toContainText(first);
  }
});

test('the results page groups, filters and follows the address @mobile', async ({ page }) => {
  await mockSearch(page);
  await page.goto('/search?q=webhook');
  await expect(page.getByRole('status')).toContainText('results for “webhook”');
  await page.getByRole('button', { name: /^Articles/ }).click();
  await expect(page.locator('main ul li a')).toHaveCount(1);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, follow');
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);

  await page.getByRole('searchbox').fill('currency');
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await expect(page).toHaveURL(/q=currency/);
  await expect(page.locator('main ul li a').first()).toContainText('Currency Converter');
  await page.goBack();
  await expect(page.getByRole('searchbox')).toHaveValue('webhook');
});

test('tools are still found when the server does not answer', async ({ page }) => {
  await mockSearch(page, null, 500);
  await page.goto('/search?q=json');
  await expect(page.locator('main ul li a').first()).toContainText('JSON');
  await expect(page.getByRole('alert')).toContainText('could not be searched');
});

test('suggestions work in the phone menu @mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await mockSearch(page);
  await page.goto('/');
  await page.getByRole('button', { name: /menu/i }).first().click();
  await page.getByRole('combobox', { name: 'Search the site' }).fill('password');
  await page.getByRole('option', { name: /Password Generator/ }).click();
  await expect(page).toHaveURL(/password-generator$/);
});
