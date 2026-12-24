// JSON-LD builders for the portfolio pages. Entities share stable @ids so Google can
// connect the Person, WebSite and ProfessionalService across every page.
import { SITE_URL, profile, skillGroups } from '../data/profile';
import { serviceGroups, type Service } from '../data/services';
import { getCaseStudy, type CaseStudy } from '../data/caseStudies';
import type { ToolContent } from '../data/tools/types';
import type { HubInfo } from '../data/tools';

export const PERSON_ID = `${SITE_URL}/#person`;
export const WEBSITE_ID = `${SITE_URL}/#website`;
export const BUSINESS_ID = `${SITE_URL}/#business`;

const abs = (path: string) => (path.startsWith('http') ? path : `${SITE_URL}${path}`);

export function personSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    '@id': PERSON_ID,
    name: profile.name,
    jobTitle: profile.title,
    description: profile.summary,
    url: SITE_URL,
    email: `mailto:${profile.email}`,
    image: abs('/images/og-default.png'),
    address: { '@type': 'PostalAddress', addressCountry: 'AE' },
    knowsAbout: [
      'Technical Project Management',
      'Web Development',
      'Mobile App Development',
      'Android App Development',
      'AI Automation',
      'n8n Workflow Automation',
      'Business Process Automation',
      'CRM Implementation',
      'Zoho CRM',
      'HubSpot',
      'Technical SEO',
      'Keyword Research',
      'Digital Marketing',
      'QA Automation',
      'Playwright',
      'Selenium',
      'SaaS Product Development',
      'Power BI',
    ],
    hasOccupation: {
      '@type': 'Occupation',
      name: 'Technical Project Manager',
      occupationLocation: { '@type': 'Country', name: 'United Arab Emirates' },
      skills: skillGroups.flatMap((g) => g.skills).slice(0, 40).join(', '),
    },
    sameAs: profile.sameAs,
  };
}

export function websiteSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': WEBSITE_ID,
    name: 'Naqash Thaheem',
    url: SITE_URL,
    inLanguage: 'en',
    publisher: { '@id': PERSON_ID },
  };
}

export function businessSchema(serviceList: Service[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ProfessionalService',
    '@id': BUSINESS_ID,
    name: 'Naqash Thaheem: Technical Project Management & AI Automation',
    url: SITE_URL,
    image: abs('/images/og-default.png'),
    email: profile.email,
    founder: { '@id': PERSON_ID },
    areaServed: [
      { '@type': 'Country', name: 'United Arab Emirates' },
      { '@type': 'Place', name: 'Worldwide (remote)' },
    ],
    address: { '@type': 'PostalAddress', addressCountry: 'AE' },
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: 'Services',
      itemListElement: serviceList.map((s) => ({
        '@type': 'Offer',
        itemOffered: { '@type': 'Service', name: s.name, url: abs(`/services/${s.slug}`) },
      })),
    },
  };
}

export function serviceSchema(service: Service) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    '@id': abs(`/services/${service.slug}#service`),
    name: service.name,
    serviceType: service.name,
    category: serviceGroups.find((g) => g.id === service.group)?.title,
    // The same paragraph visitors read at the top of the page
    description: service.answer,
    url: abs(`/services/${service.slug}`),
    mainEntityOfPage: abs(`/services/${service.slug}`),
    provider: { '@id': PERSON_ID, '@type': 'Person', name: profile.name, url: abs('/about') },
    areaServed: [
      { '@type': 'Country', name: 'United Arab Emirates' },
      { '@type': 'Place', name: 'Worldwide (remote)' },
    ],
    // Case studies of the live products shown on the page (Thing.subjectOf takes a CreativeWork)
    subjectOf: service.references?.map((r) => ({
      '@type': 'Article',
      '@id': abs(`/case-studies/${r.caseStudy}#article`),
      name: getCaseStudy(r.caseStudy)?.name,
      url: abs(`/case-studies/${r.caseStudy}`),
    })),
  };
}

export function caseStudySchema(study: CaseStudy) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    '@id': abs(`/case-studies/${study.slug}#article`),
    headline: study.seoTitle,
    description: study.seoDescription,
    url: abs(`/case-studies/${study.slug}`),
    mainEntityOfPage: abs(`/case-studies/${study.slug}`),
    image: study.images ? study.images.map((i) => abs(i.src)) : abs('/images/og-default.png'),
    author: { '@id': PERSON_ID, '@type': 'Person', name: profile.name, url: abs('/about') },
    publisher: { '@id': PERSON_ID },
    about: study.industry,
    keywords: study.keywords.join(', '),
    inLanguage: 'en',
  };
}

