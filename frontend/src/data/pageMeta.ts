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
  contact: {
    path: '/contact',
    title: 'Contact Naqash Thaheem | Websites, Apps, AI & SEO',
    description:
      'Tell Naqash Thaheem about your website, app, AI, SEO or automation project. Based in the UAE and working remotely. Use the form or email, with no obligation.',
    keywords: ['contact Naqash Thaheem', 'website quote UAE', 'app development enquiry', 'AI agent consultation', 'SEO consultation UAE', 'n8n consultant'],
  },
  projects: {
    path: '/projects',
    title: 'Projects: Web, AI & Business Systems | Naqash Thaheem',
    description:
      'Client work and own products by Naqash Thaheem in the UAE: web applications, AI automation, CRM integration and business systems, with details of each project.',
    keywords: ['portfolio projects', 'AI automation projects', 'web development projects', 'CRM integration projects', 'Naqash Thaheem projects'],
  },
  blog: {
    path: '/blog',
    title: 'Blog: Automation, AI, SEO, CRM & Data | Naqash Thaheem',
    description:
      'Practical guides on workflow automation, AI, SEO, websites, CRM integration and Power BI dashboards from Technical Project Manager Naqash Thaheem.',
    keywords: ['AI automation', 'CRM integration', 'Power BI', 'workflow automation', 'n8n', 'Zoho CRM', 'SEO', 'UAE tech blog'],
  },
  workflows: {
    path: '/workflows',
    title: 'Free n8n & Automation Workflow Templates | Naqash Thaheem',
    description:
      'Free automation workflow templates to read, download and adapt: n8n and other examples for CRM, marketing reports, data processing and daily business tasks.',
    keywords: ['n8n workflow templates', 'automation workflow templates', 'free n8n workflows', 'CRM automation', 'workflow examples', 'business process automation'],
  },
  community: {
    path: '/community/issues',
    title: 'IT Community: Problems and Solutions | Naqash Thaheem',
    description:
      'Technical problems and how they were solved: n8n and automation, AI tools, web development, databases, cloud, DevOps and networking. Search or ask a question.',
    keywords: ['IT forum', 'programming help', 'technical support', 'n8n help', 'automation problems', 'system administration', 'DevOps', 'cloud services'],
  },
} satisfies Record<string, PageMeta>;

/** What happens after a message, on the contact page. */
export const contactSteps = ['You send a few lines', 'I reply with questions or ideas', 'You get a clear first step'];

/** Desk pictures (scripts/site-art) also exist 720 pixels wide, for phones and cards. */
export const artSrcSet = (src: string) => (src.startsWith('/images/art/') ? `${src.replace('/art/', '/art/720/')} 720w, ${src} 1200w` : undefined);
/** How wide a page's top picture is shown; the preload in scripts/prerender.mjs must say the same. */
export const heroPictureSizes = '(min-width: 1024px) 600px, calc(100vw - 2.5rem)';

/** Top picture of the About page; its preload in scripts/prerender.mjs uses the same values. */
export const aboutPicture = {
  src: '/images/case-studies/cloudpos4u-pos.webp',
  srcSet: '/images/case-studies/cloudpos4u-pos-480.webp 480w, /images/case-studies/cloudpos4u-pos-800.webp 800w, /images/case-studies/cloudpos4u-pos.webp 1200w',
  sizes: '(min-width: 1200px) 480px, (min-width: 1024px) 40vw, 85vw',
};

/** Heading and intro of the list pages, shared by the React page and its prerendered copy. */
export const pageHeroes = {
  contact: { title: 'Tell me about your project', lead: 'Say what you need in a few lines. I reply by email.' },
  projects: { title: 'My Projects', lead: 'Client work and my own products in web development, AI automation and business systems.', name: 'Projects', picture: '/images/art/service-saas-product-development.webp' },
  services: { title: 'Services: build it, grow it, run it', lead: 'Websites, apps, AI, marketing and testing. One person plans the work and checks it before you see it.', name: 'Services', picture: '/images/art/service-web-development.webp' },
  blog: { title: 'Blog', lead: 'Guides on automation, AI, SEO, websites, CRM and data.' },
  workflows: { title: 'Automation Workflows', lead: 'Ready-made n8n and automation examples you can read, download and adapt.', name: 'Workflow Templates', picture: '/images/art/workflows.webp' },
  community: { title: 'IT Community Forum', lead: 'Real technical problems and how they were solved. Search, or ask your own question.', name: 'Community', picture: '/images/art/community.webp' },
};

/** Privacy, terms and cookies: the pages and scripts/prerender.mjs use the same titles. */
export const legalMeta = {
  privacy: {
    path: '/privacy-policy',
    title: 'Privacy Policy | Naqash Thaheem',
    description: 'How naqashthaheem.com collects, uses and protects your personal data, which services it works with, and how to ask for your data or have it deleted.',
  },
  terms: {
    path: '/terms-of-service',
    title: 'Terms of Service | Naqash Thaheem',
    description: 'The terms for using naqashthaheem.com: the free tools, workflow downloads, accounts and community, what is allowed, and the limits of liability.',
  },
  cookies: {
    path: '/cookie-policy',
    title: 'Cookie Policy | Naqash Thaheem',
    description: 'Which cookies naqashthaheem.com uses, what they are for, how long they stay, and how to change or remove them in your browser at any time.',
  },
};
