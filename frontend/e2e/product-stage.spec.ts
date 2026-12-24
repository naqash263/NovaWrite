// The 3D product stage is an extra on top of the hero pictures: it must load late, work with a
// mouse and links, and stay away where it would only cost the visitor.
import type { Page } from '@playwright/test';
import { test, expect } from './fixtures';

test.use({ launchOptions: { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] } });

/** The test browser draws in software, which the page normally refuses. Make it look like a real chip. */
const pretendGraphicsChip = (page: Page) =>
  page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext as (this: HTMLCanvasElement, type: string, options?: object) => unknown;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, options?: object) {
      return getContext.call(this, type, options && { ...options, failIfMajorPerformanceCaveat: false });
    } as typeof HTMLCanvasElement.prototype.getContext;
    const getParameter = WebGL2RenderingContext.prototype.getParameter;
    WebGL2RenderingContext.prototype.getParameter = function (name: number) {
      return name === 0x9246 ? 'Test GPU' : getParameter.call(this, name);
    };
  });

const sceneRequests = (page: Page) => {
  const urls: string[] = [];
  page.on('request', (r) => /\/scene-three-[^/]+\.js/.test(r.url()) && urls.push(r.url()));
  return urls;
};

test('stage loads after the visitor moves and follows the product links', async ({ page }) => {
  test.slow();
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await pretendGraphicsChip(page);
  const requests = sceneRequests(page);
  await page.goto('/');
  await expect(page.getByTestId('hero-products').locator('img')).toHaveCount(3);
  expect(requests).toEqual([]);

  await page.mouse.move(300, 300);
  await page.mouse.move(320, 320);
  const stage = page.getByTestId('product-stage');
  await expect(stage).toHaveAttribute('data-scene', 'on', { timeout: 40_000 });
  expect(requests).toHaveLength(1);

  await stage.getByRole('button', { name: 'Pause the product tour' }).click();
  await expect(stage.getByRole('button', { name: 'Play the product tour' })).toBeVisible();
  await page.getByRole('link', { name: /^SocialAI Prompter\s*Mac and web/ }).hover();
  const caption = stage.getByRole('link', { name: 'SocialAI Prompter' });
  await expect(caption).toHaveAttribute('href', '/case-studies/socialai-prompter-teleprompter');

  // Leaving the page takes the scene down cleanly
  await caption.click();
  await expect(page).toHaveURL(/socialai-prompter-teleprompter$/);
  expect(errors).toEqual([]);
});

test('stage is not downloaded without a graphics chip', async ({ page }) => {
  const requests = sceneRequests(page);
  await page.goto('/');
  await page.mouse.move(300, 300);
  await page.mouse.move(320, 320);
  await page.waitForTimeout(1500);
  expect(requests).toEqual([]);
  await expect(page.getByTestId('product-stage')).toHaveAttribute('data-scene', 'off');
});

test('stage respects reduced motion', async ({ page }) => {
  await pretendGraphicsChip(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const requests = sceneRequests(page);
  await page.goto('/');
  await page.mouse.move(300, 300);
  await page.mouse.move(320, 320);
  await page.waitForTimeout(1500);
  expect(requests).toEqual([]);
});

test('hero link strip works with a keyboard', async ({ page }) => {
  await page.goto('/');
  const link = page.getByRole('link', { name: /^Zakifi\s*Android$/ });
  await link.focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/zakifi-muslim-family-budget-app$/);
});

test('contact scene answers the form', async ({ page }) => {
  test.slow();
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await pretendGraphicsChip(page);
  await page.route((url) => url.pathname === '/api/contact', (route) => route.fulfill({ status: 201, json: { success: true } }));
  await page.goto('/contact');
  await page.mouse.move(300, 300);
  await page.mouse.move(320, 320);
  await expect(page.getByTestId('contact-stage')).toHaveAttribute('data-scene', 'on', { timeout: 40_000 });
  for (const need of ['Website', 'Mobile app', 'AI or automation', 'SEO or marketing', 'Something else']) await page.getByText(need, { exact: true }).last().click();
  await page.getByLabel('Tell me in a few lines').fill('Please automate our invoices.');
  await page.getByLabel('Name', { exact: true }).fill('Sara');
  await page.getByLabel('Email', { exact: true }).fill('sara@example.com');
  await page.getByRole('button', { name: 'Send message' }).click();
  await expect(page.getByRole('heading', { name: 'Your message has arrived' })).toBeVisible();
  await page.waitForTimeout(1500);
  expect(errors).toEqual([]);
});
