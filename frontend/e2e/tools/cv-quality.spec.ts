// CV builder: export quality, extra sections, entry order and the pre-download check.
import fs from 'node:fs';
import path from 'node:path';
import type { Page } from '@playwright/test';
import { test, expect } from '../fixtures';
import { pdfTextLines, sampleCv, seedCv, unzipEntry } from './cv-helpers';

const noTemplates = (page: Page) =>
  page.route('**/api/cv-templates', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: [] }) }));

const formats = { PDF: /^📄\s*PDF/, Word: /^📝/, TXT: /Plain Text/, HTML: /^🌐/ } as const;
const buttons = { PDF: 'Download PDF', Word: 'Download Word Document', TXT: 'Download Plain Text', HTML: 'Download HTML' } as const;

async function exportCv(page: Page, format: keyof typeof formats): Promise<Buffer> {
  await page.getByRole('button', { name: formats[format] }).click();
  const download = page.waitForEvent('download', { timeout: 20_000 });
  await page.getByRole('button', { name: buttons[format], exact: true }).click();
  return fs.readFileSync(await (await download).path());
}

const arabicCv = { ...sampleCv, fullName: 'عائشة المثال', jobTitle: 'مديرة منتجات', professionalSummary: 'مديرة منتجات بخبرة تسع سنوات في الخليج.', workExperience: [{ jobTitle: 'مديرة منتجات', company: 'شركة المثال', startDate: '2021-03', endDate: '', description: '- إدارة فريق من ثمانية أشخاص' }] };

test.describe('CV builder export quality', () => {
  test.beforeEach(async ({ page }) => {
    await noTemplates(page);
  });

  test('plain text export has the CV only: no CSS, separated contact details, bullets kept', async ({ page }) => {
    await seedCv(page, { ...sampleCv, linkedin: 'https://www.linkedin.com/in/aisha/' });
    await page.goto('/resources/cv-builder');
    const txt = (await exportCv(page, 'TXT')).toString('utf8');
    expect(txt).not.toContain('{');
    expect(txt).not.toContain('font-size');
    expect(txt).toContain('aisha@example.com | +971 50 123 4567 | Dubai, UAE | linkedin.com/in/aisha');
    expect(txt).toContain('- Led migration project 1 that cut');
    expect(txt).toContain('Mar 2021 – Present');
    expect(txt.indexOf('EXPERIENCE')).toBeLessThan(txt.indexOf('EDUCATION'));
  });

  test('Word dates align to the right margin for every page size and margin', async ({ page }) => {
    await seedCv(page);
    await page.goto('/resources/cv-builder');
    await page.getByRole('button', { name: formats.Word }).click();
    for (const margins of ['narrow', 'normal', 'wide']) {
      await page.getByLabel(/^Margins/).selectOption(margins);
      const xml = unzipEntry(await exportCv(page, 'Word'), 'word/document.xml');
      const width = Number(/<w:pgSz[^>]*w:w="(\d+)"/.exec(xml)![1]);
      const left = Number(/<w:pgMar[^>]*w:left="(\d+)"/.exec(xml)![1]);
      const tab = Number(/<w:tab [^>]*w:pos="(\d+)"/.exec(xml)![1]);
      expect(tab, margins).toBe(width - 2 * left);
    }
  });

  test('a portrait photo is cropped, not squashed, in the PDF', async ({ page }) => {
    await page.goto('/');
    // 60 × 120 photo; the PDF draws it in a square, so the embedded image must be square too.
    const photo = await page.evaluate(() => {
      const c = document.createElement('canvas');
      c.width = 60;
      c.height = 120;
      const g = c.getContext('2d')!;
      g.fillStyle = '#336699';
      g.fillRect(0, 0, 60, 120);
      return c.toDataURL('image/png');
    });
    await seedCv(page, { ...sampleCv, profilePictureUrl: photo });
    await page.goto('/resources/cv-builder');
    const pdf = (await exportCv(page, 'PDF')).toString('latin1');
    const image = /\/Subtype\s*\/Image[\s\S]{0,300}/.exec(pdf)![0];
    expect(Number(/\/Width (\d+)/.exec(image)![1])).toBe(Number(/\/Height (\d+)/.exec(image)![1]));
  });

  test('certificate links are kept in the PDF and Word files', async ({ page }) => {
    await seedCv(page, { ...sampleCv, certificates: [{ name: 'PMP', issuer: 'PMI', date: '2019', credentialId: 'X1', url: 'https://example.com/verify/x1' }] });
    await page.goto('/resources/cv-builder');
    const lines = pdfTextLines(await exportCv(page, 'PDF')).map((l) => l.text);
    expect(lines).toContain('https://example.com/verify/x1');
    expect(unzipEntry(await exportCv(page, 'Word'), 'word/document.xml')).toContain('https://example.com/verify/x1');
  });
});

