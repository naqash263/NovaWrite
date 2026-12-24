// Single source of truth for portfolio positioning copy.
// Keep claims factual: only publish verified metrics (see "Portfolio Positioning" brief).

export const SITE_URL = 'https://naqashthaheem.com';

export const profile = {
  name: 'Naqash Thaheem',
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
  intro: [
    'I work at the intersection of Project Management, Artificial Intelligence, Automation, SaaS, CRM, QA, and Business Process Improvement.',
    'My focus is not simply building software. I help organizations understand the business problem, define the right solution, coordinate implementation, automate repetitive processes, validate quality, manage risks, and move the solution into production.',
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

export const experienceAreas = [
  'AI-powered business automation',
  'SaaS platforms',
  'Multilingual websites and free web tools',
  'Mobile and web apps in English, Arabic and Urdu',
  'Android apps on Google Play',
  'CRM implementation and workflow automation',
  'WhatsApp and conversational AI',
  'Matching and search by meaning with embeddings',
  'Booking and reservation systems',
  'Recruitment technology',
  'Restaurant POS systems',
  'API integrations',
  'n8n workflow automation',
  'QA and test automation',
  'GenAI testing and prompt regression checks',
  'AI-assisted software delivery with Claude Code',
  'AI search optimization (AEO and GEO)',
  'Digital marketing and Google Ads planning',
  'Business intelligence and reporting',
  'Cloud infrastructure and deployment',
  'Digital transformation projects',
];

export const backgroundPillars = [
  {
    title: 'Project Management',
    text: 'Planning, scope definition, milestones, stakeholder communication, risk management, change management, UAT, deployment, and project closure.',
  },
  {
    title: 'Technical Implementation',
    text: 'Understanding APIs, databases, integrations, automation platforms, cloud systems, SaaS architecture, and software development workflows.',
  },
  {
    title: 'AI & Automation',
    text: 'Designing AI agents and automated workflows using OpenAI, n8n, APIs, CRM systems, WhatsApp, email, databases, and third-party platforms.',
  },
  {
    title: 'Quality Assurance',
    text: 'Functional testing, API testing, UI automation, Selenium, Playwright, Cypress, regression testing, UAT, and release validation.',
  },
  {
    title: 'Business Systems',
    text: 'CRM, recruitment platforms, booking systems, POS systems, dashboards, lead management, customer communication, and operational workflows.',
  },
  {
    title: 'Technical SEO',
    text: 'Keyword research, technical audits, competitor analysis, on-page optimization, structured data, and automated SEO validation.',
  },
];

export const processSteps = [
  {
    step: '01',
    title: 'Discovery',
    verb: 'Understand',
    items: ['Business problem', 'Existing process', 'Stakeholders', 'Users', 'Pain points', 'Constraints', 'Expected outcomes'],
  },
  {
    step: '02',
    title: 'Requirements',
    verb: 'Create',
    items: ['Business requirements', 'Functional requirements', 'Technical requirements', 'Acceptance criteria', 'Integration requirements'],
  },
  {
    step: '03',
    title: 'Planning',
    verb: 'Prepare',
    items: ['Project charter', 'Scope', 'WBS', 'Milestones', 'Timeline', 'Resources', 'Risks', 'Dependencies', 'Communication plan'],
  },
  {
    step: '04',
    title: 'Solution Architecture',
    verb: 'Determine',
    items: ['Application architecture', 'Automation architecture', 'APIs', 'Database', 'AI components', 'CRM', 'Infrastructure', 'Security considerations'],
  },
  {
    step: '05',
    title: 'Implementation',
    verb: 'Coordinate',
    items: ['Development', 'Integrations', 'Automation workflows', 'Infrastructure', 'Data migration', 'CRM configuration'],
  },
  {
    step: '06',
    title: 'Quality Assurance',
    verb: 'Perform',
    items: ['Functional testing', 'Integration testing', 'API testing', 'Regression testing', 'Automated testing', 'UAT'],
  },
  {
    step: '07',
    title: 'Deployment',
    verb: 'Manage',
    items: ['Production readiness', 'Environment configuration', 'Deployment', 'Smoke testing', 'Monitoring', 'Rollback planning'],
  },
  {
    step: '08',
    title: 'Handover',
    verb: 'Provide',
    items: ['Documentation', 'User guidance', 'Technical documentation', 'System access', 'Known limitations', 'Support procedures'],
  },
  {
    step: '09',
    title: 'Project Closure',
    verb: 'Complete',
    items: ['Client acceptance', 'Lessons learned', 'Final deliverables', 'Improvement recommendations', 'Portfolio case study'],
  },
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

export const automationQuestions = [
  'Trigger',
  'Data source',
  'Decision points',
  'Manual work',
  'AI opportunities',
  'Required integrations',
  'Human approval points',
  'Failure scenarios',
  'Monitoring',
  'Business outcome',
];

export const problemsSolved = [
  'We need a website in Arabic and English.',
  'We have an app idea and need it on Google Play and the App Store.',
  "Our website isn't getting found on Google.",
  "We pay for ads but can't see which ones bring enquiries.",
  'Our employees are doing the same task repeatedly.',
  "Our CRM isn't properly organized.",
  'We receive too many WhatsApp inquiries.',
  "Our systems don't communicate with each other.",
  "We want to use AI but don't know where it makes sense.",
  'Our software releases keep having bugs.',
  'We need someone who understands both management and technology.',
  'We have multiple SaaS tools but no integrated workflow.',
  'We need to automate lead generation.',
  'We need better project visibility.',
  'We want an AI assistant for customers or employees.',
  'We need to automate proposals and follow-ups.',
  'We need a technical person who can manage vendors and developers.',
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

export const deliveryPrinciples = [
  'Solve the correct business problem',
  'Have clearly defined ownership',
  'Be measurable',
  'Integrate with existing operations',
  'Be tested properly',
  'Have manageable risks',
  'Be maintainable',
  'Deliver measurable business value',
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
    question: 'What does a Technical Project Manager do?',
    answer:
      'A Technical Project Manager connects business goals with technical delivery: gathering requirements, planning scope and milestones, coordinating developers and vendors, managing risks and change requests, organising QA and UAT, and moving the solution safely into production.',
  },
  {
    question: 'Can you build an AI agent or chatbot for my business?',
    answer:
      'Yes. I plan, build and test AI assistants for WhatsApp, websites and voice, in Arabic and English. They answer from content you approve, say when they do not know, and hand over to a person. Actions such as orders or refunds can wait for human approval.',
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
    question: 'Do you build websites and mobile apps?',
    answer:
      'Yes. I plan, build and test business websites, landing pages, online shops and web apps, and I take mobile apps from scope to store release. Zakifi, Zakifi Kids and CloudPOS4U are live on Google Play, and SocialAI Prompter is a Mac app in public beta, with an Android app in testing.',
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
    question: 'Do you work with businesses outside the UAE?',
    answer:
      'Yes. I am based in the United Arab Emirates and work remotely with teams in other regions, including recruitment projects in Germany and Switzerland and a hospitality project in Nicaragua.',
  },
];
