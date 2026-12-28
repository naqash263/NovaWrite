// Single source of truth for portfolio positioning copy.
// Keep claims factual: only publish verified metrics (see "Portfolio Positioning" brief).

export const SITE_URL = 'https://naqashthaheem.com';

export const profile = {
  name: 'Naqash Thaheem',
  photo: '/images/naqash-thaheem.webp',
  title: 'Technical Project Manager',
  headline: 'Technical Project Manager | AI Automation, SEO & Business Systems Specialist',
  shortTitle: 'Technical Project Manager · AI Automation & Business Systems',
  location: 'United Arab Emirates',
  email: 'contact@naqashthaheem.com',
  whatsapp: '+971 54 386 8100',
  summary:
    'UAE-based technology professional helping businesses plan, automate, integrate, test, and deliver digital systems.',
  shortVersion: 'I plan, automate, integrate, test, and deliver business technology solutions.',
  valueProposition:
    'I help businesses plan, build, automate, optimize, test, and scale digital systems.',
  sameAs: [
    'https://www.linkedin.com/in/naqash-thaheem-297464147',
    'https://www.fiverr.com/hoiyothaheem',
  ],
};

export const hero = {
  eyebrow: 'Naqash Thaheem, Technical Project Manager in the UAE',
  title: 'I plan, build and test websites, apps and AI automation.',
  subtitle:
    'For businesses in the UAE and remote clients who want one person responsible from the first scope to a tested launch, including SEO and digital marketing.',
};

export const disciplines = [
  'Web Development',
  'App Development',
  'AI Agents & Chatbots',
  'Project Management',
  'AI & Automation',
  'Software & SaaS',
  'Technical SEO',
  'AI Search (AEO & GEO)',
  'Digital Marketing',
  'Quality Assurance',
  'Business Systems',
];

/** AI work shown on the home page. Each text states only what its case study documents. */
export const aiExamples: { title: string; text: string; caseStudy: string }[] = [
  {
    title: 'WhatsApp ordering',
    text: 'CloudPOS4U customers order by text or voice note in Arabic, English or Urdu, and staff can check each order before it reaches the kitchen.',
    caseStudy: 'cloudpos4u-restaurant-pos-saas',
  },
  {
    title: 'Villa guest assistant',
    text: 'An MVP for Villas Olimpia answers guests on WhatsApp in Spanish and English, checks availability and prices, and can reply by voice.',
    caseStudy: 'villas-olimpia-ai-booking-automation',
  },
  {
    title: 'Candidate matching',
    text: 'I designed a system for Recruitment ONE that matches candidates to jobs by meaning, using embeddings, instead of exact keywords.',
    caseStudy: 'recruitment-one-ai-talent-matching',
  },
  {
    title: 'Proposals from CRM deals',
    text: 'An n8n workflow takes a HubSpot deal, writes the proposal with AI, creates the PDF and saves it to Google Drive.',
    caseStudy: 'ai-proposal-factory',
  },
];

/** What visitors come with, and the service page that answers it. */
export const problemsSolved: { text: string; answer: string; service: string }[] = [
  { text: 'We need a website in Arabic and English.', answer: 'Web development', service: 'web-development' },
  { text: 'We have an app idea and need it on Google Play and the App Store.', answer: 'App development', service: 'app-development' },
  { text: 'We receive too many WhatsApp messages.', answer: 'AI agents and chatbots', service: 'ai-agents-chatbots' },
  { text: "Our website isn't getting found on Google.", answer: 'SEO', service: 'seo-organic-growth' },
  { text: 'Our employees do the same task again and again.', answer: 'AI and automation', service: 'ai-automation' },
  { text: "Our systems and our CRM don't work together.", answer: 'CRM and business systems', service: 'crm-business-systems' },
];

export const industries = [
  'SaaS',
  'Recruitment',
  'Hospitality',
  'Restaurants',
  'Real Estate',
  'Corporate Gifts',
  'Education',
  'Events',
  'Professional Services',
  'E-commerce',
  'Digital Marketing',
];