test.describe('CV builder modern features', () => {
  test.beforeEach(async ({ page }) => {
    await noTemplates(page);
  });
  const next = (page: Page) => page.getByRole('button', { name: /^Next/ }).click();

  test('own sections and profile links reach the preview and every export', async ({ page }) => {
    await seedCv(page, sampleCv, 8);
    await page.goto('/resources/cv-builder');
    await page.getByRole('button', { name: '+ Volunteering' }).click();
    const preview = page.getByTestId('cv-live-preview');
    await expect(preview).not.toContainText('Volunteering'); // no empty heading
    await page.getByLabel('Section 1 text').fill('- Mentored <b>12</b> students');
    await expect(preview.getByRole('heading', { name: 'Volunteering' })).toBeVisible();
    await expect(preview).toContainText('Mentored <b>12</b> students');
    await next(page);
    // The block can be moved like any other section.
    for (let i = 0; i < 10; i++) await page.getByRole('button', { name: 'Move Additional sections up' }).click();
    await next(page);
    const pdf = pdfTextLines(await exportCv(page, 'PDF')).map((l) => l.text);
    expect(pdf.indexOf('VOLUNTEERING')).toBeGreaterThan(-1);
    expect(pdf.indexOf('VOLUNTEERING')).toBeLessThan(pdf.indexOf('PROFILE'));
    const xml = unzipEntry(await exportCv(page, 'Word'), 'word/document.xml');
    expect(xml.indexOf('VOLUNTEERING')).toBeLessThan(xml.indexOf('PROFILE'));
    expect((await exportCv(page, 'TXT')).toString('utf8')).toContain('VOLUNTEERING\n------------\n- Mentored <b>12</b> students');
    expect((await exportCv(page, 'HTML')).toString('utf8')).toContain('Mentored &lt;b&gt;12&lt;/b&gt; students');
  });

  test('jobs can be moved and sorted newest first', async ({ page }) => {
    const [a, b, c] = sampleCv.workExperience;
    await seedCv(page, { ...sampleCv, workExperience: [c, a, b] }, 3);
    await page.goto('/resources/cv-builder');
    const companies = () => page.getByLabel('Company').evaluateAll((els) => els.map((e) => (e as HTMLInputElement).value));
    await page.getByRole('button', { name: 'Move experience 1 down' }).click();
    expect(await companies()).toEqual(['Careem', 'Emirates NBD', 'Noon']);
    await expect(page.getByRole('button', { name: 'Move experience 1 up' })).toBeDisabled();
    await page.getByRole('button', { name: 'Sort newest first' }).click();
    expect(await companies()).toEqual(['Careem', 'Noon', 'Emirates NBD']);
  });

  test('the pre-download check finds real mistakes and links to the step', async ({ page }) => {
    await seedCv(page, { ...sampleCv, email: 'aisha@example', workExperience: [{ ...sampleCv.workExperience[1], startDate: '2021-02', endDate: '2018-01' }] });
    await page.goto('/resources/cv-builder');
    const check = page.getByTestId('cv-check');
    await expect(check).toContainText('2 things to fix');
    await expect(check).toContainText('"Product Manager" ends before it starts');
    await check.getByRole('listitem').filter({ hasText: 'complete email address' }).getByRole('button').click();
    await page.getByLabel('Email').fill('aisha@example.com');
    await expect(page.getByRole('heading', { name: "Let's start with your basic information" })).toBeVisible();
  });

  test('named steps show progress and jump anywhere; the example preview gives way to real details', async ({ page }) => {
    await page.goto('/resources/cv-builder');
    await expect(page.getByTestId('saved-cvs')).toHaveCount(0); // nothing to manage before starting
    await page.getByRole('button', { name: /Create Manually/ }).click();
    const preview = page.getByTestId('cv-live-preview');
    await expect(preview).toContainText('Example only');
    await expect(preview).toContainText('Sara Example');
    await page.getByLabel('Full Name').fill('Omar Khan');
    await expect(preview).toContainText('Omar Khan');
    await expect(preview).not.toContainText('Example');
    await expect(page.getByRole('status').filter({ hasText: 'Saved in this browser' })).toBeVisible();

    const steps = page.getByRole('navigation', { name: 'CV steps' });
    await steps.getByRole('button', { name: 'Step 7: References, optional' }).click();
    await expect(page.getByRole('heading', { name: 'References', exact: true })).toBeVisible();
    await expect(steps.getByRole('button', { name: 'Step 1: Contact, filled in' })).toBeVisible();
    await steps.getByRole('button', { name: 'Step 10: Download' }).click();
    // The example never reaches an export.
    expect((await exportCv(page, 'TXT')).toString('utf8')).toBe('Omar Khan\n');
  });

  test('template cards show the real design', async ({ page }) => {
    await seedCv(page, sampleCv, 9);
    await page.goto('/resources/cv-builder');
    await page.getByRole('button', { name: 'Template Gallery' }).click();
    const frames = page.locator('iframe[srcdoc]');
    await expect(frames).toHaveCount(10);
    await expect(frames.nth(1).contentFrame().locator('.cv-name')).toHaveText('Aisha Rahman');
    await expect(frames.nth(1).contentFrame().locator('.cv-name')).toHaveCSS('color', 'rgb(255, 255, 255)');
  });

  test('saves, reopens, undoes and deletes copies for different jobs', async ({ page }) => {
    await seedCv(page, sampleCv, 1);
    await page.goto('/resources/cv-builder');
    const panel = page.getByTestId('saved-cvs');
    await panel.locator('summary').click();
    await panel.getByLabel('Name for this copy').fill('Careem role');
    await panel.getByRole('button', { name: 'Save a copy' }).click();
    await page.getByLabel('Job Title', { exact: true }).fill('Programme Manager');
    await panel.getByRole('button', { name: 'Open Careem role' }).click();
    await expect(page.getByLabel('Job Title', { exact: true })).toHaveValue('Senior Product Manager');
    await panel.getByRole('button', { name: 'Undo' }).click();
    await expect(page.getByLabel('Job Title', { exact: true })).toHaveValue('Programme Manager');
    await page.reload();
    await panel.locator('summary').click();
    await panel.getByRole('button', { name: 'Delete Careem role' }).click();
    await expect(panel).toContainText('(0)');
  });

  test('every built-in template shows the full CV and the choice survives a reload', async ({ page }) => {
    await seedCv(page, { ...sampleCv, linkedin: 'linkedin.com/in/aisha' }, 9);
    await page.goto('/resources/cv-builder');
    const preview = page.locator('[data-cv-preview]').first();
    await page.getByRole('button', { name: 'Template Gallery' }).click();
    for (const name of ['Modern Accent', 'Executive Centred', 'Compact One-Page']) {
      await page.getByRole('button', { name: `Select template: ${name}` }).click();
      for (const t of ['Aisha Rahman', 'Careem', 'INSEAD', 'linkedin.com/in/aisha']) await expect(preview).toContainText(t);
      if (name !== 'Compact One-Page') await page.getByRole('button', { name: 'Change Template' }).click();
    }
    await page.waitForTimeout(1200);
    await page.reload();
    await expect(page.locator('[data-cv-preview] .cv-compact').first()).toHaveCSS('padding-top', '18px');
  });

  test('no design hides text: every word stands out from what is behind it', async ({ page }) => {
    await seedCv(page, { ...sampleCv, nationality: 'Jordanian', visaStatus: 'Residence visa', customSections: [{ title: 'Volunteering', content: 'Helped' }] }, 9);
    await page.goto('/resources/cv-builder');
    await page.getByRole('button', { name: 'Template Gallery' }).click();
    const names = await page.getByRole('button', { name: /^Select(ed)? template: / }).evaluateAll((els) => els.map((el) => el.getAttribute('aria-label')!.replace(/^Select(ed)? template: /, '')));
    expect(names).toHaveLength(10);
    for (const name of names) {
      await page.getByRole('button', { name: new RegExp(`^Select(ed)? template: ${name}$`) }).click();
      const weak = await page.locator('[data-cv-preview]').first().evaluate((root) => {
        const context = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true })!;
        const rgba = (css: string) => {
          context.clearRect(0, 0, 1, 1);
          context.fillStyle = css;
          context.fillRect(0, 0, 1, 1);
          return [...context.getImageData(0, 0, 1, 1).data];
        };
        const light = ([r, g, b]: number[]) => [r, g, b].map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4)).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
        const behind = (el: Element | null): number[] => {
          for (; el; el = el.parentElement) {
            const colour = rgba(getComputedStyle(el).backgroundColor);
            if (colour[3] === 255) return colour;
          }
          return [255, 255, 255];
        };
        return [...root.querySelectorAll('.cv-template *')]
          .filter((el) => el.tagName !== 'STYLE' && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim()))
          .filter((el) => {
            const [a, b] = [light(rgba(getComputedStyle(el).color)), light(behind(el))].sort((x, y) => y - x);
            return (a + 0.05) / (b + 0.05) < 4.5;
          })
          .map((el) => el.textContent);
      });
      expect(weak, name).toEqual([]);
      await page.getByRole('button', { name: 'Change Template' }).click();
    }
  });

  test('a replaced design opens in the closest new one; a new visitor starts on Classic ATS', async ({ page }) => {
    await page.route('**/api/cv-templates', (route) => route.fulfill({ json: { success: true, data: [{ id: 1, name: 'Jobscan Executive', html_content: '<div class="cv-template">OLD {{fullName}}</div>' }] } }));
    await seedCv(page, sampleCv, 9);
    await page.goto('/resources/cv-builder');
    await expect(page.locator('[data-cv-preview] .cv-classic').first()).toBeVisible();
    await page.evaluate(() => localStorage.setItem('cv-builder-template-id', '1'));
    await page.reload();
    const preview = page.locator('[data-cv-preview] .cv-executive').first();
    await expect(preview).toHaveCSS('font-family', /Georgia/);
    await expect(preview).not.toContainText('OLD');
  });

  test('an Arabic CV runs right to left with Arabic headings', async ({ page }) => {
    await seedCv(page, arabicCv, 9);
    await page.goto('/resources/cv-builder');
    const cv = page.locator('[data-cv-preview] .cv-template').first();
    await expect(cv).toHaveAttribute('dir', 'rtl');
    await expect(cv.getByRole('heading', { name: 'الخبرة العملية' })).toBeVisible();
    await expect(cv).toContainText('مارس 2021 – حتى الآن');
  });

  test('an Arabic CV is Arabic in Word and text too, and its PDF comes from the print window', async ({ page }) => {
    await seedCv(page, { ...arabicCv, nationality: 'أردنية' }, 10);
    await page.goto('/resources/cv-builder');
    const xml = unzipEntry(await exportCv(page, 'Word'), 'word/document.xml');
    expect(xml).toContain('الخبرة العملية');
    expect(xml).toContain('<w:bidi/>');
    expect(xml).not.toContain('EXPERIENCE');
    const txt = (await exportCv(page, 'TXT')).toString('utf8');
    expect(txt).toContain('الجنسية: أردنية');
    expect(txt).toContain('حتى الآن');

    await page.getByRole('button', { name: formats.PDF }).click();
    await expect(page.getByRole('radio', { name: /ATS text layout/ })).toBeDisabled();
    await expect(page.getByRole('radio', { name: /Template design/ })).toBeChecked();
    await expect(page.getByRole('button', { name: 'Print or save as PDF' })).toBeVisible();
  });

  test('@mobile every design is readable on a phone: no text runs out of its box', async ({ page }) => {
    for (const id of ['classic', 'modern', 'executive', 'compact', 'sidebar', 'dark-sidebar', 'timeline', 'tech', 'minimal', 'gulf']) {
      await page.addInitScript((value) => localStorage.setItem('cv-builder-template-id', value), `builtin-${id}`);
      await seedCv(page, { ...sampleCv, linkedin: 'linkedin.com/in/aisha-example', nationality: 'Jordanian', visaStatus: 'Residence visa' }, 9);
      await page.goto('/resources/cv-builder');
      const cv = page.locator(`[data-cv-preview] .cv-${id}`);
      await expect(cv).toBeVisible();
      const bad = await cv.evaluate((root) =>
        [...root.querySelectorAll('span, p, li, h3, h4')].filter((el) => {
          const range = document.createRange();
          range.selectNodeContents(el);
          const text = range.getBoundingClientRect();
          const box = (el.closest('aside, .cv-template') as Element).getBoundingClientRect();
          return text.width > 0 && (text.right > box.right + 1 || text.left < box.left - 1);
        }).map((el) => el.textContent),
      );
      expect(bad, id).toEqual([]);
      const job = await cv.locator('.experience-card').first().evaluate((el) => el.querySelector('li, p')!.getBoundingClientRect().width);
      expect(job, `${id}: room for the job text`).toBeGreaterThan(200);
    }
  });

  test('@mobile new panels fit a 390px phone', async ({ page }) => {
    await seedCv(page, { ...sampleCv, email: '', customSections: [{ title: 'Volunteering', content: 'Helped' }] }, 10);
    await page.goto('/resources/cv-builder');
    await page.getByTestId('saved-cvs').locator('summary').click();
    await page.getByRole('button', { name: 'Save a copy' }).click();
    await expect(page.getByTestId('cv-check')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  });
});

