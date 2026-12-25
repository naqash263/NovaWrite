// Two diagrams in articles have a 3D version. It is an extra: the flat diagram stays the content,
// phones load nothing until the reader asks, and the words must match the article's numbers.
import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { levelOn, starText, stock, stockText } from '../src/components/site/stage/guide-data';
import { test, expect } from './fixtures';

test.use({ launchOptions: { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] } });

const plan = JSON.parse(readFileSync(new URL('../../backend/database/plans/articles-2027-3d.json', import.meta.url), 'utf8')).posts as { id: number; new: { content: string } }[];
const open = async (page: Page, id: number) => {
  const scenes: string[] = [];
  const errors: string[] = [];
  page.on('request', (r) => /\/scene-(guide|three)-[^/]+\.js/.test(r.url()) && scenes.push(r.url()));
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route('**/api/posts?*', (r) => r.fulfill({ json: { data: [] } }));
  await page.route('**/api/posts/guide', (r) =>
    r.fulfill({ json: { id, title: 'Guide', slug: 'guide', content: plan.find((row) => row.id === id)!.new.content, published_at: '2025-11-26T10:00:00Z', updated_at: '2026-12-25T10:00:00Z', category: { id: 1, name: 'Guides' }, user: { name: 'Naqash Thaheem' } } }),
  );
  await page.goto('/blog/guide');
  return { figure: page.locator('figure[data-scene]'), scenes, errors };
};

test('the words of the stock scene follow the numbers of the article', () => {
  expect(levelOn(0)).toBe(stock.full);
  expect(levelOn(stock.wait)).toBe(stock.orderAt);
  // The last day before the delivery still has the reserve and one more day of sales
  expect(levelOn(stock.cycle - 1) - stock.perDay).toBe(stock.reserve);
  expect(stockText(10)).toContain('reorder point');
  expect(stockText(19)).toContain('1 day.');
  expect(starText(-1)).toContain('440');
  expect(starText(0)).toContain('3 of 6 orders stay. Total sales: 300');
});

test('a reader opens the star schema in 3D, filters it and goes back @mobile', async ({ page }) => {
  test.slow();
  const { figure, scenes, errors } = await open(page, 187);
  const button = figure.getByRole('button', { name: 'Show in 3D' });
  await button.scrollIntoViewIfNeeded();
  await page.waitForTimeout(1200);
  expect(scenes).toEqual([]);
  await button.click();
  await expect(figure).toHaveClass(/in-3d/, { timeout: 40_000 });
  await figure.getByRole('button', { name: 'Customer: Omar' }).click();
  await expect(figure.locator('.scene-says')).toHaveText(starText(1));
  // Screen readers keep the flat diagram
  await expect(figure.getByRole('list').first()).toContainText('one row per order line');
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBe(0);
  await figure.getByRole('button', { name: 'Show the flat diagram' }).click();
  await expect(figure.locator('canvas')).toHaveCount(0);
  await expect(button).toBeVisible();
  expect(errors).toEqual([]);
});

test('the stock scene answers the day slider, also with the keyboard', async ({ page }) => {
  test.slow();
  const { figure, errors } = await open(page, 163);
  await figure.getByRole('button', { name: 'Show in 3D' }).click();
  await expect(figure).toHaveClass(/in-3d/, { timeout: 40_000 });
  const days = figure.getByRole('slider', { name: /Move through the days/ });
  await days.fill('9');
  await days.press('ArrowRight');
  await expect(figure.locator('.scene-says')).toHaveText(stockText(10));
  expect(errors).toEqual([]);
});

test('without WebGL the flat diagram stays and nothing is offered', async ({ page }) => {
  await page.addInitScript(() => Reflect.deleteProperty(window, 'WebGL2RenderingContext'));
  const { figure } = await open(page, 187);
  await expect(figure.getByRole('list')).toBeVisible();
  await expect(figure.getByRole('button')).toHaveCount(0);
});

test('on a computer with a graphics chip 3D opens before the diagram comes into view', async ({ page }) => {
  test.slow();
  // The test browser draws in software; make it look like a real chip
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext as (this: HTMLCanvasElement, type: string, options?: object) => unknown;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, options?: object) {
      return getContext.call(this, type, options && { ...options, failIfMajorPerformanceCaveat: false });
    } as typeof HTMLCanvasElement.prototype.getContext;
    const getParameter = WebGL2RenderingContext.prototype.getParameter;
    WebGL2RenderingContext.prototype.getParameter = function (name: number) {
      return name === 0x9246 ? 'Test GPU' : getParameter.call(this, name);
    };
  });
  const { figure, scenes, errors } = await open(page, 163);
  await expect(figure).toBeAttached();
  await page.mouse.move(300, 300);
  await page.waitForTimeout(1000);
  expect(scenes).toEqual([]);
  // Stop where the diagram is still below the screen
  await figure.evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - window.innerHeight - 400));
  await expect(figure).toHaveClass(/in-3d/, { timeout: 40_000 });
  expect(errors).toEqual([]);
});
