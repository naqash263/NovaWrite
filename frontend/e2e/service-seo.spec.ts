// Search, answer-engine and AI-assistant checks for every service page. The static page
// (scripts/prerender.mjs, read by crawlers without JavaScript) and the rendered React page
// must give the same answer, FAQs, references and structured data.
import fs from 'node:fs';
import path from 'node:path';
import { test, expect } from './fixtures';
import { pageMeta } from '../src/data/pageMeta';
import { aiExamples, hero } from '../src/data/profile';
import { serviceGroups, services } from '../src/data/services';
import { caseStudies } from '../src/data/caseStudies';

const SITE = 'https://naqashthaheem.com';
const dir = path.resolve(process.cwd(), 'dist/prerender');
const read = (file: string) => fs.readFileSync(path.resolve(process.cwd(), file), 'utf8');

const squash = (s: string) => s.replace(/\s+/g, ' ').trim();
const decode = (s: string) => s.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const toText = (html: string) => squash(decode(html.replace(/<[^>]+>/g, ' ')));
const matches = (html: string, re: RegExp) => [...html.matchAll(re)].map((m) => m[1]);

interface JsonLd {
  '@type': string;
  [key: string]: unknown;
}
interface Faq {
  name: string;
  acceptedAnswer: { text: string };
}
type Service = (typeof services)[number];

const block = (blocks: JsonLd[], type: string) => {
  const found = blocks.filter((b) => b['@type'] === type);
  expect(found, `exactly one ${type}`).toHaveLength(1);
  return found[0];
};

/** The structured data must repeat what the page says, and nothing else. */
function checkJsonLd(blocks: JsonLd[], service: Service, faqsOnPage: { question: string; answer: string }[], pageText: string) {
  const schema = block(blocks, 'Service');
  expect(schema.name).toBe(service.name);
  expect(schema.url).toBe(`${SITE}/services/${service.slug}`);
  expect(schema.description).toBe(service.answer);
  expect(schema.category).toBe(serviceGroups.find((g) => g.id === service.group)?.title);
  for (const key of ['offers', 'aggregateRating', 'review']) expect(schema, key).not.toHaveProperty(key);

  // Case studies named in the markup must be named on the page
  const subjects = (schema.subjectOf ?? []) as { name: string; url: string }[];
  expect(subjects.map((s) => s.url)).toEqual((service.references ?? []).map((r) => `${SITE}/case-studies/${r.caseStudy}`));
  for (const { name } of subjects) {
    expect(name).toBeTruthy();
    expect(pageText).toContain(name);
  }

  const faqs = (block(blocks, 'FAQPage').mainEntity as Faq[]).map((q) => ({ question: squash(q.name), answer: squash(q.acceptedAnswer.text) }));
  expect(faqs.length).toBeGreaterThan(0);
  expect(faqsOnPage).toEqual(faqs);
}

const referenceHrefs = (service: Service) => (service.references ?? []).flatMap((r) => [r.link.href, `/case-studies/${r.caseStudy}`]);