export const skillGroups = [
  {
    title: 'Project Management',
    skills: ['Project Planning', 'Agile', 'Scrum', 'Waterfall', 'Hybrid Delivery', 'Project Charter', 'Work Breakdown Structure', 'Requirements Management', 'Risk Management', 'Stakeholder Management', 'Scope Management', 'Change Management', 'Vendor Management', 'UAT', 'Deployment Planning', 'Project Closure', 'Lessons Learned'],
  },
  {
    title: 'AI & Automation',
    skills: ['OpenAI APIs', 'AI Agents', 'RAG concepts', 'Embeddings', 'Prompt engineering', 'n8n', 'Make', 'Zapier', 'Webhooks', 'REST APIs', 'Business process automation', 'AI workflow design', 'Conversational AI', 'Voice automation', 'Knowledge assistants', 'Guardrails and human handover', 'Prompt regression testing'],
  },
  {
    title: 'Web & App Development',
    skills: ['Business websites', 'Landing pages', 'Web apps', 'React', 'TypeScript', 'Laravel', 'Tailwind CSS', 'Responsive design', 'Right-to-left layouts', 'Multilingual websites', 'Android apps', 'macOS apps', 'Google Play publishing', 'App privacy forms'],
  },
  {
    title: 'Digital Marketing',
    skills: ['Marketing strategy', 'Google Ads', 'Social media planning', 'Landing pages', 'Campaign content', 'Email automation', 'WhatsApp messaging', 'Conversion tracking', 'Lead generation', 'Campaign reporting'],
  },
  {
    title: 'SEO & Organic Growth',
    skills: ['Technical SEO', 'Keyword research', 'Search intent analysis', 'Competitor analysis', 'On-page SEO', 'AI search optimization', 'Structured data', 'Content strategy', 'Semrush', 'Google Search Console', 'Google Analytics', 'PageSpeed Insights', 'Lighthouse', 'Screaming Frog'],
  },
  {
    title: 'CRM & Business Systems',
    skills: ['Zoho CRM', 'HubSpot', 'Bitrix24', 'Odoo workflows', 'CRM architecture', 'Sales pipelines', 'Lead automation', 'Customer lifecycle workflows', 'CRM API integration'],
  },
  {
    title: 'QA & Testing',
    skills: ['Selenium', 'Playwright', 'Cypress', 'Appium', 'Pytest', 'API Testing', 'Functional Testing', 'Regression Testing', 'Integration Testing', 'UAT', 'Test Automation', 'Bug Tracking', 'Release Validation'],
  },
  {
    title: 'Software & Technology',
    skills: ['Python', 'JavaScript', 'React', 'Node.js', 'PostgreSQL', 'MySQL', 'REST APIs', 'Webhooks', 'Docker', 'Git', 'GitHub', 'CI/CD'],
  },
  {
    title: 'Cloud & Infrastructure',
    skills: ['Microsoft Azure', 'AWS concepts', 'VPS environments', 'Cloudflare', 'DNS', 'Docker', 'SaaS deployment', 'Microsoft 365', 'Google Workspace'],
  },
  {
    title: 'Data & Analytics',
    skills: ['Power BI', 'SQL', 'Business dashboards', 'KPI reporting', 'Data pipelines', 'Data quality', 'Vector databases', 'Pinecone'],
  },
];

export const faqs = [
  {
    question: 'Do you build websites and mobile apps?',
    answer:
      'Yes. I plan, build and test business websites, landing pages, online shops and web apps, and I take mobile apps from scope to store release. Zakifi, Zakifi Kids and CloudPOS4U are live on Google Play, and SocialAI Prompter is a Mac app in public beta, with an Android app in testing.',
  },
  {
    question: 'Can you build an AI agent or chatbot for my business?',
    answer:
      'Yes. I plan, build and test AI assistants for WhatsApp, websites and voice, in Arabic and English. They answer from content you approve, say when they do not know, and hand over to a person. Actions such as orders or refunds can wait for human approval.',
  },
  {
    question: 'Do you work with businesses outside the UAE?',
    answer:
      'Yes. I am based in the United Arab Emirates and work remotely with teams in other regions, including recruitment projects in Germany and Switzerland and a hospitality project in Nicaragua.',
  },
  {
    question: 'Can you run digital marketing for a small business?',
    answer:
      'Yes. I plan and set up Google Ads, social media, content, email and WhatsApp campaigns, with landing pages and tracking so you can see which activity brings enquiries. I report figures from your own accounts and do not promise a number of leads.',
  },
  {
    question: 'Do you provide technical SEO services?',
    answer:
      'Yes. I run technical SEO audits, keyword and competitor research, on-page optimisation, structured data, and content planning, and I validate SEO changes with automated browser tests using Playwright so fixes do not regress.',
  },
  {
    question: 'Which business processes can be automated with AI?',
    answer:
      'Common candidates are lead qualification, customer support on WhatsApp and email, proposal generation, document processing, appointment booking, CRM updates, follow-ups, and reporting. I start with the business process, not the tool, and add human approval points where they are needed.',
  },
  {
    question: 'Which tools do you use for workflow automation?',
    answer:
      'Typically n8n, Make or Zapier for orchestration, OpenAI for language tasks, REST APIs and webhooks for integrations, WhatsApp Business API or Twilio for messaging, and CRMs such as Zoho CRM and HubSpot. The final stack depends on the process, budget, and existing systems.',
  },
  {
    question: 'What does a Technical Project Manager do?',
    answer:
      'A Technical Project Manager connects business goals with technical delivery: gathering requirements, planning scope and milestones, coordinating developers and vendors, managing risks and change requests, organising QA and UAT, and moving the solution safely into production.',
  },
];
