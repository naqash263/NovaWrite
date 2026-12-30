// Build-time static HTML for crawlers that do not execute JavaScript (GPTBot, ClaudeBot,
// PerplexityBot, social previews, …). Runs after `vite build`:
//
//   node scripts/prerender.mjs
//
// For every marketing and tool route it writes dist/prerender/<path>.html: the built SPA
// shell with the page's own <title>, meta description, canonical, Open Graph tags, JSON-LD and
// a semantic HTML version of the page content inside #root. Apache serves these files for the
// matching URLs (see scripts/deploy-production.sh); React replaces #root on load, and the
// fallback content is hidden for JavaScript users via the `js` class, so there is no layout shift.
// Content comes from the same data modules the React pages use, so the two cannot drift.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { createServer } from 'vite';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const outDir = path.join(dist, 'prerender');
const SITE = 'https://naqashthaheem.com';

const vite = await createServer({ root, logLevel: 'error', server: { middlewareMode: true, hmr: false }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] } });
const load = (p) => vite.ssrLoadModule(p);

try {
  const [{ profile, problemsSolved, faqs: homeFaqs, skillGroups, industries, aiExamples }, { services, serviceGroups }, { caseStudies, homeCaseStudies }, tools, { careerTools }, schema, { pageMeta, pageHeroes, contactSteps, artSrcSet, heroPictureSizes, aboutPicture, legalMeta }, siteLinks, { heroPicture }, { HomeHero }, { ListHero, CommunityHero }, { AboutHero }, about, { chatExamples }] =
    await Promise.all([
      load('/src/data/profile.ts'),
      load('/src/data/services.ts'),
      load('/src/data/caseStudies.ts'),
      load('/src/data/tools/index.ts'),
      load('/src/data/careerTools.ts'),
      load('/src/utils/schema.ts'),
      load('/src/data/pageMeta.ts'),
      load('/src/data/siteLinks.ts'),
      load('/src/components/site/stage/products.ts'),
      load('/src/components/site/HomeHero.tsx'),
      load('/src/components/site/ListHero.tsx'),
      load('/src/components/site/AboutHero.tsx'),
      load('/src/data/about.ts'),
      load('/src/data/assistantExample.ts'),
    ]);
  const { allTools, hubs, toolPath, toolsInHub, categoryLabels, getToolBySlug } = tools;

  const template = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
  const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const list = (items) => `<ul>${items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>`;
  const links = (items) => `<ul>${items.map((i) => `<li><a href="${esc(i.href)}">${esc(i.label)}</a>${i.text ? ` – ${esc(i.text)}` : ''}</li>`).join('')}</ul>`;
  const faqHtml = (faqs) =>
    faqs?.length ? `<section><h2>Frequently asked questions</h2>${faqs.map((f) => `<h3>${esc(f.question)}</h3><p>${esc(f.answer)}</p>`).join('')}</section>` : '';
  const crumbs = (items) =>
    `<nav aria-label="Breadcrumb"><ol>${items.map((c) => `<li>${c.path ? `<a href="${esc(c.path)}">${esc(c.name)}</a>` : esc(c.name)}</li>`).join('')}</ol></nav>`;

  // Services under their group headings, as in the menu and on /services
  const groupedServices = (tag) =>
    serviceGroups
      .map((g) => {
        const items = services.filter((s) => s.group === g.id).map((s) => ({ href: `/services/${s.slug}`, label: s.name, text: s.summary }));
        return items.length ? `<${tag}>${esc(g.title)}</${tag}><p>${esc(g.text)}</p>${links(items)}` : '';
      })
      .join('');
  const caseStudyBySlug = (slug) => {
    const study = caseStudies.find((c) => c.slug === slug);
    if (!study) throw new Error(`Link to unknown case study "${slug}"`);
    return study;
  };
  const chatHtml = (chat) =>
    chat ? `<figure lang="${chat.lang}">${chat.lines.map((l) => `<p>${esc(l.q)}</p><blockquote>${esc(l.reply)}</blockquote>`).join('')}<figcaption lang="en">${esc(chat.caption)}</figcaption></figure>` : '';
  // Live products on a service page: what it is, where it runs, the product link and the case study
  const referencesHtml = (references) =>
    references?.length
      ? `<section><h2>Apps and sites you can try</h2>${references
          .map((r) => {
            const study = caseStudyBySlug(r.caseStudy);
            return `<h3>${esc(study.name)}</h3><p>${esc(r.platform)}</p><p>${esc(r.text)}</p>${links([r.link, { href: `/case-studies/${study.slug}`, label: `${study.name} case study` }])}`;
          })
          .join('')}</section>`
      : '';

  const siteNav = links([
    { href: '/', label: 'Home' },
    { href: '/services', label: 'Services' },
    { href: '/case-studies', label: 'Case Studies' },
    { href: '/about', label: 'About' },
    { href: '/resources', label: 'Free Tools' },
    { href: '/blog', label: 'Blog' },
    { href: '/contact', label: 'Contact' },
  ]);

  const toLinks = (items) => items.map((l) => ({ href: l.to, label: l.label }));
  // Same links as SiteFooter.tsx and the Free Tools menu
  const siteFooter = `<footer>
      <section><h2>Services</h2>${links(services.map((s) => ({ href: `/services/${s.slug}`, label: s.name })))}</section>
      <section><h2>Case studies</h2>${links(caseStudies.filter((c) => c.featured).map((c) => ({ href: `/case-studies/${c.slug}`, label: c.name })))}</section>
      <section><h2>Free tools</h2>${links(toLinks([...siteLinks.popularTools, ...siteLinks.toolHubLinks]))}</section>
      <section><h2>Explore</h2>${links([{ href: '/projects', label: 'All Projects' }, { href: '/workflows', label: 'Workflow Templates' }, { href: '/community/issues', label: 'Community' }, { href: '/privacy-policy', label: 'Privacy Policy' }, { href: '/terms-of-service', label: 'Terms of Service' }, { href: '/cookie-policy', label: 'Cookie Policy' }])}</section>
    </footer>`;

  function render({ route, title, description, image, preload, hero, jsonLd, body, robots = 'index, follow, max-image-preview:large, max-snippet:-1' }) {
    const url = `${SITE}${route}`;
    const head = [
      `<link rel="canonical" href="${esc(url)}" />`,
      `<meta property="og:url" content="${esc(url)}" />`,
      ...(preload ? [preload] : []),
      ...jsonLd.map((block) => `<script type="application/ld+json">${JSON.stringify(block).replace(/</g, '\\u003c')}</script>`),
      // The first view stays until React draws the same one, so its entry motion must not play again
      hero
        ? `<style>html.js .settle,html.js .settle-fade{animation:none}html.js [data-prerender] > :not(main),html.js [data-prerender] > main > :not([data-first-view]){display:none}html.js [data-header-space]{height:65px;background:#fff}@media(min-width:1024px){html.js [data-header-space]{height:73px}}</style>`
        : `<style>html.js #root > [data-prerender]{display:none}</style>`,
    ].join('\n    ');
    let html = template
      .replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(title)}</title>`)
      .replace(/(<meta name="description" content=")[^"]*(")/, `$1${esc(description)}$2`)
      .replace(/(<meta name="robots" content=")[^"]*(")/, `$1${esc(robots)}$2`)
      .replace(/(<meta property="og:title" content=")[^"]*(")/, `$1${esc(title)}$2`)
      .replace(/(<meta property="og:description" content=")[^"]*(")/, `$1${esc(description)}$2`)
      .replace(/(<meta name="twitter:title" content=")[^"]*(")/, `$1${esc(title)}$2`)
      .replace(/(<meta name="twitter:description" content=")[^"]*(")/, `$1${esc(description)}$2`)
      .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, '')
      .replace(/(<meta (?:property="og:image"|name="twitter:image") content=")[^"]*(")/g, (match, start, end) => (image ? `${start}${SITE}${image}${end}` : match))
      // The shell's image size and alt text describe the default image only
      .replace(/\s*<meta property="og:image:(?:width|height|alt)"[^>]*>/g, (match) => (image ? '' : match))
      // Prerendered pages carry their own content; the shell's generic <noscript> block would add a second h1.
      .replace(/<noscript>[\s\S]*?<\/noscript>/, '')
      // Function replacers: page content may contain "$'" or "$&" (e.g. shell quoting), which a
      // replacement string would expand into other parts of the document.
      .replace('</head>', () => `    ${head}\n  </head>`)
      .replace('<div id="root"></div>', () => `<div id="root"><div data-prerender><header>${siteNav}</header><main>${hero ? `<div data-first-view><div data-header-space></div>${hero}</div>` : ''}${body}</main>${siteFooter}</div></div>`);
    const file = route === '/' ? path.join(outDir, 'index.html') : path.join(outDir, `${route.slice(1)}.html`);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, html);
    return file;
  }

  const routes = [];
  const add = (page) => routes.push(render(page));
  const home = { name: 'Home', path: '/' };
  // The first view is the real component, shown until React replaces it. The strip on top holds the header's place.
  const still = { canvas: null, ready: false, active: 0, playing: true, show() {}, toggle() {} };
  const staticMarkup = (element) => renderToStaticMarkup(createElement(MemoryRouter, null, element)).replace(/<link rel="preload"[^>]*>/g, '');
  // The page's own scripts, which the browser would otherwise find one step at a time
  const manifestFile = path.join(dist, '.vite/manifest.json');
  const manifest = JSON.parse(fs.readFileSync(manifestFile, 'utf8'));
  fs.rmSync(path.dirname(manifestFile), { recursive: true });
  const chunkFiles = (key, seen = new Set()) => {
    if (seen.has(key)) return seen;
    seen.add(key);
    manifest[key].imports?.forEach((next) => chunkFiles(next, seen));
    return seen;
  };
  const entryChunks = chunkFiles('index.html');
  const pageScripts = (source) =>
    [...chunkFiles(source)].filter((key) => !entryChunks.has(key)).map((key) => `<link rel="modulepreload" crossorigin href="/${manifest[key].file}" />`).join('');
  const pageSource = { workflows: 'src/pages/Workflows.tsx', projects: 'src/pages/Projects.tsx', services: 'src/pages/Services.tsx', community: 'src/pages/community/Issues.tsx' };
  const listHero = (page) => ({ hero: staticMarkup(page === 'community' ? createElement(CommunityHero) : createElement(ListHero, { page })), preload: `<link rel="preload" as="image" type="image/webp" imagesrcset="${artSrcSet(pageHeroes[page].picture)}" imagesizes="${heroPictureSizes}" fetchpriority="high" />${pageScripts(pageSource[page])}` });

  // Home
  add({
    route: '/',
    title: pageMeta.home.title,
    description: pageMeta.home.description,
    // The hero picture is drawn by React; this lets the browser fetch it before the scripts run
    preload: `<link rel="preload" as="image" type="image/webp" imagesrcset="${heroPicture.srcSet}" imagesizes="${heroPicture.sizes}" fetchpriority="high" />`,
    jsonLd: [schema.personSchema(), schema.websiteSchema(), schema.businessSchema(services), schema.faqSchema(homeFaqs)],
    hero: staticMarkup(createElement(HomeHero, { stage: still })),
    body: `<p>${esc(profile.name)}: ${esc(profile.summary)}</p>
      <section><h2>Sound familiar?</h2>${links(problemsSolved.map((p) => ({ href: `/services/${p.service}`, label: p.answer, text: p.text })))}</section>
      <section><h2>${esc(about.homeAbout.title)}</h2><p>${esc(about.homeAbout.text)}</p>${links([{ href: '/about', label: 'About me and my work' }])}</section>
      <section><h2>Services</h2>${serviceGroups.map((g) => `<h3>${esc(g.title)}</h3><p>${esc(g.text)}</p>${links(services.filter((s) => s.group === g.id).map((s) => ({ href: `/services/${s.slug}`, label: s.name })))}`).join('')}</section>
      <section><h2>AI that does a job, not a demo</h2><p>I add AI where it saves time or answers customers, connect it to the systems you already use, and test what it says before your customers see it.</p>${aiExamples.map((x) => `<h3>${esc(x.title)}</h3><p>${esc(x.text)}</p>${links([{ href: `/case-studies/${x.caseStudy}`, label: `${caseStudyBySlug(x.caseStudy).name} case study` }])}`).join('')}</section>
      <section><h2>Work you can look at</h2>${links(homeCaseStudies.map((c) => ({ href: `/case-studies/${c.slug}`, label: c.name, text: c.tagline })))}</section>
      <section><h2>Free tools</h2>${siteLinks.toolGroups.map((g) => `<h3>${esc(g.title)}</h3>${links(toLinks(g.links))}`).join('')}<p><a href="/resources">All free tools</a></p></section>
      <section><h2>How a project runs</h2><ol>${about.aboutPhases.flatMap((p) => p.steps).map(([step, text]) => `<li><strong>${esc(step)}</strong>: ${esc(text)}</li>`).join('')}</ol></section>
      ${faqHtml(homeFaqs)}<p><a href="/contact">Discuss a project</a></p>`,
  });

  // About
  add({
    route: '/about',
    title: pageMeta.about.title,
    description: pageMeta.about.description,
    jsonLd: [{ ...schema.personSchema(), mainEntityOfPage: `${SITE}/about` }, schema.breadcrumbSchema([home, { name: 'About', path: '/about' }])],
    preload: `<link rel="preload" as="image" type="image/webp" imagesrcset="${aboutPicture.srcSet}" imagesizes="${aboutPicture.sizes}" fetchpriority="high" />${pageScripts('src/pages/About.tsx')}`,
    hero: staticMarkup(createElement(AboutHero)),
    body: `<p>${esc(profile.name)}: ${esc(profile.summary)}</p>
      <section><h2>What I do, and where I did it</h2>${about.aboutWork.map((w) => `<h3>${esc(w.title)}</h3><p>${esc(w.text)}</p>${links([{ href: `/case-studies/${w.caseStudy}`, label: `${caseStudyBySlug(w.caseStudy).name} case study` }])}`).join('')}</section>
      <section><h2>How a project runs</h2>${about.aboutPhases.map((p, i) => `<h3>${esc(p.title)}</h3><ol start="${i * 3 + 1}">${p.steps.map(([step, text]) => `<li><strong>${esc(step)}</strong>: ${esc(text)}</li>`).join('')}</ol><p>You get: ${esc(p.result)}</p>`).join('')}</section>
      <section><h2>What you can expect from me</h2>${about.aboutPromises.map((p) => `<h3>${esc(p.title)}</h3><p>${esc(p.text)}</p>`).join('')}</section>
      <section><h2>Skills and tools</h2>${skillGroups.map((g) => `<h3>${esc(g.title)}</h3><p>${esc(g.skills.join(', '))}</p>${about.skillService[g.title] ? links([{ href: `/services/${about.skillService[g.title]}`, label: `See the ${g.title} service` }]) : ''}`).join('')}<h3>Industries</h3><p>${esc(industries.join(', '))}</p></section>
      <p><a href="/contact">Discuss a project</a></p>`,
  });

  // Services
  add({
    route: '/services',
    title: pageMeta.services.title,
    description: pageMeta.services.description,
    jsonLd: [schema.businessSchema(services), schema.itemListSchema('Services', services.map((s) => ({ name: s.name, path: `/services/${s.slug}` }))), schema.breadcrumbSchema([home, { name: 'Services', path: '/services' }])],
    ...listHero('services'),
    body: `<p>${esc(profile.valueProposition)}</p>${groupedServices('h2')}`,
  });
  for (const s of services) {
    const p = `/services/${s.slug}`;
    add({
      route: p,
      title: s.seoTitle,
      description: s.seoDescription,
      jsonLd: [schema.serviceSchema(s), schema.breadcrumbSchema([home, { name: 'Services', path: '/services' }, { name: s.name, path: p }]), schema.faqSchema(s.faqs)],
      body: `${crumbs([home, { name: 'Services', path: '/services' }, { name: s.name }])}<h1>${esc(s.h1)}</h1><p>${esc(s.lead)}</p><p>${esc(s.answer)}</p>
        ${referencesHtml(s.references)}
        ${s.sections.map((sec) => `<section><h2>${esc(sec.heading)}</h2>${sec.intro ? `<p>${esc(sec.intro)}</p>` : ''}${sec.steps ? `<ol>${sec.steps.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>` : ''}${sec.list ? list(sec.list) : ''}${sec.cards ? sec.cards.map((c) => `<h3>${esc(c.title)}</h3><p>${esc(c.text)}</p>${c.examples ? list(c.examples) : ''}`).join('') : ''}${sec.note ? `<p>${esc(sec.note)}</p>` : ''}${chatHtml(chatExamples[sec.chat])}</section>`).join('')}
        ${s.articles ? `<section><h2>Read before you decide</h2>${links(s.articles.map((a) => ({ href: a.to, label: a.label })))}</section>` : ''}${s.tools ? `<section><h2>Tools &amp; technologies</h2><p>${esc(s.tools.join(', '))}</p></section>` : ''}${faqHtml(s.faqs)}
        <section><h2>Related case studies</h2>${links(caseStudies.filter((c) => c.services.includes(s.slug) && !(s.references ?? []).some((r) => r.caseStudy === c.slug)).slice(0, 3).map((c) => ({ href: `/case-studies/${c.slug}`, label: c.name, text: c.tagline })))}</section>
        <section><h2>Free tools</h2>${links(toLinks(siteLinks.serviceTools[s.slug] ?? []))}</section>
        <p><a href="/contact">Discuss your project</a></p>`,
    });
  }

  // Case studies
  add({
    route: '/case-studies',
    title: pageMeta.caseStudies.title,
    description: pageMeta.caseStudies.description,
    jsonLd: [schema.itemListSchema('Case studies', caseStudies.map((c) => ({ name: c.name, path: `/case-studies/${c.slug}` }))), schema.breadcrumbSchema([home, { name: 'Case Studies', path: '/case-studies' }])],
    body: `${crumbs([home, { name: 'Case Studies' }])}<h1>Case studies</h1>${links(caseStudies.map((c) => ({ href: `/case-studies/${c.slug}`, label: c.name, text: c.tagline })))}`,
  });
  for (const c of caseStudies) {
    const p = `/case-studies/${c.slug}`;
    add({
      route: p,
      title: c.seoTitle,
      description: c.seoDescription,
      image: c.cover,
      jsonLd: [schema.caseStudySchema(c), schema.breadcrumbSchema([home, { name: 'Case Studies', path: '/case-studies' }, { name: c.name, path: p }])],
      body: `${crumbs([home, { name: 'Case Studies', path: '/case-studies' }, { name: c.name }])}<article><h1>${esc(c.name)}</h1><p>${esc(c.tagline)}</p>
        <p>Industry: ${esc(c.industry)}${c.location ? ` · Location: ${esc(c.location)}` : ''}${c.role ? ` · Role: ${esc(c.role)}` : ''}</p>
        ${c.links ? links(c.links) : ''}
        <h2>Overview</h2>${c.overview.map((x) => `<p>${esc(x)}</p>`).join('')}
        ${c.images ? `<h2>Inside the product</h2>${c.images.map((i) => `<figure><img src="${esc(i.src)}" alt="${esc(i.alt)}" width="${i.width}" height="${i.height}" loading="lazy"><figcaption>${esc(i.caption)}</figcaption></figure>`).join('')}` : ''}
        ${c.problem ? `<h2>Business problem</h2>${c.problem.map((x) => `<p>${esc(x)}</p>`).join('')}` : ''}
        ${c.objectives ? `<h2>Objectives</h2>${list(c.objectives)}` : ''}${c.responsibilities ? `<h2>My role</h2>${list(c.responsibilities)}` : ''}
        ${c.components ? `<h2>${esc(c.components.heading)}</h2>${list(c.components.items)}` : ''}
        ${c.workflow ? `<h2>${esc(c.workflow.heading)}</h2><ol>${c.workflow.steps.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>` : ''}
        ${c.sections.map((sec) => `<h2>${esc(sec.heading)}</h2>${(sec.body || []).map((x) => `<p>${esc(x)}</p>`).join('')}${sec.list ? list(sec.list) : ''}`).join('')}
        <h2>Technology stack</h2><p>${esc(c.stack.join(', '))}</p><h2>Outcome</h2>${c.outcome.map((x) => `<p>${esc(x)}</p>`).join('')}</article>
        <section><h2>Similar projects</h2>${links(siteLinks.relatedCaseStudies(c).map((o) => ({ href: `/case-studies/${o.slug}`, label: o.name, text: o.tagline })))}</section>
        <section><h2>Services used</h2>${links(c.services.map((slug) => services.find((x) => x.slug === slug)).filter(Boolean).map((x) => ({ href: `/services/${x.slug}`, label: x.name })))}</section>
        <section><h2>Free tools for this kind of work</h2>${links(toLinks(siteLinks.caseStudyTools(c)))}</section>`,
    });
  }

  // Contact, projects, blog and workflows. The last three list database content that changes
  // between deploys, so only the parts of the page that do not are written here.
  const listPage = (key, name, { jsonLd = [], image, body }) =>
    add({
      route: pageMeta[key].path,
      title: pageMeta[key].title,
      description: pageMeta[key].description,
      image,
      jsonLd: [...jsonLd, schema.breadcrumbSchema([home, { name, path: pageMeta[key].path }])],
      ...(pageHeroes[key].picture ? { ...listHero(key), body } : { body: `${crumbs([home, { name }])}<h1>${esc(pageHeroes[key].title)}</h1><p>${esc(pageHeroes[key].lead)}</p>${body}` }),
    });
  listPage('contact', 'Contact', {
    jsonLd: [schema.personSchema()],
    body: `<ol>${contactSteps.map((step) => `<li>${esc(step)}</li>`).join('')}</ol><p><a href="https://wa.me/${profile.whatsapp.replace(/\D/g, '')}">Chat on WhatsApp</a> ${esc(profile.whatsapp)}</p><p>Prefer email? <a href="mailto:contact@naqashthaheem.com">contact@naqashthaheem.com</a></p>`,
  });
  listPage('projects', 'Projects', {
    body: `<section><h2>Case studies</h2>${links(caseStudies.map((c) => ({ href: `/case-studies/${c.slug}`, label: c.name, text: c.tagline })))}</section>`,
  });
  listPage('community', 'Community', { body: `<p>${esc(pageMeta.community.description)}</p><p><a href="/community/issues/create">Ask a question</a></p>` });
  listPage('blog', 'Blog', { body: `<p>${esc(pageMeta.blog.description)}</p>` });
  listPage('workflows', 'Workflow Templates', { image: '/images/AI%20Automation.png', body: `<p>${esc(pageMeta.workflows.description)}</p>` });

  // Resources, hubs, tools
  add({
    route: '/resources',
    title: pageMeta.resources.title,
    description: pageMeta.resources.description,
    jsonLd: [schema.breadcrumbSchema([home, { name: 'Resources', path: '/resources' }])],
    body: `${crumbs([home, { name: 'Resources' }])}<h1>Free Online Tools &amp; Career Resources</h1>
      ${Object.values(hubs).map((h) => `<section><h2><a href="/resources/${h.hub}">${esc(h.name)}</a></h2><p>${esc(h.intro)}</p>${links(toolsInHub(h.hub).map((t) => ({ href: toolPath(t), label: t.name })))}</section>`).join('')}
      <section><h2>Career tools</h2>${links(careerTools.map((c) => ({ href: `/resources/${c.slug}`, label: c.name, text: c.summary })))}</section>`,
  });
  const resources = { name: 'Resources', path: '/resources' };
  for (const h of Object.values(hubs)) {
    const p = `/resources/${h.hub}`;
    const hubTools = toolsInHub(h.hub);
    add({
      route: p,
      title: h.seoTitle,
      description: h.seoDescription,
      jsonLd: [schema.toolHubSchema(h, hubTools), schema.breadcrumbSchema([home, resources, { name: h.name, path: p }])],
      body: `${crumbs([home, resources, { name: h.name }])}<h1>${esc(h.h1)}</h1><p>${esc(h.answer)}</p>
        ${h.categories.map((cat) => { const items = hubTools.filter((t) => t.category === cat); return items.length ? `<section><h2>${esc(categoryLabels[cat])}</h2>${links(items.map((t) => ({ href: toolPath(t), label: t.name, text: t.summary })))}</section>` : ''; }).join('')}`,
    });
  }
  for (const t of allTools) {
    const p = toolPath(t);
    const hub = hubs[t.hub];
    const related = t.related.map((s) => getToolBySlug(s)).filter(Boolean);
    add({
      route: p,
      title: t.seoTitle,
      description: t.seoDescription,
      jsonLd: [
        schema.toolAppSchema(t, p),
        schema.breadcrumbSchema([home, resources, { name: hub.name, path: `/resources/${t.hub}` }, { name: t.name, path: p }]),
        ...(t.howTo.length ? [schema.howToSchema(t, p)] : []),
        ...(t.faqs.length ? [schema.faqSchema(t.faqs)] : []),
      ],
      body: `${crumbs([home, resources, { name: hub.name, path: `/resources/${t.hub}` }, { name: t.name }])}<h1>${esc(t.name)}</h1><p>${esc(t.answer || t.summary)}</p>
        <p>Free, no signup. ${t.processing === 'browser' ? 'Runs entirely in your browser; files and text are not uploaded.' : t.processing === 'ai' ? 'Text is processed by an AI model and is not stored.' : t.processing === 'upload' ? 'Your file is uploaded to our server for conversion.' : 'Downloads live reference data; your values stay in your browser.'}</p>
        ${t.howTo.length ? `<section><h2>How to use the ${esc(t.name)}</h2><ol>${t.howTo.map((x) => `<li>${esc(x)}</li>`).join('')}</ol></section>` : ''}
        ${t.features.length ? `<section><h2>Features</h2>${list(t.features)}</section>` : ''}${faqHtml(t.faqs)}
        ${related.length ? `<section><h2>Related tools</h2>${links(related.map((r) => ({ href: toolPath(r), label: r.name, text: r.summary })))}</section>` : ''}
        <p>Built and reviewed by <a href="/about">${esc(profile.name)}</a>, ${esc(profile.title)}. Last reviewed ${esc(t.reviewed)}.</p>`,
    });
  }
  for (const c of careerTools) {
    const p = `/resources/${c.slug}`;
    if (!c.seoTitle || !c.seoDescription) continue; // page keeps client-side SEO until its content is complete
    const related = (c.related || []).map((s) => careerTools.find((x) => x.slug === s)).filter(Boolean);
    add({
      route: p,
      title: c.seoTitle,
      description: c.seoDescription,
      jsonLd: [
        schema.breadcrumbSchema([home, resources, { name: c.name, path: p }]),
        ...(c.faqs?.length ? [schema.faqSchema(c.faqs)] : []),
      ],
      body: `${crumbs([home, resources, { name: c.name }])}<h1>${esc(c.h1 || c.name)}</h1><p>${esc(c.answer || c.summary)}</p>
        ${c.howTo?.length ? `<section><h2>How to use</h2><ol>${c.howTo.map((x) => `<li>${esc(x)}</li>`).join('')}</ol></section>` : ''}
        ${c.features?.length ? `<section><h2>Features</h2>${list(c.features)}</section>` : ''}${faqHtml(c.faqs)}
        ${related.length ? `<section><h2>Related career tools</h2>${links(related.map((r) => ({ href: `/resources/${r.slug}`, label: r.name, text: r.summary })))}</section>` : ''}`,
    });
  }

  // Privacy, terms and cookies: the real pages, which are text only
  for (const [key, file] of [['privacy', 'PrivacyPolicy'], ['terms', 'TermsOfService'], ['cookies', 'CookiePolicy']]) {
    const { path: route, title, description } = legalMeta[key];
    const { default: Page } = await vite.ssrLoadModule(`/src/pages/${file}.tsx`);
    add({ route, title, description, jsonLd: [schema.breadcrumbSchema([home, { name: title.split(' | ')[0], path: route }])], body: staticMarkup(createElement(Page)) });
  }

  // llms.txt / llm.txt: the hand-written site summary from public/ plus an always-current
  // list of every free tool, generated from the registry.
  const llmsBase = fs.readFileSync(path.join(root, 'public/llms.txt'), 'utf8').trimEnd();
  const toolSections = Object.values(hubs)
    .map((h) => `## ${h.name}\n\n${h.answer}\n\n` + toolsInHub(h.hub).map((t) => `- [${t.name}](${SITE}${toolPath(t)}): ${t.summary}`).join('\n'))
    .join('\n\n');
  const career = `## Career tools\n\n` + careerTools.map((c) => `- [${c.name}](${SITE}/resources/${c.slug}): ${c.summary}`).join('\n');
  const llms = `${llmsBase}\n\n# Free tools (${allTools.length + careerTools.length})\n\n${toolSections}\n\n${career}\n`;
  for (const name of ['llms.txt', 'llm.txt']) fs.writeFileSync(path.join(dist, name), llms);

  console.log(`Prerendered ${routes.length} pages into ${path.relative(root, outDir)}/`);
} finally {
  await vite.close();
}