test.describe('Service page data', () => {
  test('every service has a direct answer, a group and valid references', () => {
    for (const s of services) {
      const words = s.answer.split(/\s+/).filter(Boolean).length;
      expect(words, `${s.slug} answer words`).toBeGreaterThanOrEqual(40);
      expect(words, `${s.slug} answer words`).toBeLessThanOrEqual(70);
      expect(serviceGroups.map((g) => g.id), `${s.slug} group`).toContain(s.group);
      for (const r of s.references ?? []) {
        expect(caseStudies.map((c) => c.slug), `${s.slug} reference`).toContain(r.caseStudy);
        expect(r.link.href, `${s.slug} reference link`).toMatch(/^(https:\/\/|\/)/);
      }
    }
  });

  test('titles and descriptions are unique and within length', () => {
    const pages: { route: string; title: string; description: string }[] = [
      ...Object.values(pageMeta).map((m) => ({ route: m.path, title: m.title, description: m.description })),
      ...services.map((s) => ({ route: `/services/${s.slug}`, title: s.seoTitle, description: s.seoDescription })),
    ];
    for (const { route, title, description } of pages) {
      expect(title.length, `${route} title: "${title}"`).toBeGreaterThanOrEqual(30);
      expect(title.length, `${route} title: "${title}"`).toBeLessThanOrEqual(60);
      expect(description.length, `${route} description: "${description}"`).toBeGreaterThanOrEqual(110);
      expect(description.length, `${route} description: "${description}"`).toBeLessThanOrEqual(160);
    }
    expect(new Set(pages.map((p) => p.title)).size, 'unique titles').toBe(pages.length);
    expect(new Set(pages.map((p) => p.description)).size, 'unique descriptions').toBe(pages.length);
  });

  test('sitemap, llms.txt and the HTML shell list exactly the current services', () => {
    const slugs = services.map((s) => s.slug).sort();
    const sitemap = read('../backend/app/Http/Controllers/Api/SitemapController.php').match(/\$servicePages = \[([\s\S]*?)\]/)?.[1] ?? '';
    expect(matches(sitemap, /'([^']+)'/g).sort(), 'SitemapController.php').toEqual(slugs);

    const llms = read('public/llms.txt');
    expect(matches(llms, /\(https:\/\/naqashthaheem\.com\/services\/([\w-]+)\)/g).sort(), 'llms.txt').toEqual(slugs);
    expect(read('public/llm.txt'), 'llm.txt is a copy of llms.txt').toBe(llms);

    expect(matches(read('index.html'), /href="\/services\/([\w-]+)"/g).sort(), 'index.html').toEqual(slugs);
  });
});

test.describe('Static service pages', () => {
  test.skip(!fs.existsSync(dir), 'run `npm run build` first (dist/prerender missing)');

  for (const service of services) {
    test(`${service.name}: static answer, FAQs, references and schema`, () => {
      const html = fs.readFileSync(path.join(dir, `services/${service.slug}.html`), 'utf8');
      const main = html.match(/<main>([\s\S]*?)<\/main>/)?.[1] ?? '';

      expect(matches(html, /<link rel="canonical" href="([^"]*)"/g)).toEqual([`${SITE}/services/${service.slug}`]);

      // The answer comes right after the h1 and lead, before any section
      const intro = toText(main.slice(main.indexOf('<h1>'), main.indexOf('<h2>')));
      expect(intro).toBe(squash(`${service.h1} ${service.lead} ${service.answer}`));

      const section = (heading: string) => main.match(new RegExp(`<section><h2>${heading}</h2>([\\s\\S]*?)</section>`))?.[1];
      const faqs = [...(section('Frequently asked questions') ?? '').matchAll(/<h3>([\s\S]*?)<\/h3><p>([\s\S]*?)<\/p>/g)].map((m) => ({
        question: toText(m[1]),
        answer: toText(m[2]),
      }));
      const blocks = matches(html, /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g).map((json) => JSON.parse(json) as JsonLd);
      checkJsonLd(blocks, service, faqs, toText(main));

      const references = section('Apps and sites you can try');
      if (!service.references?.length) {
        expect(references).toBeUndefined();
        return;
      }
      expect(matches(references ?? '', /href="([^"]*)"/g).map(decode)).toEqual(referenceHrefs(service));
      for (const r of service.references) {
        for (const text of [caseStudies.find((c) => c.slug === r.caseStudy)!.name, r.platform, r.text]) {
          expect(toText(references ?? '')).toContain(squash(text));
        }
      }
    });
  }

  test('home page shows the AI examples with links to their case studies', () => {
    const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
    const section = html.match(/<section><h2>AI that does a job, not a demo<\/h2>([\s\S]*?)<\/section>/)?.[1] ?? '';
    expect(matches(section, /href="([^"]*)"/g)).toEqual(aiExamples.map((x) => `/case-studies/${x.caseStudy}`));
    for (const x of aiExamples) {
      expect(toText(section)).toContain(squash(x.title));
      expect(toText(section)).toContain(squash(x.text));
    }
  });

  test('home and services pages list every service under its group', () => {
    for (const file of ['index.html', 'services.html']) {
      const main = fs.readFileSync(path.join(dir, file), 'utf8').match(/<main>([\s\S]*?)<\/main>/)?.[1] ?? '';
      let from = 0;
      for (const group of serviceGroups) {
        const members = services.filter((s) => s.group === group.id);
        for (const needle of [`>${group.title}</h`, ...members.map((s) => `href="/services/${s.slug}"`)]) {
          const at = main.indexOf(needle, from);
          expect(at, `${file}: ${needle} in order`).toBeGreaterThanOrEqual(from);
          from = at;
        }
      }
    }
  });
});

