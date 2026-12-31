// Portfolio case studies. Content follows the recommended case-study structure:
// overview → context → problem → objectives → role → solution → architecture → stack →
// project management → challenges → testing → result. Sections are optional so that
// nothing is published without a real source. Never add estimated metrics here.

export interface CaseStudySection {
  heading: string;
  body?: string[];
  list?: string[];
}

export interface CaseStudyImage {
  src: string;
  alt: string;
  caption: string;
  width: number;
  height: number;
}

export interface CaseStudy {
  slug: string;
  number: string;
  name: string;
  tagline: string;
  industry: string;
  location?: string;
  role?: string;
  featured: boolean;
  seoTitle: string;
  seoDescription: string;
  keywords: string[];
  summary: string;
  overview: string[];
  problem?: string[];
  objectives?: string[];
  responsibilities?: string[];
  components?: { heading: string; items: string[] };
  workflow?: { heading: string; steps: string[] };
  stack: string[];
  sections: CaseStudySection[];
  outcome: string[];
  links?: { label: string; href: string }[]; // live product pages
  /** Card, page header and link preview. art-*.webp are made-up desk scenes from scripts/site-art, for work without public screenshots. */
  cover: string;
  images?: CaseStudyImage[]; // real product screens, shown under the overview
  imagesNote?: string;
  services: string[]; // service slugs this case study demonstrates
}

