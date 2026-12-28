import fs from 'node:fs';
import { test, expect } from './fixtures';
import { aboutWork, skillService } from '../src/data/about';
import { caseStudies } from '../src/data/caseStudies';
import { profile, skillGroups } from '../src/data/profile';
import { services } from '../src/data/services';

test('every project, picture and service on the About page exists', () => {
  for (const work of aboutWork) {
    const study = caseStudies.find((c) => c.slug === work.caseStudy);
    expect(study, work.caseStudy).toBeTruthy();
    expect(fs.existsSync(`public${study!.cover}`), study!.cover).toBe(true);
  }
  for (const [group, slug] of Object.entries(skillService)) {
    expect(skillGroups.map((g) => g.title)).toContain(group);
    expect(services.map((s) => s.slug)).toContain(slug);
  }
});

test('@mobile the About page leads to a contact, a project and a skill', async ({ page }) => {
  await page.goto('/about');
  const top = page.getByRole('banner').filter({ has: page.locator('h1') }).or(page.locator('header:has(h1)')).first();
  await expect(top.getByRole('link', { name: 'Discuss a project' })).toHaveAttribute('href', '/contact');
  await expect(top.getByRole('link', { name: /Ask on WhatsApp/ })).toHaveAttribute('href', /^https:\/\/wa\.me\/971543868100\?text=/);
  await expect(page.getByTestId('about-work')).toHaveCount(aboutWork.length);

  // One group of skills is open at a time, and the others stay in the page
  await expect(page.getByText('Lessons Learned', { exact: true })).toBeVisible();
  const n8n = page.locator('details').getByText('n8n', { exact: true });
  await expect(n8n).toBeHidden();
  await page.locator('summary', { hasText: 'AI & Automation' }).click();
  await expect(n8n).toBeVisible();
  await expect(page.getByText('Lessons Learned', { exact: true })).toBeHidden();

  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  await page.getByTestId('about-work').first().click();
  await expect(page).toHaveURL(new RegExp(`/case-studies/${aboutWork[0].caseStudy}$`));
});

test('@mobile my photo is on the home page and the About page, and search engines get it', async ({ page }) => {
  for (const path of ['/', '/about']) {
    await page.goto(path);
    const photo = page.getByRole('img', { name: profile.name, exact: true });
    await photo.scrollIntoViewIfNeeded();
    await expect.poll(() => photo.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth)).toBeGreaterThan(0);
    // The original is 400 pixels wide: shown larger than 200, it gets soft on phones and good screens
    expect((await photo.boundingBox())!.width).toBeLessThanOrEqual(200);
    expect(await page.locator('script[type="application/ld+json"]').allTextContents().then((all) => all.join())).toContain(profile.photo);
  }
});