test.describe('Rendered service pages', () => {
  for (const service of services) {
    test(`${service.name}: rendered answer, FAQs, references and schema`, async ({ page, baseURL }) => {
      await page.goto(`/services/${service.slug}`);
      await expect(page.getByTestId('service-answer')).toBeVisible();
      await expect(page.getByTestId('service-answer')).toContainText(service.answer);

      const canonical = `${new URL(baseURL!).origin}/services/${service.slug}`.replace(/^http:/, 'https:');
      await expect(page.locator('link[rel="canonical"]')).toHaveCount(1);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', canonical);

      await expect(page.locator('script[data-page-jsonld]')).not.toHaveCount(0);
      const blocks = (await page.locator('script[type="application/ld+json"]').allTextContents()).map((json) => JSON.parse(json) as JsonLd);
      const faqs = await page.locator('main details.faq').evaluateAll((items) =>
        items.map((d) => ({
          question: (d.querySelector('h3')?.textContent ?? '').replace(/\s+/g, ' ').trim(),
          answer: (d.querySelector('p')?.textContent ?? '').replace(/\s+/g, ' ').trim(),
        })),
      );
      checkJsonLd(blocks, service, faqs, squash(await page.locator('main').innerText()));

      const references = page.getByTestId('service-references');
      if (!service.references?.length) {
        await expect(references).toHaveCount(0);
        return;
      }
      await expect(references).toBeVisible();
      const hrefs = await references.locator('a[href]').evaluateAll((links) => links.map((a) => a.getAttribute('href')));
      expect([...new Set(hrefs)].sort()).toEqual([...new Set(referenceHrefs(service))].sort());
      for (const r of service.references) {
        await expect(references).toContainText(caseStudies.find((c) => c.slug === r.caseStudy)!.name);
        await expect(references).toContainText(r.text);
      }
    });
  }

  test('home page h1 is the same for visitors and crawlers', async ({ page }) => {
    const compact = (s: string | null) => (s ?? '').replace(/\s+/g, '');
    await page.goto('/');
    await expect(page.locator('h1')).toHaveCount(1);
    expect(compact(await page.locator('h1').textContent())).toBe(compact(`${hero.eyebrow}${hero.title}`));

    const file = path.join(dir, 'index.html');
    if (!fs.existsSync(file)) return;
    const h1s = matches(fs.readFileSync(file, 'utf8'), /<h1[^>]*>([\s\S]*?)<\/h1>/g);
    expect(h1s.map(toText)).toEqual([squash(`${hero.eyebrow} ${hero.title}`)]);
  });
});

test('every case study has its own picture', async ({ page }) => {
  const covers = caseStudies.map((c) => c.cover);
  expect(new Set(covers).size).toBe(covers.length);
  await page.goto('/case-studies');
  const images = page.getByTestId('case-study-card').locator('img');
  await expect(images).toHaveCount(caseStudies.length);
  for (const img of await images.all()) {
    await img.scrollIntoViewIfNeeded();
    await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);
  }
});