export const caseStudies: CaseStudy[] = [
  {
    slug: 'cloudpos4u-restaurant-pos-saas',
    number: '01',
    name: 'CloudPOS4U',
    tagline: 'Restaurant POS with WhatsApp AI ordering, in the cloud or on your own server',
    industry: 'Restaurant Technology / SaaS',
    location: 'United Arab Emirates',
    role: 'Product planning, QA strategy & test automation',
    links: [
      { label: 'Visit cloudpos4u.com', href: 'https://cloudpos4u.com/en/' },
      { label: 'Get it on Google Play', href: 'https://play.google.com/store/apps/details?id=com.cloudpos4u.pos' },
    ],
    cover: '/images/case-studies/cloudpos4u-cover.webp',
    images: [
      {
        src: '/images/case-studies/cloudpos4u-pos.webp',
        alt: 'CloudPOS4U order screen on a restaurant counter terminal, with a dish grid and the current order',
        caption: 'Order screen on a counter terminal',
        width: 1200,
        height: 751,
      },
      {
        src: '/images/case-studies/cloudpos4u-kitchen-display.webp',
        alt: 'CloudPOS4U kitchen display showing order tickets in columns above a restaurant kitchen',
        caption: 'Kitchen display with timed tickets',
        width: 1200,
        height: 751,
      },
      {
        src: '/images/case-studies/cloudpos4u-dashboard.webp',
        alt: 'CloudPOS4U dashboard with revenue chart, active orders, payments, inventory, payroll and attendance',
        caption: 'Owner dashboard',
        width: 1200,
        height: 596,
      },
      {
        src: '/images/case-studies/cloudpos4u-inventory.webp',
        alt: 'CloudPOS4U inventory table with stock levels, unit costs and low-stock status',
        caption: 'Inventory with low-stock status',
        width: 1200,
        height: 597,
      },
    ],
    imagesNote: 'Product images from cloudpos4u.com, filled with demo data.',
    featured: true,
    seoTitle: 'CloudPOS4U Case Study: Restaurant POS SaaS & QA Automation',
    seoDescription:
      'How a cloud restaurant POS gained repeatable QA: Selenium and Pytest suites, API tests, GenAI prompt regression checks, JMeter load tests and CI runs.',
    keywords: ['restaurant POS SaaS', 'POS QA automation', 'Selenium Page Object Model', 'Pytest API testing', 'GenAI QA', 'Promptfoo', 'CloudPOS4U'],
    summary:
      'A cloud-based restaurant Point-of-Sale platform combining a SaaS environment with an Electron-based local application.',
    overview: [
      'CloudPOS4U is a restaurant Point-of-Sale platform for single sites and multi-branch groups. It connects ordering, the kitchen, stock, staff and reporting, as a cloud service or as an on-premise edition that keeps working on the local network.',
    ],
    problem: [
      'A POS system sits in the middle of daily restaurant operations, so regressions in login, orders, or authentication directly affect trading. Releases needed a repeatable way to prove that core workflows still worked.',
    ],
    components: {
      heading: 'What the product covers',
      items: [
        'Dine-in, takeaway, delivery and online orders',
        'WhatsApp AI ordering in Arabic, English and Urdu',
        'Kitchen display with station routing',
        'Recipes, stock, wastage and purchase orders',
        'Shifts, attendance and payroll',
        'Multi-branch dashboard and VAT-ready reports',
        'REST API and barcode scanning',
        'Website in 13 languages',
      ],
    },
    objectives: [
      'Improve product reliability across releases',
      'Create a repeatable QA process that supports future SaaS releases',
      'Automate regression coverage of the most business-critical workflows',
    ],
    responsibilities: [
      'Product planning',
      'QA strategy',
      'Test automation',
      'Website and product positioning',
      'Product branding',
      'User experience review',
      'Release validation',
      'API testing',
      'Selenium automation',
      'Page Object Model architecture',
      'CI/CD planning',
    ],
    workflow: {
      heading: 'How a WhatsApp order reaches the kitchen',
      steps: ['Customer sends a text or voice note', 'Assistant answers from the live menu', 'Delivery fee and VAT are worked out', 'Customer confirms the total', 'Staff accept the order', 'Ticket appears on the kitchen display'],
    },
    stack: ['React', 'Node.js', 'PostgreSQL', 'Electron', 'Python', 'Selenium', 'Pytest', 'Postman', 'Promptfoo', 'Apache JMeter', 'Allure', 'GitHub Actions', 'Jenkins', 'REST APIs', 'VPS infrastructure'],
    sections: [
      {
        heading: 'Cloud or on your own server',
        list: [
          'Cloud edition with real-time sync, backups and automatic updates',
          'On-premise edition that keeps working on the local network without internet',
          'A separate database schema for each restaurant, with role-based staff permissions',
          'API keys limited to one branch and to the permissions the owner chooses',
        ],
      },
      {
        heading: 'Back office in the same system',
        list: [
          'Recipes deduct ingredients with every sale and flag low stock',
          'Attendance with GPS check-in, shift planning and payroll for each branch',
          'Expenses, payment reconciliation and VAT-ready reports for the owner to review and file',
          'Barcode scanning at the counter and in the stockroom, even offline',
        ],
      },
      {
        heading: 'QA automation',
        body: ['I developed automated testing coverage for key POS workflows:'],
        list: ['Login', 'Dashboard', 'Orders', 'Authentication APIs', 'Core application workflows'],
      },
      {
        heading: 'Test architecture',
        body: [
          'The automation architecture was structured around reusable Page Objects and maintainable regression testing, so new tests reuse existing building blocks instead of duplicating selectors and steps.',
        ],
      },
      {
        heading: 'Testing the AI features',
        body: ['The POS includes AI assistants, so the framework also checks what the language model returns:'],
        list: [
          'Contract tests that validate the JSON structure of AI answers',
          'Prompt regression tests in Promptfoo, driven by a dataset of order requests',
          'Scope checks that the assistant does not offer dishes missing from the menu',
          'Runs against OpenAI, or local models through LM Studio and Ollama',
        ],
      },
      {
        heading: 'Defects found',
        body: ['Negative API tests exposed two validation gaps, which are tracked in the suite as known defects until they are fixed:'],
        list: ['The API accepted an order with no items', 'The API accepted an order with an invalid dish ID'],
      },
    ],
    outcome: [
      'A live product in cloud and on-premise editions, with published prices and a free trial that needs no card.',
      'A structured, reusable regression suite for the workflows restaurants depend on every day, and a QA process designed to scale with future SaaS releases.',
    ],
    services: ['qa-test-automation', 'saas-product-development', 'technical-project-management', 'app-development', 'web-development', 'ai-agents-chatbots'],
  },
  {
    slug: 'zakifi-muslim-family-budget-app',
    number: '02',
    name: 'Zakifi',
    tagline: 'A private money manager, budget and zakat app for Muslim families',
    industry: 'Personal Finance / Mobile App',
    location: 'United Arab Emirates',
    role: 'Product owner',
    links: [
      { label: 'Visit zakifi.com', href: 'https://zakifi.com/en/' },
      { label: 'Get it on Google Play', href: 'https://play.google.com/store/apps/details?id=com.zakifi.app' },
    ],
    cover: '/images/case-studies/zakifi-cover.webp',
    images: [
      {
        src: '/images/case-studies/zakifi-home.webp',
        alt: 'Zakifi home screen with total balance, income, spending, monthly budget and zakat due',
        caption: 'Home',
        width: 540,
        height: 1169,
      },
      {
        src: '/images/case-studies/zakifi-budgets.webp',
        alt: 'Zakifi budget screen with money left to spend and a progress bar for each category',
        caption: 'Monthly budget',
        width: 540,
        height: 1169,
      },
      {
        src: '/images/case-studies/zakifi-zakat.webp',
        alt: 'Zakifi zakat screen with the estimate, gold nisab, hawl progress and a breakdown by asset',
        caption: 'Zakat estimate',
        width: 540,
        height: 1169,
      },
      {
        src: '/images/case-studies/zakifi-family.webp',
        alt: 'Zakifi family screen with the shared budget, approval requests, chores and rewards',
        caption: 'Family budget',
        width: 540,
        height: 1169,
      },
    ],
    imagesNote: 'Real screens from the app, filled with made-up example data.',
    featured: true,
    seoTitle: 'Zakifi Case Study: Budget & Zakat App for Muslim Families',
    seoDescription:
      'Zakifi is a free Android app for Muslim families: expense tracking, budgets, zakat estimates and a shared family budget in English, Arabic and Urdu.',
    keywords: ['Zakifi', 'Muslim family budget app', 'zakat calculator app', 'family budget app UAE', 'privacy-first finance app'],
    summary: 'A free Android app that brings budgeting, zakat estimates and family money together in English, Arabic and Urdu.',
    overview: [
      'Zakifi is a money manager for the person who runs a household budget. It joins everyday budgeting, zakat estimates and a shared family budget in one app, with no ads, subscriptions or advertising trackers.',
    ],
    problem: ['Families often keep spending in one app, zakat in a spreadsheet, and children’s allowances and chores on paper. Budget apps rarely cover zakat, and many depend on ads or tracking.'],
    objectives: [
      'Put budgeting, zakat and family money in one calm app',
      'Work fully in English, Arabic and Urdu, including right-to-left layouts',
      'Collect as little personal data as possible',
      'Be clear about what a zakat estimate is, and is not',
    ],
    components: {
      heading: 'What it includes',
      items: [
        'Spending, income, budgets, net worth and savings goals, including Hajj',
        'Money lent and borrowed, with due-date reminders',
        'Zakat estimate with gold or silver nisab and hawl tracking',
        'Shared family budget with roles and approvals',
        'Chores, points and allowance jars',
        'Kids Space, set up and controlled by a parent',
        'Free zakat, nisab and tola-to-gram tools on the website',
      ],
    },
    stack: ['Android', 'Google Play', 'Multilingual website', 'Right-to-left interface design'],
    sections: [
      {
        heading: 'Zakat, handled with care',
        list: [
          'Covers cash, gold, silver, investments and debts',
          'Gold and silver prices update every day in the user’s currency, or can be typed in',
          'Follows the hawl (zakat year) and keeps a record of zakat, sadaqah, qurbani and fidyah',
          'Ramadan planner for iftar, Eid, fitr and giving',
        ],
      },
      {
        heading: 'Money skills for the whole family',
        list: [
          'One shared budget with roles and spending approvals',
          'Chores and points that children can earn',
          'Allowance jars for spend, save and give, kept as records only',
        ],
      },
      {
        heading: 'Trust by design',
        list: [
          'No ads, and no advertising or analytics trackers in the app',
          'No bank connection, and no real money is moved',
          'Zakat results are labelled as estimates, not rulings, and people are asked to check with a scholar',
          'Export and account deletion inside the app',
          'Optional AI assistant that stays off until the user turns it on',
          'Optional receipt scan: the photo goes to an AI provider to be read and is not kept',
        ],
      },
      {
        heading: 'Growth through useful content',
        body: ['The website offers free calculators and UAE family guides on budgeting, Ramadan planning, pocket money and chores. Each guide gives a source and date for its figures, or labels them as examples.'],
      },
    ],
    outcome: ['A published, free app on Google Play, supported by a website in three languages.'],
    services: ['saas-product-development', 'seo-organic-growth', 'technical-project-management', 'app-development', 'web-development'],
  },
  {
    slug: 'zakifi-kids-learning-app',
    number: '03',
    name: 'Zakifi Kids',
    tagline: 'A calm learning app for children, with parents in charge',
    industry: 'Education / Children’s App',
    location: 'United Arab Emirates',
    role: 'Product owner',
    links: [
      { label: 'About Zakifi Kids', href: 'https://zakifi.com/en/kids-app/' },
      { label: 'Open kids.zakifi.com', href: 'https://kids.zakifi.com/' },
      { label: 'Get it on Google Play', href: 'https://play.google.com/store/apps/details?id=com.zakifi.kids' },
    ],
    cover: '/images/case-studies/zakifi-kids-cover.webp',
    images: [
      {
        src: '/images/case-studies/zakifi-kids-map.webp',
        alt: 'Zakifi Kids map with four islands: letters, numbers and money, shapes, and words in another language',
        caption: '3D map of games',
        width: 540,
        height: 1169,
      },
      {
        src: '/images/case-studies/zakifi-kids-games.webp',
        alt: 'Zakifi Kids games screen with a path for today and cards such as Listen and Pop, Trace it and Word builder',
        caption: 'Games and today’s path',
        width: 540,
        height: 1169,
      },
      {
        src: '/images/case-studies/zakifi-kids-lesson.webp',
        alt: 'Zakifi Kids lesson where a purple pet asks the child to find the letter A for apple',
        caption: 'Lesson with a talking pet',
        width: 540,
        height: 1169,
      },
      {
        src: '/images/case-studies/zakifi-kids-shapes.webp',
        alt: 'Zakifi Kids shape builder with a house outline to fill with a triangle, square and rectangle',
        caption: 'Shape builder',
        width: 540,
        height: 1169,
      },
    ],
    imagesNote: 'Real screens from the app, with a made-up child’s space.',
    featured: true,
    seoTitle: 'Zakifi Kids Case Study: Safe Learning App for Children',
    seoDescription:
      'Zakifi Kids teaches Arabic, English and Urdu letters, numbers and good habits through 13 games, with parent controls, no ads and no child account.',
    keywords: ['Zakifi Kids', 'Arabic learning app for kids', 'Urdu alphabet app', 'safe kids app', 'parental controls'],
    summary: 'A free learning app for children from about 2 to 12, on Android and in the browser, that a parent sets up and controls.',
    overview: [
      'Zakifi Kids helps children learn Arabic, English and Urdu letters, counting, money basics and good habits through play. A talking 3D pet reads every step aloud, so a child does not need to read yet.',
    ],
    problem: ['Many children’s apps rely on ads, accounts, timers and external links. Parents who want Arabic or Urdu alongside English have fewer choices they can trust.'],
    objectives: ['Teach three alphabets and early numbers through play', 'Let children learn without pressure or harsh feedback', 'Keep every setting with the parent', 'Ask for no personal details about the child'],
    components: {
      heading: 'What it includes',
      items: [
        '13 learning games on a 3D map of four islands',
        'Arabic, English, Urdu, numbers, money and life skills',
        'Four levels from Tiny to Big kid',
        'Letter tracing, word building, stories and shape puzzles',
        'Missions with pretend coins',
        'The same lessons on Android and in a browser',
      ],
    },
    stack: ['Android', 'Web app', '3D graphics', 'Spoken lessons', 'English, Arabic and Urdu'],
    sections: [
      {
        heading: 'What children learn',
        list: [
          'Arabic: all 28 letters, how they change inside a word, and first words',
          'English: the ABC, letter sounds and first words',
          'Urdu: Alif Bay Pay and first words',
          'Numbers: counting, adding and shapes',
          'Money: spending, saving and giving with pretend coins',
          'Life skills: good manners, keeping clean and everyday habits',
        ],
      },
      {
        heading: 'One app, two ways to play',
        list: [
          'On Android it can become the home screen, so the home button does not leave the app',
          'On Android, speech is recognised on the device and never recorded',
          'In a browser it runs on iPhone, iPad and computers with nothing to install',
          'Lessons, games and progress are the same in both',
        ],
      },
      {
        heading: 'Child safety',
        list: [
          'No child account, and no request for a name, age, photo or email',
          'No ads, no chat and no links out for children',
          'Videos only from the parent’s own list, after a PIN',
          'Daily time limits and bedtime hours set by the parent',
        ],
      },
      {
        heading: 'Learning design',
        list: ['A gentle hint and another try after a wrong answer', 'Words a child finds hard come back for practice', 'Nothing is locked, so a child can start anywhere'],
      },
    ],
    outcome: ['A free app available on Google Play and in the browser at kids.zakifi.com.'],
    services: ['saas-product-development', 'qa-test-automation', 'technical-project-management', 'app-development'],
  },
  {
    slug: 'socialai-prompter-teleprompter',
    number: '04',
    name: 'SocialAI Prompter',
    tagline: 'A teleprompter for video calls that follows your voice',
    industry: 'Productivity Software / AI',
    location: 'United Arab Emirates',
    role: 'Product owner',
    links: [{ label: 'Visit socialai.cloud', href: 'https://socialai.cloud/' }],
    cover: '/images/case-studies/socialai-cover.webp',
    images: [
      {
        src: '/images/case-studies/socialai-strip.webp',
        alt: 'A slim teleprompter strip under the webcam, on top of a four-person video call',
        caption: 'Script strip under the webcam',
        width: 1200,
        height: 750,
      },
      {
        src: '/images/case-studies/socialai-settings.webp',
        alt: 'SocialAI Prompter panel with a script, voice tracking and text size settings beside a video call',
        caption: 'Script and voice settings',
        width: 1200,
        height: 750,
      },
      {
        src: '/images/case-studies/socialai-feedback.webp',
        alt: 'Interview practice report with a summary, answers marked Strong or Revisit, and pace and filler-word statistics',
        caption: 'Feedback after interview practice',
        width: 1200,
        height: 886,
      },
      {
        src: '/images/case-studies/socialai-web.webp',
        alt: 'Free online teleprompter highlighting the current word, with speed and text size controls',
        caption: 'Free online teleprompter',
        width: 1200,
        height: 581,
      },
    ],
    imagesNote: 'Product screens from socialai.cloud, with example names and scripts.',
    featured: true,
    seoTitle: 'SocialAI Prompter Case Study: Voice-Following Teleprompter',
    seoDescription:
      'SocialAI Prompter keeps a script under the webcam and scrolls as you speak on Zoom, Meet and Teams. A Mac beta, a free web teleprompter and speech tools.',
    keywords: ['SocialAI Prompter', 'teleprompter for Zoom', 'voice tracking teleprompter', 'Mac teleprompter', 'AI interview practice'],
    summary: 'A Mac app in public beta and a set of free web tools that help people speak with confidence on camera and on calls.',
    overview: [
      'Reading notes on a call pulls your eyes away from the camera. SocialAI Prompter shows the script in a slim, see-through strip under the webcam and moves on as you speak, so you keep eye contact.',
    ],
    objectives: ['Follow natural speech, including pauses, skipped lines and ad-libs', 'Stay out of the way of the meeting window', 'Keep scripts private', 'Offer useful free tools without an account'],
    components: {
      heading: 'What it includes',
      items: [
        'Voice-following teleprompter for macOS',
        'See-through, click-through overlay for Zoom, Google Meet and Teams',
        'PDF and Word script import',
        'Interview practice with pace, filler-word and answer feedback',
        'AI interviewer in eight languages',
        'Free online teleprompter, speaking speed test and speech time calculator',
        'Android app of the online teleprompter, in testing, with no account needed',
      ],
    },
    stack: ['macOS', 'Android (in testing)', 'Speech recognition', 'Browser speech APIs', 'AI interview coaching', 'Multilingual interface'],
    sections: [
      {
        heading: 'Following a real speaker',
        list: [
          'Moves on as you read, and waits when you pause',
          'Catches up when you skip a line, and ignores ad-libs',
          'Switches to steady-speed scrolling when voice tracking is not wanted',
          'Lets clicks pass through, so Mute, Share and chat underneath still work',
        ],
      },
      {
        heading: 'Practice with honest feedback',
        list: [
          'Pace, filler words, talk time and longest answer after each session',
          'Each answer marked Strong or Revisit, with one specific tip',
          'AI interviewer in English, Spanish, Portuguese, German, French, Arabic, Urdu and Hindi',
          'Answer templates and practice scripts that open in the free teleprompter',
        ],
      },
      {
        heading: 'Private by default',
        list: ['Mac scripts and voice tracking stay on the Mac', 'Scripts typed into the web tools stay in the browser', 'The teleprompter needs the microphone only, not screen recording'],
      },
      {
        heading: 'Growth approach',
        body: ['Free tools and practical guides answer the questions speakers search for, such as how many words fit in a five-minute speech, and lead naturally to the Mac app.'],
      },
    ],
    outcome: ['A free public beta for macOS 13 and later, alongside free web tools that need no sign-up.'],
    services: ['saas-product-development', 'ai-automation', 'seo-organic-growth', 'app-development', 'ai-agents-chatbots'],
  },
  {
    slug: 'villas-olimpia-ai-booking-automation',
    cover: '/images/case-studies/art-villas-olimpia.webp',
    number: '05',
    name: 'Villas Olimpia',
    tagline: 'AI-powered villa booking system with a bilingual WhatsApp guest assistant',
    industry: 'Hospitality / Vacation Rentals',
    location: 'San Juan del Sur, Nicaragua',
    role: 'Technical project manager & solution architect',
    featured: true,
    seoTitle: 'Villas Olimpia: AI Villa Booking & WhatsApp Assistant',
    seoDescription:
      'An MVP villa booking platform with Airbnb iCal sync, a pricing rules engine, and a bilingual AI WhatsApp assistant with voice replies for guest inquiries.',
    keywords: ['villa booking system', 'AI WhatsApp assistant', 'vacation rental pricing engine', 'Airbnb iCal sync', 'hospitality automation'],
    summary:
      'An MVP platform to manage villa availability, pricing, booking requests, and AI-powered guest communication.',
    overview: [
      'The objective was to create an MVP platform allowing the business to manage villa availability, pricing, booking requests, customer inquiries, and AI-powered guest communication.',
    ],
    objectives: [
      'Centralise availability and pricing in one booking dashboard',
      'Answer guest inquiries quickly in Spanish and English',
      'Turn inquiries into structured booking requests',
      'Keep property management informed at every step',
    ],
    components: {
      heading: 'Solution components',
      items: [
        'Booking dashboard',
        'Airbnb iCal synchronization',
        'Availability calendar',
        'Pricing rules engine',
        'Seasonal pricing',
        'Weekend pricing',
        'Minimum-stay rules',
        'Manual pricing overrides',
        'AI WhatsApp assistant',
        'Spanish and English support',
        'Voice responses',
        'Knowledge-base management',
        'Booking request workflow',
        'Payment instruction workflow',
        'Customer follow-ups',
        'Public villa website',
      ],
    },
    workflow: {
      heading: 'AI guest assistant flow',
      steps: [
        'Guest inquiry',
        'Check villa availability',
        'Calculate pricing',
        'Validate minimum stay',
        'Answer questions',
        'Collect booking information',
        'Send payment instructions',
        'Notify property management',
      ],
    },
    stack: ['OpenAI', 'OpenAI TTS', 'WhatsApp Business API', 'Twilio', 'Airbnb iCal', 'REST APIs', 'Webhooks'],
    sections: [
      {
        heading: 'WhatsApp integration',
        body: [
          'Several provider approaches were evaluated because of Meta onboarding and business verification constraints. Options explored included:',
        ],
        list: ['Meta Cloud API', 'Twilio', 'QR-based WhatsApp integrations', 'Evolution API', 'Whatsmeow'],
      },
      {
        heading: 'Voice automation',
        body: ['OpenAI Text-to-Speech was incorporated to support AI-generated voice responses to guests.'],
      },
      {
        heading: 'Project management',
        body: [
          'The project was managed through milestones, requirements, change requests, UAT, deployment preparation, and client approvals.',
          'It also required active scope management when additional functionality, such as Airbnb inbox automation and automated scheduled guest messaging, was requested after the original scope was agreed.',
        ],
      },
    ],
    outcome: [
      'An MVP that brings availability, pricing rules, booking requests, and bilingual AI guest communication into one managed workflow, delivered under a milestone and change-request process.',
    ],
    services: ['ai-automation', 'technical-project-management', 'saas-product-development', 'ai-agents-chatbots'],
  },
  {
    slug: 'recruitment-one-ai-talent-matching',
    cover: '/images/case-studies/art-recruitment-one.webp',
    number: '06',
    name: 'Recruitment ONE',
    tagline: 'AI talent matching, Zoho CRM architecture & data infrastructure',
    industry: 'Recruitment / HR Technology',
    location: 'Germany and Switzerland',
    role: 'Chief Data Officer',
    featured: true,
    seoTitle: 'Recruitment ONE Case Study: AI Talent Matching with Zoho CRM',
    seoDescription:
      'Semantic AI talent matching with OpenAI embeddings and Pinecone, a Zoho CRM talent pipeline, Power BI reporting, and a Microsoft 365 migration for a recruiter.',
    keywords: ['AI talent matching', 'recruitment CRM', 'Zoho CRM recruitment', 'OpenAI embeddings Pinecone', 'recruitment Power BI'],
    summary:
      'Technology and data initiatives supporting a recruitment operation in the DACH market, from CRM architecture to semantic matching.',
    overview: [
      'As Chief Data Officer, I worked on technology and data initiatives supporting a recruitment operation serving the German and Swiss markets.',
    ],
    workflow: {
      heading: 'Talent pipeline stages',
      steps: ['New', 'Email Sent', 'CV Pending', 'CV Approved', 'Submitted', 'Awaiting Feedback', 'Interview', 'Offer'],
    },
    stack: ['OpenAI', 'Pinecone', 'Azure MySQL', 'n8n', 'Zoho CRM', 'Power BI', 'Microsoft 365', 'Cloudflare'],
    sections: [
      {
        heading: 'CRM architecture',
        body: [
          'Zoho CRM was selected as the primary CRM platform, with structures for Jobs / Teams and Talents, and a talent pipeline that mirrors how recruiters actually work.',
        ],
      },
      {
        heading: 'AI talent matching',
        body: [
          'A semantic matching architecture was designed so candidates could be matched to jobs by meaning rather than exact keywords. Tens of thousands of talent profiles and jobs were considered within the matching architecture, and relevance could then be reranked using additional business criteria.',
        ],
        list: ['OpenAI embeddings', 'Pinecone vector database', 'Candidate profiles', 'Job descriptions', 'Skill matching', 'Location matching', 'Experience matching'],
      },
      {
        heading: 'Business intelligence',
        body: ['Power BI dashboards provided visibility into recruitment performance and operational metrics.'],
      },
      {
        heading: 'Infrastructure transformation',
        body: [
          "I also participated in the organization's migration from Google Workspace to Microsoft 365, together with the associated domain and DNS infrastructure changes.",
        ],
      },
    ],
    outcome: [
      'A structured CRM foundation, a semantic matching architecture for large talent and job datasets, and reporting that gives leadership visibility of recruitment operations.',
    ],
    services: ['ai-automation', 'crm-business-systems', 'technical-project-management'],
  },
  {
    slug: 'ai-proposal-factory',
    cover: '/images/case-studies/art-ai-proposal-factory.webp',
    number: '07',
    name: 'AI Proposal Factory',
    tagline: 'Automated proposal generation from CRM opportunities',
    industry: 'Professional Services / Sales Operations',
    role: 'Automation architect',
    featured: true,
    seoTitle: 'AI Proposal Factory: HubSpot to PDF Proposals with n8n',
    seoDescription:
      'An n8n workflow that turns HubSpot deals into branded, AI-written proposals, then creates the PDF, saves it to Drive and notifies by email and WhatsApp.',
    keywords: ['AI proposal generator', 'proposal automation', 'n8n HubSpot workflow', 'automated PDF proposals', 'sales automation'],
    summary: 'A workflow that generates customised business proposals automatically from CRM opportunities.',
    overview: ['A workflow designed to automatically generate customised business proposals from CRM opportunities.'],
    problem: ['Writing proposals by hand is slow and produces inconsistent quality and branding across the sales team.'],
    workflow: {
      heading: 'Workflow',
      steps: [
        'HubSpot opportunity',
        'n8n workflow',
        'Collect customer data',
        'AI analyzes requirements',
        'Proposal content generated',
        'Document generated',
        'PDF created',
        'Stored in Google Drive',
        'Customer email generated',
        'WhatsApp notification',
        'Engagement tracking',
      ],
    },
    stack: ['HubSpot', 'n8n', 'OpenAI', 'Google Drive', 'Google Workspace', 'WhatsApp', 'Email automation'],
    sections: [],
    outcome: [
      'Less manual time spent creating proposals while keeping branding and proposal quality consistent.',
    ],
    services: ['ai-automation', 'crm-business-systems'],
  },
  {
    slug: 'ai-event-management-operating-system',
    cover: '/images/case-studies/art-ai-event-management.webp',
    number: '08',
    name: 'AI Event Management Operating System',
    tagline: 'One operating system connecting inquiries, proposals, events, and staffing',
    industry: 'Events / Venues',
    role: 'Solution architect',
    featured: true,
    seoTitle: 'AI Event Management OS: Automating Inquiries to Staffing',
    seoDescription:
      'Solution architecture connecting WhatsApp inquiries, calendar availability, proposals, event planning and staff shifts in one AI-assisted operating system.',
    keywords: ['event management automation', 'venue booking automation', 'staff scheduling automation', 'WhatsApp AI events', 'n8n operating system'],
    summary:
      'A solution architecture for an event-location business that needed to connect multiple operational systems.',
    overview: [
      'A solution architecture was developed for an event-location business wanting to connect multiple operational systems into a centralized operating system rather than separate, disconnected tools.',
    ],
    workflow: {
      heading: 'Proposed workflow',
      steps: [
        'WhatsApp inquiry',
        'AI sends event information',
        'Calendar availability checked',
        'Site visit scheduled',
        'Management notified',
        'Lead prioritized',
        'Proposal generated',
        'Customer accepts',
        'Event created',
        'Customer submits timeline',
        'AI assists planning',
        'Management approval',
        'Staffing requirements calculated',
        'Employees receive shift requests',
        'Acceptance / decline managed',
        'Replacements automatically requested',
      ],
    },
    stack: ['n8n', 'Relational database', 'CRM', 'Calendar', 'WhatsApp Business API', 'OpenAI', 'REST APIs', 'Webhooks', 'Accounting integrations'],
    sections: [
      {
        heading: 'Design principle',
        body: [
          'Human approval points stay in the loop, including management approval of event plans, while repetitive coordination such as availability checks, reminders, and shift replacements is automated.',
        ],
      },
    ],
    outcome: ['A target architecture that replaces disconnected tools with one connected operating system for the business.'],
    services: ['ai-automation', 'technical-project-management', 'ai-agents-chatbots'],
  },
  {
    slug: 'timetotime-online-tools',
    number: '09',
    name: 'TimeToTime Tools',
    tagline: '196 free browser tools for developers and everyday tasks',
    industry: 'Developer Tools / Web Platform',
    location: 'United Arab Emirates',
    role: 'Product owner',
    links: [{ label: 'Visit timetotime.net', href: 'https://timetotime.net/' }],
    cover: '/images/case-studies/timetotime-cover.webp',
    images: [
      {
        src: '/images/case-studies/timetotime-home.webp',
        alt: 'TimeToTime Tools home page with a search box and shortcuts to popular tools',
        caption: 'Home page and search',
        width: 1200,
        height: 675,
      },
      {
        src: '/images/case-studies/timetotime-documents.webp',
        alt: 'TimeToTime Tools documents category with cards for PDF tools',
        caption: 'PDF and document tools',
        width: 1200,
        height: 675,
      },
      {
        src: '/images/case-studies/timetotime-json.webp',
        alt: 'TimeToTime Tools JSON formatter with an input editor, options and short instructions',
        caption: 'JSON formatter',
        width: 1200,
        height: 675,
      },
    ],
    imagesNote: 'Screens captured from timetotime.net in December 2026.',
    featured: false,
    seoTitle: 'TimeToTime Tools Case Study: 196 Free Browser Tools',
    seoDescription:
      'TimeToTime Tools extends the open-source IT-Tools project into 196 free tools in 11 categories and 9 languages, with a browser test for every tool.',
    keywords: ['TimeToTime Tools', 'free online developer tools', 'JSON formatter', 'multilingual web tools', 'Playwright testing'],
    summary: 'A multilingual collection of free online tools that extends the open-source IT-Tools project.',
    overview: [
      'TimeToTime Tools offers calculators, converters, PDF and image tools, text utilities and developer tools in one place, free and without an account. Most tools work in the browser, so what people enter stays on their device.',
      'It is built on IT-Tools by Corentin Thomasset, an open-source project under the GPL-3.0 licence, and extends it with new tools, translations and search-friendly pages.',
    ],
    objectives: ['Extend a proven open-source base instead of starting again', 'Reach people in their own language', 'Give every tool a clear, findable page', 'Prove that each tool does what its page says'],
    components: {
      heading: 'What was added and maintained',
      items: ['196 tools in 11 categories', 'Interface in 9 languages', 'Category pages and tool FAQs', 'End-to-end browser test for every tool', 'Sitemap, language links and an llms.txt catalogue', 'Installable web app manifest'],
    },
    stack: ['Vue 3', 'IT-Tools (GPL-3.0)', 'Playwright', 'Technical SEO', 'Localisation'],
    sections: [
      {
        heading: 'What people can do with it',
        list: [
          'Merge, split, compress and organise PDFs, or convert Word, PowerPoint and EPUB files',
          'Format and compare JSON, XML, YAML, SQL, HTML and CSS',
          'Create hashes, passwords, UUIDs, tokens and RSA keys',
          'Convert and compress images, video and audio',
          'Work out subnets, percentages, mortgages, BMI and time zones',
        ],
      },
      {
        heading: 'Clear about data',
        body: ['Most tools run in the browser and upload nothing. The few that need an outside service, such as fetching a web page or an online voice, say so on their own page.'],
      },
      {
        heading: 'How tools are chosen and checked',
        list: ['Research what people search for and what existing tools offer', 'Build or rework the tool to cover those needs', 'Test it in a real browser', 'Fix the tool or correct the page when they do not match'],
      },
    ],
    outcome: ['A live site with 196 free tools in nine languages, with clear credit to the open-source project behind it.'],
    services: ['qa-test-automation', 'seo-organic-growth', 'saas-product-development', 'web-development', 'ai-search-optimization'],
  },
  {
    slug: 'website-issue-lead-generation-system',
    cover: '/images/case-studies/art-website-issue-leads.webp',
    number: '10',
    name: 'Website Issue Lead Generation System',
    tagline: 'Technical website audits turned into consultative outreach',
    industry: 'Digital Services / Business Development',
    role: 'Designer & operator',
    featured: false,
    seoTitle: 'Website Issue Lead Generation: From Audit to CRM Outreach',
    seoDescription:
      'A lead-generation system that finds businesses with broken websites (502s, SSL or PHP errors), captures evidence, creates CRM leads and sends outreach.',
    keywords: ['website audit lead generation', 'technical SEO audit', 'website error monitoring', 'B2B outreach automation', 'CRM lead generation'],
    summary: 'A lead-generation approach focused on discovering businesses with technical website problems.',
    overview: [
      'I developed a lead-generation approach that combines technical website analysis with consultative business development: find a real, verifiable problem first, then contact the business with evidence.',
    ],
    workflow: {
      heading: 'Process',
      steps: [
        'Website discovery',
        'Technical inspection',
        'Identify critical issue',
        'Capture evidence',
        'Find business contact',
        'Create CRM lead',
        'Personalized WhatsApp / email outreach',
        'Follow-up',
      ],
    },
    stack: ['Technical SEO tooling', 'Browser automation', 'CRM', 'WhatsApp', 'Email automation'],
    sections: [
      {
        heading: 'Issues identified',
        list: ['502 gateway errors', 'Root-domain routing problems', 'PHP fatal errors', 'Broken pages', 'SSL / configuration problems', 'Website availability issues'],
      },
    ],
    outcome: ['Outreach that starts from evidence of a real problem, which makes the first conversation consultative rather than cold.'],
    services: ['seo-organic-growth', 'crm-business-systems', 'digital-marketing'],
  },
  {
    slug: 'lead-generation-operating-system',
    cover: '/images/case-studies/art-lead-generation.webp',
    number: '11',
    name: 'Lead Generation Operating System',
    tagline: 'Repeatable B2B outbound: discovery, enrichment, scoring, CRM, outreach',
    industry: 'B2B Sales',
    role: 'Automation architect',
    featured: false,
    seoTitle: 'Lead Generation Operating System: Apollo, Clay, HubSpot & n8n',
    seoDescription:
      'A structured B2B lead generation platform combining Apollo, Clay, HubSpot, n8n, and AI scoring into a repeatable outbound process, not isolated lead lists.',
    keywords: ['lead generation automation', 'AI lead scoring', 'Apollo Clay HubSpot', 'outbound sales automation', 'n8n lead generation'],
    summary: 'A structured lead-generation platform combining prospect discovery, enrichment, scoring, CRM, and outreach.',
    overview: [
      'Designed as a structured lead-generation platform combining prospect discovery, enrichment, scoring, CRM, and outreach. The design focuses on creating a repeatable outbound sales process rather than isolated lead lists.',
    ],
    workflow: {
      heading: 'Example workflow',
      steps: [
        'Prospect discovered',
        'Data enrichment',
        'Qualification',
        'AI scoring',
        'CRM creation',
        'Personalized outreach',
        'Automated follow-up',
        'Salesperson notification',
      ],
    },
    stack: ['Apollo', 'Clay', 'HubSpot', 'n8n', 'AI scoring', 'Email automation', 'CRM workflows'],
    sections: [],
    outcome: ['A repeatable outbound engine where every lead is enriched, scored, and tracked in the CRM.'],
    services: ['ai-automation', 'crm-business-systems', 'digital-marketing'],
  },
  {
    slug: 'socialai-corporate-gifts',
    cover: '/images/case-studies/art-corporate-gifts.webp',
    number: '12',
    name: 'SocialAI Corporate Gifts',
    tagline: 'Launching a UAE corporate gifts business with project discipline',
    industry: 'Corporate Gifts / E-commerce',
    location: 'United Arab Emirates',
    role: 'Project lead',
    featured: false,
    seoTitle: 'SocialAI Corporate Gifts: Digital Business Launch in the UAE',
    seoDescription:
      'Applying project management to a business launch: charter, feasibility, supplier research, pricing, CRM structure, brand identity, and sales workflows.',
    keywords: ['corporate gifts UAE', 'business launch project', 'project charter', 'feasibility analysis', 'drop-shipping strategy'],
    summary: 'A UAE corporate gifts reseller concept built around online sales, supplier relationships, digital marketing, and automation.',
    overview: [
      'A UAE corporate gifts reseller concept designed around online sales, supplier relationships, digital marketing, and automation. It shows how I apply project management principles to business creation as well as software development.',
    ],
    stack: ['CRM', 'Digital marketing', 'Automation', 'Supplier portals'],
    sections: [
      {
        heading: 'Areas developed',
        list: [
          'Project charter',
          'Feasibility analysis',
          'Supplier research',
          'Product strategy',
          'Pricing structure',
          'Customer segment analysis',
          'Lead outreach',
          'CRM structure',
          'Brand identity',
          'Sales workflows',
          'Supplier portal analysis',
          'Drop-shipping strategy',
        ],
      },
    ],
    outcome: ['A structured launch plan covering the commercial, operational, and digital foundations of the business.'],
    services: ['technical-project-management', 'crm-business-systems'],
  },
  {
    slug: 'smart-tuition',
    cover: '/images/case-studies/art-smart-tuition.webp',
    number: '13',
    name: 'Smart Tuition',
    tagline: 'Education micro-business concept: service design to digital acquisition',
    industry: 'Education',
    role: 'Business planner',
    featured: false,
    seoTitle: 'Smart Tuition: Education Micro-Business & Google Ads Strategy',
    seoDescription:
      'Planning a small tuition centre for early-grade students: service design, pricing, course structure, Google Ads acquisition, branding and domain strategy.',
    keywords: ['tuition centre business plan', 'education marketing', 'Google Ads for tuition', 'service design', 'brand positioning'],
    summary: 'A small tuition centre concept targeting early-grade students.',
    overview: [
      'Smart Tuition was designed as a small tuition centre concept targeting early-grade students. It demonstrates business planning, service design, and digital acquisition strategy.',
    ],
    stack: ['Google Ads', 'Website & domain strategy', 'Brand positioning'],
    sections: [
      {
        heading: 'Planning scope',
        list: ['Service design', 'Pricing', 'Operating hours', 'Course structure', 'Customer acquisition', 'Google advertising', 'Brand positioning', 'Website / domain strategy'],
      },
    ],
    outcome: ['A launch-ready service design with a defined acquisition channel and brand position.'],
    services: ['seo-organic-growth', 'technical-project-management', 'digital-marketing'],
  },
  {
    slug: 'ai-company-contact-finder-n8n',
    cover: '/images/case-studies/art-contact-finder.webp',
    number: '14',
    name: 'AI Company Contact Finder',
    tagline: 'An n8n workflow that finds and checks company websites and emails',
    industry: 'Data Enrichment / B2B',
    role: 'Workflow designer & developer',
    featured: false,
    seoTitle: 'AI Company Contact Finder: n8n Workflow Case Study',
    seoDescription:
      'An open-source n8n workflow that reads a company list, uses locally hosted AI models to find each website and email, and records every result for review.',
    keywords: ['n8n workflow example', 'AI data enrichment', 'company email finder', 'local LLM automation', 'n8n AI agent'],
    summary: 'A scheduled n8n workflow that enriches a company list with verified websites and email addresses, using locally hosted AI models.',
    overview: [
      'Finding the website and email of each company on a long list by hand is slow and easy to get wrong. This workflow does it in batches, and marks a company as not found instead of guessing.',
    ],
    objectives: ['Enrich a company list without manual searching', 'Keep only real contact details, never invented ones', 'Continue safely through long lists on a schedule'],
    workflow: {
      heading: 'How it works',
      steps: [
        'Scheduled trigger starts a run',
        'Unprocessed companies are read from an n8n data table',
        'Companies are handled in batches of 15 with a pause between requests',
        'An AI agent looks for the website and email',
        'The answer is parsed into fixed fields',
        'A check decides between found and not found',
        'The result and status are written back to the table',
      ],
    },
    stack: ['n8n', 'AI agents', 'Qwen models (self-hosted)', 'Google Sheets', 'n8n Data Tables'],
    sections: [
      {
        heading: 'Design decisions',
        list: [
          'Runs on self-hosted models instead of a paid AI service',
          'A status on every row, so a stopped run continues where it left off',
          'Low model temperature for consistent answers',
          'Published on GitHub under the MIT licence',
        ],
      },
    ],
    outcome: ['A reusable, open-source workflow that turns a plain company list into a contact table ready for review.'],
    services: ['ai-automation', 'crm-business-systems'],
  },
  {
    slug: 'free-online-tools-platform',
    number: '15',
    name: 'Free Online Tools Platform',
    tagline: 'This website: calculators, converters, developer and career tools',
    industry: 'Web Platform / SEO',
    location: 'United Arab Emirates',
    role: 'Product owner & technical project manager',
    links: [{ label: 'Browse the free tools', href: 'https://naqashthaheem.com/resources' }],
    cover: '/images/case-studies/platform-cover.webp',
    images: [
      {
        src: '/images/case-studies/platform-gratuity.webp',
        alt: 'UAE gratuity calculator with salary and service dates entered and the estimated gratuity broken down by band',
        caption: 'UAE gratuity calculator',
        width: 1200,
        height: 675,
      },
      {
        src: '/images/case-studies/platform-cv.webp',
        alt: 'First step of the CV builder: ten numbered steps, a contact details form and a progress bar',
        caption: 'CV builder, step 1 of 10',
        width: 1200,
        height: 675,
      },
      {
        src: '/images/case-studies/platform-tools.webp',
        alt: 'Free tools directory listing the utility, conversion and AI tool collections',
        caption: 'Tools directory',
        width: 1200,
        height: 675,
      },
    ],
    imagesNote: 'Screens captured from this website in December 2026.',
    featured: true,
    seoTitle: 'Free Online Tools Platform: React & Laravel Case Study',
    seoDescription:
      'How naqashthaheem.com became a tested tools platform: UAE calculators, a CV builder, developer utilities, prerendered pages and automated browser tests.',
    keywords: ['React Laravel project', 'free online tools', 'Playwright testing', 'technical SEO case study', 'AI-assisted development'],
    summary: 'A React and Laravel platform with free calculators, converters, developer utilities, AI tools and an ATS-friendly CV builder.',
    overview: [
      'naqashthaheem.com is both my portfolio and a working product. It offers free tools that mostly run in the visitor’s browser, alongside a blog, an n8n workflow library and an admin panel.',
    ],
    problem: ['Many free tools hide results behind sign-ups, upload private files without saying so, or give calculations with no source.'],
    objectives: ['Give accurate results with the formula and sources shown', 'Keep personal data in the browser wherever possible', 'Make every tool findable by search engines and AI assistants'],
    components: {
      heading: 'What it includes',
      items: [
        'UAE gratuity, leave salary, overtime and VAT calculators',
        'CV builder with ten templates, PDF, Word and plain-text export, and a keyword match',
        'Cron generator and cURL to n8n converter',
        'Developer, text, image, PDF and unit-conversion tools',
        'Admin panel for content, leads and settings',
      ],
    },
    stack: ['React', 'TypeScript', 'Vite', 'Tailwind CSS', 'Laravel', 'PostgreSQL', 'Playwright', 'GitHub Actions', 'Claude Code'],
    sections: [
      {
        heading: 'Quality and accuracy',
        list: [
          'Automated browser tests on desktop and phone sizes for every pull request',
          'Money calculated exactly in fils, and rounded only for display',
          'UAE labour-law rules researched from MOHRE guidance and published translations of the law',
          'Exported PDF and Word files opened and checked by the tests',
        ],
      },
      {
        heading: 'Search visibility',
        list: ['Static HTML generated for every marketing and tool page', 'Structured data, sitemap and llms.txt built from the same data as the pages', 'Page topics chosen from Semrush and Google Search Console data'],
      },
      {
        heading: 'How it was delivered',
        body: ['I directed the work with Claude Code as an AI development partner: I set priorities and approved each release, and every change went through a pull request with automated tests.'],
      },
    ],
    outcome: ['A live, tested platform where a new tool brings its own page, structured data and browser tests.'],
    services: ['saas-product-development', 'qa-test-automation', 'seo-organic-growth', 'web-development', 'ai-search-optimization'],
  },
];

export const featuredCaseStudies = caseStudies.filter((c) => c.featured);

/** Six for the home page: four products with real screens, then two client projects. */
export const homeCaseStudies = featuredCaseStudies.slice(0, 6);

export function getCaseStudy(slug: string | undefined) {
  return caseStudies.find((c) => c.slug === slug);
}
