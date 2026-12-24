// SEO metadata for static pages. Used by the React pages (useSEO) and by the build-time
// prerenderer (scripts/prerender.mjs), so crawlers without JavaScript see the same tags.
export interface PageMeta {
  path: string;
  title: string;
  description: string;
  keywords: string[];
}

export const pageMeta = {
  home: {
    path: '/',
    title: 'Naqash Thaheem | Technical Project Manager & AI Automation',
    description:
      'Technical Project Manager in the UAE who plans, builds and tests websites, mobile apps, AI agents and automation, and handles SEO and digital marketing.',
    keywords: ['technical project manager UAE', 'AI automation consultant', 'web development UAE', 'app development UAE', 'technical SEO', 'digital marketing UAE'],
  },
  about: {
    path: '/about',
    title: 'About Naqash Thaheem | Technical Project Manager, UAE',
    description:
      'Naqash Thaheem is a UAE-based Technical Project Manager combining project management, AI automation, CRM, technical SEO and QA to deliver business systems.',
    keywords: ['Naqash Thaheem', 'technical project manager UAE', 'AI automation specialist', 'business systems specialist'],
  },
  services: {
    path: '/services',
    title: 'Web, App, AI Automation, SEO & Marketing Services in UAE',
    description:
      'Services from one consultant in the UAE: websites, mobile apps, AI agents, automation, AI search, SEO, digital marketing, CRM, QA and project management.',
    keywords: ['web development services UAE', 'app development UAE', 'AI automation services', 'SEO services UAE', 'digital marketing services UAE', 'technical project management services'],
  },
  caseStudies: {
    path: '/case-studies',
    title: 'Case Studies: AI Automation, CRM, SaaS & QA Projects',
    description:
      'Portfolio case studies: restaurant POS SaaS QA automation, AI villa booking with WhatsApp, AI talent matching with Zoho CRM, proposal automation and more.',
    keywords: ['AI automation case studies', 'CRM implementation case study', 'QA automation case study', 'technical project management portfolio'],
  },
  resources: {
    path: '/resources',
    title: 'Free Online Tools & Career Resources | Naqash Thaheem',
    description:
      'Free online tools: PDF and image utilities, developer formatters, unit converters, AI writing tools and career tools like a CV builder. No signup needed.',
    keywords: ['free online tools', 'pdf tools', 'unit converter', 'ai writing tools', 'cv builder', 'developer tools'],
  },
} satisfies Record<string, PageMeta>;