export function breadcrumbSchema(items: { name: string; path: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: abs(item.path),
    })),
  };
}

export function faqSchema(faqs: { question: string; answer: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: f.question,
      acceptedAnswer: { '@type': 'Answer', text: f.answer },
    })),
  };
}

export function itemListSchema(name: string, items: { name: string; path: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name,
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      url: abs(item.path),
    })),
  };
}

// ---------------------------------------------------------------------------
// Free tools (src/data/tools)
// ---------------------------------------------------------------------------

const applicationCategory: Record<string, string> = {
  developer: 'DeveloperApplication',
  finance: 'FinanceApplication',
  health: 'HealthApplication',
  images: 'MultimediaApplication',
  documents: 'BusinessApplication',
  security: 'SecurityApplication',
};

export function toolAppSchema(tool: ToolContent, path: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    '@id': abs(`${path}#app`),
    name: tool.name,
    url: abs(path),
    description: tool.seoDescription,
    abstract: tool.answer || undefined,
    applicationCategory: applicationCategory[tool.category] || 'UtilitiesApplication',
    operatingSystem: 'Any (runs in a web browser)',
    browserRequirements: 'Requires JavaScript',
    isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    featureList: tool.features.length ? tool.features : undefined,
    keywords: tool.keywords.join(', '),
    dateModified: tool.reviewed,
    author: { '@id': PERSON_ID, '@type': 'Person', name: profile.name, url: abs('/about') },
    publisher: { '@id': PERSON_ID },
    inLanguage: 'en',
  };
}

export function howToSchema(tool: ToolContent, path: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: `How to use the ${tool.name}`,
    description: tool.summary,
    tool: { '@type': 'HowToTool', name: tool.name },
    step: tool.howTo.map((text, i) => ({
      '@type': 'HowToStep',
      position: i + 1,
      name: text.split(/[.:]/)[0].slice(0, 80),
      text,
      url: abs(`${path}#how-to-step-${i + 1}`),
    })),
  };
}

export function toolHubSchema(hub: HubInfo, tools: ToolContent[]) {
  const path = `/resources/${hub.hub}`;
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    '@id': abs(`${path}#collection`),
    name: hub.h1,
    description: hub.seoDescription,
    url: abs(path),
    isPartOf: { '@id': WEBSITE_ID },
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: tools.length,
      itemListElement: tools.map((t, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: t.name,
        url: abs(`/resources/${t.hub}/${t.slug}`),
      })),
    },
  };
}

/** Blog post, workflow or project. backend ContentPageController writes the same block for crawlers. */
export function contentSchema(c: {
  type: 'BlogPosting' | 'TechArticle' | 'CreativeWork';
  title: string;
  description: string;
  path: string;
  image?: string;
  published?: string | null;
  modified?: string | null;
  section?: string;
  author?: string;
}) {
  const url = abs(c.path);
  return {
    '@context': 'https://schema.org',
    '@type': c.type,
    [c.type === 'CreativeWork' ? 'name' : 'headline']: c.title,
    description: c.description,
    url,
    mainEntityOfPage: url,
    image: c.image && abs(c.image),
    datePublished: c.published || undefined,
    dateModified: c.modified || undefined,
    articleSection: c.section,
    author: { '@type': 'Person', name: c.author || profile.name, url: abs('/about') },
  };
}

/** First non-empty text as one plain line that fits a search result. Mirrors HtmlCleaner::summary. */
export function metaDescription(...candidates: (string | null | undefined)[]): string {
  for (const html of candidates) {
    if (!html) continue;
    const doc = new DOMParser().parseFromString(html.replace(/</g, ' <'), 'text/html');
    const text = (doc.body.textContent || '').replace(/\s+/g, ' ').trim();
    if (text) return text.length > 160 ? `${text.slice(0, 157).trimEnd()}...` : text;
  }
  return '';
}

/** Stored SEO titles are cut at a fixed length and can end in a separator. */
export const cleanSeoTitle = (title?: string | null) => (title || '').replace(/[\s,|-]+$/, '').trim();