test.describe('Printing every CV template', () => {
  // Admin templates as served by /api/cv-templates on 2026-12-22 ("live") and as defined in CvTemplateSeeder.php
  // ("seeder"), plus the built-in ones.
  const adminTemplates: { id: number; name: string }[] = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'e2e/fixtures/cv-admin-templates.json'), 'utf8'));
  const cv = {
    ...sampleCv,
    linkedin: 'linkedin.com/in/aisha',
    customSections: [{ title: 'Volunteering', content: '- Mentored 12 students' }],
    references: [{ name: 'John Referee', position: 'Director', company: 'Noon', email: 'john@example.com', phone: '+971 4 000 0000' }],
  };
  const everything = [
    'Aisha Rahman', 'Senior Product Manager', 'aisha@example.com', '+971 50 123 4567', 'linkedin.com/in/aisha', '9 years of experience', 'Careem', 'Emirates NBD',
    'Mar 2021 – Present', 'migration project 12', 'MBA', 'INSEAD', 'Stakeholder management', 'Checkout Revamp', 'PMP', 'Arabic', 'Product of the Year', 'Running, chess', 'John Referee', 'Volunteering', 'Mentored 12 students',
  ];
  const templates = [...adminTemplates.map((t) => ({ id: String(t.id), name: t.name })), ...['classic', 'modern', 'executive', 'compact', 'sidebar', 'dark-sidebar', 'timeline', 'tech', 'minimal', 'gulf'].map((n) => ({ id: `builtin-${n}`, name: `built-in ${n}` }))];

  for (const template of templates) {
    test(`${template.name}: prints every section once, inside the page`, async ({ page, context }) => {
      await page.route('**/api/cv-templates', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: adminTemplates }) }));
      await context.addInitScript(() => {
        window.print = () => document.documentElement.setAttribute('data-print-opened', '1');
      });
      await seedCv(page, cv, 10, { 'cv-builder-template-id': template.id });
      await page.goto('/resources/cv-builder');
      await page.getByText('Template design (as previewed)').click();
      const popup = page.waitForEvent('popup');
      await page.getByRole('button', { name: 'Print or save as PDF' }).click();
      const doc = await popup;
      await expect(doc).toHaveTitle('Aisha_Rahman_Resume');
      const text = (await doc.locator('body').innerText()).replace(/\s+/g, ' ');
      expect(everything.filter((t) => !text.toLowerCase().includes(t.toLowerCase()))).toEqual([]);
      expect(text.split('John Referee')).toHaveLength(2);
      expect(text).not.toContain('{{');
      // Nothing may stick out of an A4 page with normal margins (210 mm - 1.5 in = 649 px).
      await doc.emulateMedia({ media: 'print' });
      await doc.setViewportSize({ width: 649, height: 900 });
      expect(await doc.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(649);
      const pdf = await doc.pdf({ preferCSSPageSize: true, printBackground: true });
      expect((pdf.toString('latin1').match(/\/Type\s*\/Page\b(?!s)/g) ?? []).length).toBeGreaterThanOrEqual(2);
      if (process.env.CV_PDF_DIR) fs.writeFileSync(path.join(process.env.CV_PDF_DIR, `${template.id}.pdf`), pdf);
    });
  }

  test('a few lines are never left alone on a last page', async ({ page, context }) => {
    await noTemplates(page);
    await context.addInitScript(() => {
      window.print = () => document.documentElement.setAttribute('data-print-opened', '1');
    });
    const pages = async (jobs: number) => {
      const job = (i: number) => ({ jobTitle: `Role ${i}`, company: 'Example', startDate: '2015-01', endDate: '2016-01', description: '- One line of work\n- Another line of work' });
      await page.evaluate((d) => localStorage.setItem('cv-builder-data', JSON.stringify(d)), { ...cv, references: [], workExperience: Array.from({ length: jobs }, (_, i) => job(i)) });
      await page.reload();
      await page.getByText('Template design (as previewed)').click();
      const popup = page.waitForEvent('popup');
      await page.getByRole('button', { name: 'Print or save as PDF' }).click();
      const doc = await popup;
      await expect(doc.locator('html[data-print-opened]')).toHaveCount(1);
      const zoom = await doc.locator('.cv-template').evaluate((el) => el.style.zoom);
      const pdf = await doc.pdf({ preferCSSPageSize: true, printBackground: true });
      await doc.close();
      return { zoom, count: (pdf.toString('latin1').match(/\/Type\s*\/Page\b(?!s)/g) ?? []).length };
    };
    await seedCv(page, cv);
    await page.goto('/resources/cv-builder');
    const results = [];
    for (const jobs of [2, 3, 4, 5, 6, 7]) results.push(await pages(jobs));
    expect(results.map((r) => r.count)).toEqual([...results.map((r) => r.count)].sort());
    expect(results.some((r) => r.zoom && r.count === 1)).toBe(true);
    for (const r of results) if (r.zoom) expect(Number(r.zoom)).toBeGreaterThanOrEqual(0.89);
  });

  test('says so when the browser blocks the print window', async ({ page }) => {
    await noTemplates(page);
    await page.addInitScript(() => {
      window.open = () => null;
    });
    await seedCv(page, cv);
    await page.goto('/resources/cv-builder');
    await page.getByText('Template design (as previewed)').click();
    await page.getByRole('button', { name: 'Print or save as PDF' }).click();
    await expect(page.getByText('The print window was blocked')).toBeVisible();
  });
});
