import { test, expect, mockPosts } from './fixtures';
import { services } from '../src/data/services';
import { hero, problemsSolved } from '../src/data/profile';
import { homeAbout } from '../src/data/about';
import { homeCaseStudies } from '../src/data/caseStudies';

test.describe('Home page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('hero presents the positioning and a single H1', async ({ page }) => {
    const h1 = page.locator('h1');
    await expect(h1).toHaveCount(1);
    await expect(h1).toContainText(hero.title);
    await expect(h1).toContainText('Naqash Thaheem');
    await expect(h1).toContainText('Technical Project Manager');
  });

  test('hero shows real products, loaded and in view', async ({ page }) => {
    const images = page.getByTestId('hero-products').locator('img');
    await expect(images).toHaveCount(3);
    for (const img of await images.all()) {
      await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);
      await expect(img).toHaveAttribute('alt', /\w{4}/);
    }
  });

  test('primary CTAs lead to case studies and contact', async ({ page }) => {
    await page.getByRole('link', { name: 'Explore projects' }).first().click();
    await expect(page).toHaveURL(/\/case-studies$/);
    await expect(page.locator('h1')).toHaveText('Case studies');

    await page.goto('/');
    await page.getByRole('link', { name: 'Discuss a project' }).first().click();
    await expect(page).toHaveURL(/\/contact$/);
  });

  test('featured expertise lists every service and links to its page', async ({ page }) => {
    const cards = page.getByTestId('service-card');
    await expect(cards).toHaveCount(services.length);
    for (const service of services) {
      await expect(page.locator(`a[data-testid="service-card"][href="/services/${service.slug}"]`)).toContainText(service.name);
    }
    await cards.filter({ hasText: 'SEO & Organic Growth' }).click();
    await expect(page).toHaveURL(/\/services\/seo-organic-growth$/);
  });

  test('shows the featured case studies', async ({ page }) => {
    const cards = page.getByTestId('case-study-card');
    await expect(cards).toHaveCount(homeCaseStudies.length);
    expect(homeCaseStudies.map((c) => c.name)).toEqual(
      expect.arrayContaining(['CloudPOS4U', 'Villas Olimpia', 'Recruitment ONE']),
    );
    await cards.filter({ hasText: 'Villas Olimpia' }).click();
    await expect(page.locator('h1')).toHaveText('Villas Olimpia');
  });

  test('a visitor finds their problem first, and one tap opens the service that answers it', async ({ page }) => {
    const cards = page.getByTestId('problem-card');
    await expect(cards).toHaveCount(problemsSolved.length);
    for (const problem of problemsSolved) expect(services.map((s) => s.slug)).toContain(problem.service);
    // Problem, offer, proof, person: in this order
    const tops = await Promise.all(['Sound familiar?', 'What I can do for you', 'Work you can look at', homeAbout.title].map((name) => page.getByRole('heading', { level: 2, name }).evaluate((h) => h.getBoundingClientRect().top)));
    expect(tops).toEqual([...tops].sort((x, y) => x - y));
    await cards.filter({ hasText: 'WhatsApp messages' }).click();
    await expect(page).toHaveURL(/\/services\/ai-agents-chatbots$/);
  });

  test('the project steps say what the client gets, and the last band opens WhatsApp', async ({ page }) => {
    const section = page.locator('section', { has: page.getByRole('heading', { name: 'How a project runs' }) });
    await expect(section.getByText('You get:')).toHaveCount(3);
    await expect(page.locator('section[aria-labelledby="cta-heading"]').getByRole('link', { name: /Ask on WhatsApp/ })).toHaveAttribute('href', /^https:\/\/wa\.me\/971543868100/);
  });

  test('FAQ answers expand on click', async ({ page }) => {
    const question = page.getByText('What does a Technical Project Manager do?');
    const answer = page.getByText(/connects business goals with technical delivery/);
    await expect(answer).toBeHidden();
    await question.click();
    await expect(answer).toBeVisible();
  });

  test('latest insights render posts from the API', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'From the blog' })).toBeVisible();
    for (const post of mockPosts) {
      await expect(page.getByText(post.title).first()).toBeVisible();
    }
  });

  test('does not publish unverified performance numbers', async ({ page }) => {
    const text = await page.locator('main').innerText();
    expect(text).not.toMatch(/100\+\s*Projects/i);
    expect(text).not.toMatch(/50\+\s*AI Workflows/i);
  });
});
